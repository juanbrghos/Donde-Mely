import React, { useState, useEffect } from 'react';
import { Product, ProductOption, CartItem, BEER_OPTIONS, requiresBeerSelection } from '@/lib/types';
import { X, Plus, Minus, Check } from 'lucide-react';
import Image from 'next/image';

interface Props {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: CartItem) => void;
}

export const ProductModal: React.FC<Props> = ({
  product,
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const [selectedOption, setSelectedOption] = useState<ProductOption | null>(null);
  const [selectedToppings, setSelectedToppings] = useState<string[]>([]);
  const [selectedSyrup, setSelectedSyrup] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [imgSrc, setImgSrc] = useState('');

  useEffect(() => {
    if (product) {
      setImgSrc(product.imageUrl);
      setQuantity(1);
      setSelectedToppings([]);
      setSelectedSyrup('');

      if (requiresBeerSelection(product.name)) {
        setSelectedOption(null);
      } else if (product.options.length > 0) {
        setSelectedOption(product.options[0]);
      } else {
        setSelectedOption(null);
      }
    }
  }, [product]);

  if (!isOpen || !product) return null;

  const currentUnitPrice = selectedOption && selectedOption.price > 0
    ? selectedOption.price
    : product.price;

  const currentSubtotal = Math.round(currentUnitPrice * quantity * 100) / 100;
  const isBeerSelectionRequired = requiresBeerSelection(product.name);

  const handleToggleTopping = (toppingName: string) => {
    if (selectedToppings.includes(toppingName)) {
      setSelectedToppings(selectedToppings.filter((t) => t !== toppingName));
    } else {
      if (selectedToppings.length < 3) {
        setSelectedToppings([...selectedToppings, toppingName]);
      }
    }
  };

  const handleAdd = () => {
    if (requiresBeerSelection(product.name) && !selectedOption) return;

    const cartItem: CartItem = {
      id: `${product.id}-${selectedOption?.name || 'def'}-${selectedToppings.sort().join('-')}-${selectedSyrup || 'none'}`,
      product,
      quantity,
      selectedOption: selectedOption?.name,
      selectedOptionPrice: selectedOption && selectedOption.price > 0 ? selectedOption.price : undefined,
      selectedToppings: selectedToppings.length > 0 ? selectedToppings : undefined,
      selectedSyrup: selectedSyrup || undefined,
      unitPrice: currentUnitPrice,
      subtotal: currentSubtotal,
    };

    onAddToCart(cartItem);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="bg-[#151519] border border-[#2A2A32] w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden animate-slide-up text-[#F4F4F5]">
        {/* Header with image */}
        <div className="relative aspect-video sm:aspect-[2/1] w-full bg-[#0E0E11] overflow-hidden">
          <Image
            src={imgSrc || '/menu/default-placeholder.svg'}
            alt={product.name}
            fill
            className="object-cover"
            onError={() => setImgSrc('/menu/default-placeholder.svg')}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#151519] via-transparent to-black/40" />
          
          <button
            onClick={onClose}
            className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-[#0B0B0D]/70 hover:bg-[#0B0B0D] text-white flex items-center justify-center transition-colors border border-[#2A2A32]"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3 left-4 right-4 text-white">
            <span className="text-[10px] uppercase font-black tracking-widest text-[#FACC15] bg-[#0B0B0D]/80 border border-[#FACC15]/30 px-2.5 py-0.5 rounded-full inline-block mb-1">
              Personaliza tu orden
            </span>
            <h2 className="text-xl sm:text-2xl font-black">{product.name}</h2>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 divide-y divide-[#2A2A32]">
          {product.description && (
            <p className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">
              {product.description}
            </p>
          )}

          {/* Options (e.g. Con alcohol / Sin alcohol, Conchas Docena / Media docena, Ceviche variantes) */}
          {(isBeerSelectionRequired || product.options.length > 0) && (
            <div className="pt-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8] mb-2.5 flex items-center justify-between">
                <span>{isBeerSelectionRequired ? 'Tipo de cerveza:' : 'Selecciona una opción:'}</span>
                <span className="text-[#FACC15] text-[11px] font-bold">Obligatorio</span>
              </h4>
              <div className="grid grid-cols-2 gap-2">
                {(isBeerSelectionRequired
                  ? BEER_OPTIONS.map((name) =>
                      product.options.find((option) => option.name === name) ?? { id: name, name, price: 0 }
                    )
                  : product.options
                ).map((opt) => {
                  const isSelected = selectedOption?.name === opt.name;
                  return (
                    <button
                      key={opt.name}
                      type="button"
                      onClick={() => setSelectedOption(opt)}
                      className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                        isSelected
                          ? 'border-[#FACC15] bg-[#FACC15]/10 text-[#FDE047] font-bold'
                          : 'border-[#2A2A32] bg-[#0E0E11] hover:border-[#3F3F46] text-[#D4D4D8]'
                      }`}
                    >
                      <div className="text-xs sm:text-sm">
                        <span>{opt.name}</span>
                        {opt.price > 0 && (
                          <div className="text-[11px] text-[#FACC15] font-black mt-0.5">
                            Q{opt.price.toFixed(2)}
                          </div>
                        )}
                      </div>
                      <div
                        className={`w-5 h-5 rounded-full flex items-center justify-center border ${
                          isSelected
                            ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                            : 'border-[#3F3F46] bg-[#151519]'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Toppings (for Fresas con crema - max 3) */}
          {product.toppings.length > 0 && (
            <div className="pt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                  Toppings permitidos (Hasta 3):
                </h4>
                <span
                  className={`text-xs px-2.5 py-0.5 rounded-full font-black ${
                    selectedToppings.length === 3
                      ? 'bg-[#EAB308]/20 text-[#FDE047] border border-[#FACC15]/40'
                      : 'bg-[#0E0E11] text-[#A1A1AA] border border-[#2A2A32]'
                  }`}
                >
                  {selectedToppings.length} / 3 seleccionados
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {product.toppings.map((top) => {
                  const isSelected = selectedToppings.includes(top.name);
                  const isMaxReached = selectedToppings.length >= 3 && !isSelected;
                  return (
                    <button
                      key={top.name}
                      type="button"
                      disabled={isMaxReached}
                      onClick={() => handleToggleTopping(top.name)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-all ${
                        isSelected
                          ? 'border-[#FACC15] bg-[#FACC15]/10 text-[#FDE047] font-bold'
                          : isMaxReached
                          ? 'opacity-30 border-[#2A2A32] bg-[#0E0E11] cursor-not-allowed text-[#71717A]'
                          : 'border-[#2A2A32] bg-[#0E0E11] hover:border-[#3F3F46] text-[#D4D4D8]'
                      }`}
                    >
                      <span className="truncate">{top.name}</span>
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center border ${
                          isSelected
                            ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                            : 'border-[#3F3F46] bg-[#151519]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Syrups (for Fresas con crema - max 1) */}
          {product.syrups.length > 0 && (
            <div className="pt-4">
              <div className="flex items-center justify-between mb-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">
                  Jarabe opcional (Máximo 1):
                </h4>
                <span className="text-xs text-[#A1A1AA] font-medium">Opcional</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {product.syrups.map((syr) => {
                  const isSelected = selectedSyrup === syr.name;
                  return (
                    <button
                      key={syr.name}
                      type="button"
                      onClick={() => setSelectedSyrup(isSelected ? '' : syr.name)}
                      className={`p-2.5 rounded-xl border text-left flex items-center justify-between text-xs transition-all ${
                        isSelected
                          ? 'border-[#FACC15] bg-[#FACC15]/10 text-[#FDE047] font-bold'
                          : 'border-[#2A2A32] bg-[#0E0E11] hover:border-[#3F3F46] text-[#D4D4D8]'
                      }`}
                    >
                      <span>{syr.name}</span>
                      <div
                        className={`w-4 h-4 rounded-full flex items-center justify-center border ${
                          isSelected
                            ? 'border-[#FACC15] bg-[#FACC15] text-[#0B0B0D]'
                            : 'border-[#3F3F46] bg-[#151519]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Stepper */}
          <div className="pt-4 flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#D4D4D8]">Cantidad:</span>
            <div className="flex items-center gap-3 bg-[#0E0E11] p-1.5 rounded-2xl border border-[#2A2A32]">
              <button
                type="button"
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                className="w-8 h-8 rounded-xl bg-[#1B1B20] hover:bg-[#2A2A32] text-white flex items-center justify-center transition-colors border border-[#2A2A32]"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-6 text-center font-black text-[#FACC15] text-base">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity(quantity + 1)}
                className="w-8 h-8 rounded-xl bg-[#1B1B20] hover:bg-[#2A2A32] text-white flex items-center justify-center transition-colors border border-[#2A2A32]"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer with Subtotal and Action */}
        <div className="p-4 bg-[#0E0E11] border-t border-[#2A2A32] flex items-center justify-between gap-4">
          <div>
            <span className="text-[10px] text-[#A1A1AA] uppercase font-bold tracking-wider block">Total producto:</span>
            <div className="text-xl font-black text-white">
              <span className="text-[#FACC15] text-sm mr-0.5">Q</span>
              {currentSubtotal.toFixed(2)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={isBeerSelectionRequired && !selectedOption}
            className="flex-1 py-3 px-5 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] disabled:opacity-40 disabled:cursor-not-allowed text-[#0B0B0D] font-black text-sm shadow-lg shadow-[#FACC15]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
          >
            <span>Agregar a la orden</span>
          </button>
        </div>
      </div>
    </div>
  );
};
