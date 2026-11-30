import React, { useState } from 'react';
import { Category, Product, OrderType, Order } from '@/lib/types';
import { BEER_OPTIONS, requiresBeerSelection } from '@/lib/types';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Clock,
  MapPin,
  UtensilsCrossed,
  Save,
  Loader2,
  AlertCircle
} from 'lucide-react';

interface ManualItemEntry {
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  selectedOption?: string;
  selectedToppings?: string[];
  selectedSyrup?: string;
  subtotal: number;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onOrderCreated: (order: Order) => void;
}

export const ManualOrderModal: React.FC<Props> = ({
  isOpen,
  onClose,
  categories,
  onOrderCreated,
}) => {
  const [orderType, setOrderType] = useState<OrderType>('DINE_IN');
  const [customerName, setCustomerName] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');

  // Selected items in the manual order
  const [orderItems, setOrderItems] = useState<ManualItemEntry[]>([]);

  // Item selector helpers
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedOptionName, setSelectedOptionName] = useState<string>('');
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [selectedSyrup, setSelectedSyrup] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const allProducts = categories.flatMap((c) => c.products);
  const currentProduct = allProducts.find((p) => p.id === selectedProductId);

  const handleProductChange = (productId: string) => {
    setSelectedProductId(productId);
    setSelectedToppings([]);
    setSelectedSyrup('');
    setQuantity(1);

    const prod = allProducts.find((p) => p.id === productId);
    if (prod && requiresBeerSelection(prod.name)) {
      setSelectedOptionName('');
    } else if (prod && prod.options.length > 0) {
      setSelectedOptionName(prod.options[0].name);
    } else {
      setSelectedOptionName('');
    }
  };

  const handleAddProductToManualOrder = () => {
    if (!currentProduct) return;
    if (requiresBeerSelection(currentProduct.name) && !selectedOptionName) return;

    let unitPrice = currentProduct.price;
    if (selectedOptionName) {
      const opt = currentProduct.options.find((o) => o.name === selectedOptionName);
      if (opt && opt.price > 0) {
        unitPrice = opt.price;
      }
    }

    const subtotal = Math.round(unitPrice * quantity * 100) / 100;

    const newEntry: ManualItemEntry = {
      productId: currentProduct.id,
      productName: currentProduct.name,
      unitPrice,
      quantity,
      selectedOption: selectedOptionName || undefined,
      selectedToppings: selectedToppings.length > 0 ? [...selectedToppings] : undefined,
      selectedSyrup: selectedSyrup || undefined,
      subtotal,
    };

    setOrderItems([...orderItems, newEntry]);

    // Reset selector
    setSelectedProductId('');
    setSelectedOptionName('');
    setSelectedToppings([]);
    setSelectedSyrup('');
    setQuantity(1);
  };

  const handleRemoveItem = (index: number) => {
    setOrderItems(orderItems.filter((_, i) => i !== index));
  };

  const totalCalculated = orderItems.reduce((acc, i) => acc + i.subtotal, 0);

  const getMinPickupTime = () => {
    const minDate = new Date(Date.now() + 30 * 60 * 1000);
    const pad = (value: number) => value.toString().padStart(2, '0');
    return `${minDate.getFullYear()}-${pad(minDate.getMonth() + 1)}-${pad(minDate.getDate())}T${pad(minDate.getHours())}:${pad(minDate.getMinutes())}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (orderItems.length === 0) {
      setError('Debes agregar al menos un producto a la comanda.');
      return;
    }

    if (customerName.trim().length < 2) {
      setError('El nombre del cliente debe tener al menos 2 caracteres.');
      return;
    }

    if (orderType === 'PICKUP') {
      const selectedPickupTime = new Date(pickupTime);
      if (!pickupTime || Number.isNaN(selectedPickupTime.getTime())) {
        setError('Por favor selecciona la hora de recogida.');
        return;
      }
      if (selectedPickupTime.getTime() < Date.now() + 30 * 60 * 1000) {
        setError('La hora de recogida debe ser como mínimo 30 minutos a partir de la hora actual.');
        return;
      }
    }

    if (orderType === 'DINE_IN' && !tableNumber.trim()) {
      setError('Por favor especifica el número de mesa.');
      return;
    }

    if (orderType === 'DELIVERY' && deliveryAddress.trim().length < 5) {
      setError('Ingresa una dirección específica de al menos 5 caracteres.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/kitchen/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType,
          customerName: customerName.trim(),
          pickupTime: orderType === 'PICKUP' && pickupTime ? new Date(pickupTime).toISOString() : undefined,
          deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress.trim() : undefined,
          googleMapsUrl: orderType === 'DELIVERY' ? googleMapsUrl.trim() : undefined,
          tableNumber: orderType === 'DINE_IN' ? tableNumber.trim() : undefined,
          notes: notes.trim() || undefined,
          items: orderItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            selectedOption: item.selectedOption,
            selectedToppings: item.selectedToppings,
            selectedSyrup: item.selectedSyrup,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Error al guardar la comanda manual.');
      }

      onOrderCreated(data.order);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Ocurrió un error inesperado.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 text-[#F4F4F5]">
      <div className="bg-[#151519] border border-[#2A2A32] w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#2A2A32] flex items-center justify-between bg-[#0E0E11]">
          <div>
            <h2 className="text-lg font-black text-white flex items-center gap-2">
              <span className="text-[#FACC15]">Tomar Pedido Manual</span>
              <span className="text-xs bg-[#2A2A32] text-[#D4D4D8] px-2 py-0.5 rounded-full font-bold">
                Caja / Cocina
              </span>
            </h2>
            <p className="text-xs text-[#A1A1AA] mt-0.5">
              Registra órdenes directas para comensales en local o clientes sin teléfono
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#1B1B20] hover:bg-[#2A2A32] text-[#D4D4D8] flex items-center justify-center transition-colors border border-[#2A2A32]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Modality Selector Tabs */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#A1A1AA] mb-2">
              Modalidad de Pedido
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setOrderType('DINE_IN')}
                className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition-all ${
                  orderType === 'DINE_IN'
                    ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                    : 'border-[#2A2A32] bg-[#0E0E11] text-[#D4D4D8] hover:border-[#3F3F46]'
                }`}
              >
                <UtensilsCrossed className="w-4 h-4 stroke-[2.5]" />
                <span>Mesa</span>
              </button>
              <button
                type="button"
                onClick={() => setOrderType('PICKUP')}
                className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition-all ${
                  orderType === 'PICKUP'
                    ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                    : 'border-[#2A2A32] bg-[#0E0E11] text-[#D4D4D8] hover:border-[#3F3F46]'
                }`}
              >
                <Clock className="w-4 h-4 stroke-[2.5]" />
                <span>Para Recoger</span>
              </button>
              <button
                type="button"
                onClick={() => setOrderType('DELIVERY')}
                className={`p-2.5 rounded-xl border text-xs font-black flex items-center justify-center gap-2 transition-all ${
                  orderType === 'DELIVERY'
                    ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                    : 'border-[#2A2A32] bg-[#0E0E11] text-[#D4D4D8] hover:border-[#3F3F46]'
                }`}
              >
                <MapPin className="w-4 h-4 stroke-[2.5]" />
                <span>A Domicilio</span>
              </button>
            </div>
          </div>

          {/* Customer & Location Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#D4D4D8] mb-1">
                Nombre del Cliente *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nombre para la orden"
                className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
              />
            </div>

            {orderType === 'DINE_IN' && (
              <div>
                <label className="block text-xs font-bold text-[#FACC15] mb-1">
                  Número de Mesa *
                </label>
                <input
                  type="text"
                  required
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder="Ej. Mesa 3"
                  className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
                />
              </div>
            )}

            {orderType === 'PICKUP' && (
              <div>
                <label className="block text-xs font-bold text-[#FACC15] mb-1">
                  Hora de recogida programada
                </label>
                <input
                  type="datetime-local"
                  required
                  min={getMinPickupTime()}
                  value={pickupTime}
                  onChange={(e) => setPickupTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
                />
              </div>
            )}
          </div>

          {orderType === 'DELIVERY' && (
            <div className="space-y-2">
              <div>
                <label className="block text-xs font-bold text-[#FACC15] mb-1">
                  Dirección de Entrega *
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Calle, zona, colonia, referencias..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#A1A1AA] mb-1">
                  Enlace de Google Maps (opcional)
                </label>
                <input
                  type="url"
                  value={googleMapsUrl}
                  onChange={(e) => setGoogleMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-slate-600"
                />
              </div>
            </div>
          )}

          {/* Product Selector Section - Grouped strictly by category */}
          <div className="p-3.5 rounded-2xl bg-[#0E0E11] border border-[#2A2A32] space-y-3">
            <span className="text-xs font-black uppercase tracking-wider text-[#FACC15]">
              Agregar producto a la comanda:
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-bold text-[#A1A1AA] mb-1">Categoría & Platillo</label>
                <select
                  value={selectedProductId}
                  onChange={(e) => handleProductChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#151519] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
                >
                  <option value="">-- Seleccionar platillo o bebida --</option>
                  {categories.map((cat) => (
                    <optgroup key={cat.id} label={cat.name}>
                      {cat.products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} - Q{p.price.toFixed(2)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              {currentProduct && (currentProduct.options.length > 0 || requiresBeerSelection(currentProduct.name)) && (
                <div>
                  <label className="block text-[11px] font-bold text-[#A1A1AA] mb-1">
                    {requiresBeerSelection(currentProduct.name) ? 'Tipo de cerveza *' : 'Opción / Variante'}
                  </label>
                  <select
                    value={selectedOptionName}
                    onChange={(e) => setSelectedOptionName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#151519] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
                  >
                    {requiresBeerSelection(currentProduct.name) && (
                      <option value="">-- Selecciona Gallo, Tecate o Corona --</option>
                    )}
                    {(requiresBeerSelection(currentProduct.name)
                      ? BEER_OPTIONS.map((name) =>
                          currentProduct.options.find((option) => option.name === name) ?? { name, price: 0 }
                        )
                      : currentProduct.options
                    ).map((opt) => (
                      <option key={opt.name} value={opt.name}>
                        {opt.name} {opt.price > 0 ? `(Q${opt.price.toFixed(2)})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Toppings for fresas if available */}
            {currentProduct && currentProduct.toppings.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-[#A1A1AA] mb-1">
                  Toppings (hasta 3): {selectedToppings.length}/3
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {currentProduct.toppings.map((top) => {
                    const isSelected = selectedToppings.includes(top.name);
                    return (
                      <button
                        key={top.name}
                        type="button"
                        onClick={() => {
                          if (isSelected) {
                            setSelectedToppings(selectedToppings.filter((t) => t !== top.name));
                          } else if (selectedToppings.length < 3) {
                            setSelectedToppings([...selectedToppings, top.name]);
                          }
                        }}
                        className={`text-[11px] p-1.5 rounded-lg border text-left truncate transition-colors ${
                          isSelected
                            ? 'border-[#FACC15] bg-[#FACC15]/20 text-[#FDE047] font-bold'
                            : 'border-[#2A2A32] text-[#A1A1AA] hover:text-white'
                        }`}
                      >
                        {top.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Syrup for fresas */}
            {currentProduct && currentProduct.syrups.length > 0 && (
              <div>
                <label className="block text-[11px] font-bold text-[#A1A1AA] mb-1">Jarabe (máximo 1):</label>
                <div className="flex gap-2">
                  {currentProduct.syrups.map((syr) => (
                    <button
                      key={syr.name}
                      type="button"
                      onClick={() => setSelectedSyrup(selectedSyrup === syr.name ? '' : syr.name)}
                      className={`text-xs px-2.5 py-1 rounded-lg border transition-colors ${
                        selectedSyrup === syr.name
                          ? 'border-[#FACC15] bg-[#FACC15]/20 text-[#FDE047] font-bold'
                          : 'border-[#2A2A32] text-[#A1A1AA] hover:text-white'
                      }`}
                    >
                      {syr.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity and Add Button */}
            {currentProduct && (
              <div className="flex items-center justify-between pt-2">
                <div className="flex items-center gap-2">
                  <div className="text-xs text-[#A1A1AA] font-bold">
                    <span>Cantidad:</span>
                    {requiresBeerSelection(currentProduct.name) && !selectedOptionName && (
                      <span className="block text-[#FACC15]">Selecciona el tipo de cerveza para continuar.</span>
                    )}
                  </div>
                  <div className="flex items-center bg-[#151519] border border-[#2A2A32] rounded-lg p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="w-6 h-6 rounded bg-[#1B1B20] flex items-center justify-center text-white"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-8 text-center text-xs font-black text-[#FACC15]">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity(quantity + 1)}
                      className="w-6 h-6 rounded bg-[#1B1B20] flex items-center justify-center text-white"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddProductToManualOrder}
                  disabled={requiresBeerSelection(currentProduct.name) && !selectedOptionName}
                  className="px-3.5 py-2 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0B0D] font-black text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-4 h-4 stroke-[3]" />
                  <span>Añadir a comanda</span>
                </button>
              </div>
            )}
          </div>

          {/* Items In Order Table */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-[#A1A1AA] uppercase tracking-wider block">
              Ítems en esta orden ({orderItems.length})
            </span>
            {orderItems.length === 0 ? (
              <p className="text-xs text-[#71717A] italic py-2">
                Aún no has agregado productos a esta comanda.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {orderItems.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-extrabold text-white">
                        {item.quantity}x {item.productName}
                      </span>
                      {item.selectedOption && (
                        <span className="text-[#FACC15] ml-1.5 font-bold">
                          ({requiresBeerSelection(item.productName)
                            ? `Tipo de cerveza: ${item.selectedOption}`
                            : item.selectedOption})
                        </span>
                      )}
                      {item.selectedToppings && item.selectedToppings.length > 0 && (
                        <span className="text-[#A1A1AA] ml-1.5">
                          [{item.selectedToppings.join(', ')}]
                        </span>
                      )}
                      {item.selectedSyrup && (
                        <span className="text-[#A1A1AA] ml-1.5">+{item.selectedSyrup}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-black text-[#FACC15]">
                        Q{item.subtotal.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(idx)}
                        className="text-[#71717A] hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional kitchen notes */}
          <div>
            <label className="block text-xs font-bold text-[#A1A1AA] mb-1">
              Notas para cocina (opcional)
            </label>
            <input
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej. Sin cebolla, salsas aparte, etc."
              className="w-full px-3 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#FACC15]"
            />
          </div>

          {error && (
            <div className="p-3 bg-rose-950/40 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0E0E11] border-t border-[#2A2A32] flex items-center justify-between">
          <div>
            <span className="text-[10px] text-[#A1A1AA] uppercase font-bold tracking-wider">Total comanda:</span>
            <div className="text-xl font-black text-white">
              <span className="text-[#FACC15] text-sm mr-0.5">Q</span>
              {totalCalculated.toFixed(2)}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-[#2A2A32] text-[#D4D4D8] hover:bg-[#1B1B20] font-bold text-xs transition-colors"
            >
              Cancelar
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || orderItems.length === 0}
              className="px-5 py-2.5 rounded-xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-40 text-[#0B0B0D] font-black text-xs flex items-center gap-2 shadow-lg shadow-[#FACC15]/20 transition-all"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4 stroke-[2.5]" />
              )}
              <span>Guardar y Enviar a Cocina</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
