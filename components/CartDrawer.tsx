import React, { useState } from 'react';
import { CartItem, OrderType, Order, BEER_OPTIONS, requiresBeerSelection } from '@/lib/types';
import {
  X,
  Trash2,
  Plus,
  Minus,
  MapPin,
  Clock,
  AlertTriangle,
  Send,
  Loader2,
  Navigation,
  Info
} from 'lucide-react';
import Image from 'next/image';
import { ModalitySelector } from './ModalitySelector';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  orderType: OrderType;
  onOrderTypeChange: (type: OrderType) => void;
  onUpdateQuantity: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onOrderSuccess: (order: Order) => void;
}

export const CartDrawer: React.FC<Props> = ({
  isOpen,
  onClose,
  items,
  orderType,
  onOrderTypeChange,
  onUpdateQuantity,
  onRemoveItem,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  if (!isOpen) return null;

  const totalAmount = items.reduce((sum, item) => sum + item.subtotal, 0);

  // Helper to get minimum pickup time string (now + 30 mins) in local time (HH:MM or datetime-local)
  const getMinPickupTime = () => {
    const minDate = new Date(Date.now() + 30 * 60 * 1000);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const yyyy = minDate.getFullYear();
    const mm = pad(minDate.getMonth() + 1);
    const dd = pad(minDate.getDate());
    const hh = pad(minDate.getHours());
    const min = pad(minDate.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  };

  const handleCaptureGPS = () => {
    if (!navigator.geolocation) {
      alert('Tu navegador no soporta geolocalización.');
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setLatitude(lat);
        setLongitude(lng);
        const generatedUrl = `https://www.google.com/maps?q=${lat},${lng}`;
        setGoogleMapsUrl(generatedUrl);
        setGpsLoading(false);
      },
      (err) => {
        console.error('Error GPS:', err);
        alert('No se pudo obtener la ubicación GPS automáticamente. Por favor ingresa el enlace de Google Maps manualmente.');
        setGpsLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (items.length === 0) {
      setErrorMessage('Tu carrito está vacío. Agrega productos para ordenar.');
      return;
    }

    if (items.some((item) =>
      requiresBeerSelection(item.product.name) &&
      !BEER_OPTIONS.some((option) => option === item.selectedOption)
    )) {
      setErrorMessage('Selecciona Gallo, Tecate o Corona para cada Picona, Michelada o Miche Pincho.');
      return;
    }

    if (!customerName.trim()) {
      setErrorMessage('Por favor ingresa tu nombre completo.');
      return;
    }

    // Modalidad 1: Recoger
    if (orderType === 'PICKUP') {
      if (!pickupTime) {
        setErrorMessage('Por favor selecciona la hora en que pasarás a recoger tu pedido.');
        return;
      }
      const selectedDate = new Date(pickupTime);
      const minDate = new Date(Date.now() + 30 * 60 * 1000 - 60000); // 30 min minimum
      if (selectedDate.getTime() < minDate.getTime()) {
        setErrorMessage('La hora de recogida debe ser como mínimo 30 minutos a partir de la hora actual.');
        return;
      }
    }

    // Modalidad 2: Domicilio
    if (orderType === 'DELIVERY') {
      if (!deliveryAddress.trim() || deliveryAddress.trim().length < 5) {
        setErrorMessage('Por favor escribe tu dirección exacta con referencias para el repartidor.');
        return;
      }
    }

    // Modalidad 3: Mesa
    if (orderType === 'DINE_IN') {
      if (!tableNumber.trim()) {
        setErrorMessage('Por favor indica tu número de mesa en el restaurante.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderType,
          customerName: customerName.trim(),
          pickupTime: orderType === 'PICKUP' ? new Date(pickupTime).toISOString() : undefined,
          deliveryAddress: orderType === 'DELIVERY' ? deliveryAddress.trim() : undefined,
          googleMapsUrl: orderType === 'DELIVERY' ? googleMapsUrl.trim() : undefined,
          latitude: orderType === 'DELIVERY' ? latitude : undefined,
          longitude: orderType === 'DELIVERY' ? longitude : undefined,
          tableNumber: orderType === 'DINE_IN' ? tableNumber.trim() : undefined,
          notes: notes.trim() || undefined,
          items: items.map((i) => ({
            productId: i.product.id,
            quantity: i.quantity,
            selectedOption: i.selectedOption,
            selectedToppings: i.selectedToppings,
            selectedSyrup: i.selectedSyrup,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'No se pudo procesar la orden.');
      }

      onOrderSuccess(data.order);
      onClose();
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Ocurrió un error inesperado al enviar el pedido.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/80 backdrop-blur-md flex justify-end animate-fade-in">
      <div className="bg-[#151519] border-l border-[#2A2A32] w-full max-w-lg h-full flex flex-col shadow-2xl overflow-hidden animate-slide-left text-[#F4F4F5]">
        {/* Header with Logo */}
        <div className="p-4 border-b border-[#2A2A32] flex items-center justify-between bg-[#0E0E11]">
          <div className="flex items-center gap-3">
            <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-[#2A2A32] bg-[#0B0B0D] flex-shrink-0">
              <Image
                src="/menu/Logo.jpeg"
                alt="Logo Donde Mely"
                fill
                className="object-contain"
              />
            </div>
            <div>
              <h2 className="font-black text-base text-white leading-tight">
                Tu Pedido ({items.length})
              </h2>
              <span className="text-[11px] font-bold text-[#FACC15]">Cevichería Donde Mely</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1B1B20] hover:bg-[#2A2A32] text-[#D4D4D8] flex items-center justify-center transition-colors border border-[#2A2A32]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Container */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Change Modality Selector within Cart */}
          <div className="bg-[#0E0E11] p-2.5 rounded-2xl border border-[#2A2A32]">
            <ModalitySelector currentType={orderType} onChange={onOrderTypeChange} />
          </div>

          {/* Cart Items List */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#A1A1AA]">
              Productos seleccionados
            </h3>
            {items.length === 0 ? (
              <div className="py-8 text-center text-[#71717A]">
                Tu carrito está vacío. Agrega tus platillos favoritos.
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="p-3 bg-[#0E0E11] border border-[#2A2A32] rounded-2xl flex items-center justify-between gap-3 shadow-xs"
                >
                  <div className="flex-1 min-w-0">
                    <h4 className="font-extrabold text-sm text-[#F4F4F5] truncate">
                      {item.product.name}
                    </h4>
                    {item.selectedOption && (
                      <span className="inline-block text-[11px] font-bold text-[#FACC15] bg-[#FACC15]/10 border border-[#FACC15]/20 px-2 py-0.5 rounded-md mt-0.5">
                        {requiresBeerSelection(item.product.name)
                          ? `Tipo de cerveza: ${item.selectedOption}`
                          : item.selectedOption}
                      </span>
                    )}
                    {item.selectedToppings && item.selectedToppings.length > 0 && (
                      <p className="text-[11px] text-[#A1A1AA] mt-0.5 line-clamp-1">
                        Toppings: {item.selectedToppings.join(', ')}
                      </p>
                    )}
                    {item.selectedSyrup && (
                      <p className="text-[11px] text-[#A1A1AA] line-clamp-1">
                        Jarabe: {item.selectedSyrup}
                      </p>
                    )}
                    <div className="text-xs font-black text-white mt-1">
                      Q{item.subtotal.toFixed(2)}{' '}
                      <span className="text-[10px] text-[#71717A] font-normal">
                        (Q{item.unitPrice.toFixed(2)} c/u)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center bg-[#151519] rounded-xl p-1 border border-[#2A2A32]">
                      <button
                        onClick={() => onUpdateQuantity(item.id, -1)}
                        className="w-6 h-6 rounded-lg bg-[#1B1B20] flex items-center justify-center text-[#D4D4D8] hover:bg-[#2A2A32]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-black text-[#FACC15]">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => onUpdateQuantity(item.id, 1)}
                        className="w-6 h-6 rounded-lg bg-[#1B1B20] flex items-center justify-center text-[#D4D4D8] hover:bg-[#2A2A32]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="p-1.5 text-[#71717A] hover:text-rose-400 transition-colors"
                      title="Eliminar"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Customer & Modality Specific Form */}
          <form id="orderForm" onSubmit={handleSubmitOrder} className="space-y-4 pt-2">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1">
                {orderType === 'DELIVERY'
                  ? 'Nombre de quien realiza y recibe el pedido *'
                  : orderType === 'DINE_IN'
                  ? 'Nombre para llamar tu orden *'
                  : 'Nombre de la persona que pasará a recoger *'}
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ej. Juan Pérez"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
              />
            </div>

            {/* Modalidad 1: Recoger fields */}
            {orderType === 'PICKUP' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1 flex items-center justify-between">
                    <span>Hora para pasar a recoger *</span>
                    <span className="text-[11px] text-[#FACC15] font-black">Mínimo +30 min</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    min={getMinPickupTime()}
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                  />
                </div>

                {/* Warning 40 min margin requirement */}
                <div className="p-3.5 rounded-2xl bg-[#1B1B20] border border-[#EAB308]/40 text-[#FDE047] text-xs space-y-1.5 shadow-sm">
                  <div className="flex items-center gap-1.5 font-black text-[#FACC15]">
                    <AlertTriangle className="w-4 h-4 text-[#FACC15] flex-shrink-0" />
                    <span>Margen de recogida: 40 minutos</span>
                  </div>
                  <p className="leading-relaxed text-[11px] text-[#D4D4D8]">
                    Dispones de un <strong>margen de 40 minutos</strong> a partir de la hora que programes para presentarte por tu pedido. Si no acudes dentro de ese tiempo, la orden se marcará como <strong>&quot;No recogido / Disponible según demanda&quot;</strong> para que el comercio disponga de los insumos según su demanda.
                  </p>
                </div>
              </div>
            )}

            {/* Modalidad 2: Entrega a domicilio fields */}
            {orderType === 'DELIVERY' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1">
                    Dirección exacta y referencias *
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Calle, avenida, número de casa, colonia, zona o puntos de referencia..."
                    className="w-full px-3.5 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                      Ubicación de Google Maps
                    </label>
                    <button
                      type="button"
                      onClick={handleCaptureGPS}
                      disabled={gpsLoading}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FACC15] hover:text-[#FDE047] bg-[#0E0E11] px-2.5 py-1 rounded-lg border border-[#2A2A32] hover:border-[#FACC15]/40 transition-colors"
                    >
                      {gpsLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Navigation className="w-3 h-3 text-[#FACC15]" />
                      )}
                      <span>{gpsLoading ? 'Detectando...' : 'Capturar mi GPS'}</span>
                    </button>
                  </div>
                  <div className="relative">
                    <MapPin className="w-4 h-4 absolute left-3 top-3 text-[#71717A]" />
                    <input
                      type="url"
                      value={googleMapsUrl}
                      onChange={(e) => setGoogleMapsUrl(e.target.value)}
                      placeholder="Pega aquí el enlace de Google Maps o usa el botón GPS"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                    />
                  </div>
                  {latitude && longitude && (
                    <span className="block text-[10px] text-[#FACC15] font-semibold mt-1">
                      Coordenadas capturadas: {latitude.toFixed(5)}, {longitude.toFixed(5)}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Modalidad 3: Mesa fields */}
            {orderType === 'DINE_IN' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-1">
                    Número de mesa en restaurante *
                  </label>
                  <input
                    type="text"
                    required
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Ej. Mesa 4 o Barra 2"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
                  />
                </div>
                <div className="p-3 bg-[#0E0E11] border border-[#2A2A32] rounded-xl text-[#A1A1AA] text-xs flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#FACC15] mt-0.5 flex-shrink-0" />
                  <span>El personal de cocina preparará tu orden y la llevará directamente a tu mesa.</span>
                </div>
              </div>
            )}

            {/* Optional Notes */}
            <div>
              <label className="block text-xs font-semibold text-[#A1A1AA] mb-1">
                Instrucciones adicionales para la cocina (opcional):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Sin picante, limón extra, etc."
                className="w-full px-3.5 py-2 rounded-xl bg-[#0E0E11] border border-[#2A2A32] text-xs text-white focus:outline-none focus:ring-2 focus:ring-[#FACC15] font-medium"
              />
            </div>

            {errorMessage && (
              <div className="p-3 bg-rose-950/40 border border-rose-800 text-rose-300 rounded-xl text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="p-4 bg-[#0E0E11] border-t border-[#2A2A32] space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase font-bold tracking-wider text-[#A1A1AA]">Total a pagar:</span>
            <div className="text-2xl font-black text-white">
              <span className="text-[#FACC15] text-lg mr-0.5">Q</span>
              {totalAmount.toFixed(2)}
            </div>
          </div>

          <button
            type="submit"
            form="orderForm"
            disabled={isSubmitting || items.length === 0}
            className="w-full py-3.5 px-4 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0B0D] font-black text-sm shadow-xl shadow-[#FACC15]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Enviando orden a cocina...</span>
              </>
            ) : (
              <>
                <Send className="w-5 h-5" />
                <span>Confirmar y Enviar Pedido</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
