import React from 'react';
import { OrderType } from '@/lib/types';
import { ShoppingBag, Truck, UtensilsCrossed, Clock, MapPin, ExternalLink } from 'lucide-react';

interface Props {
  currentType: OrderType;
  onChange: (type: OrderType) => void;
}

export const ModalitySelector: React.FC<Props> = ({ currentType, onChange }) => {
  const options = [
    {
      id: 'PICKUP' as OrderType,
      label: 'Para recoger',
      sublabel: 'Pasa a traer tu orden',
      icon: ShoppingBag,
      tag: 'Min. 30 min'
    },
    {
      id: 'DELIVERY' as OrderType,
      label: 'A domicilio',
      sublabel: 'Te lo llevamos directo',
      icon: Truck,
      tag: 'Con GPS'
    },
    {
      id: 'DINE_IN' as OrderType,
      label: 'Mesa restaurante',
      sublabel: 'Pide desde tu mesa',
      icon: UtensilsCrossed,
      tag: 'En local'
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#A1A1AA] flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-[#FACC15]" /> Modalidad de pedido:
        </span>
        <span className="text-[10px] bg-[#1B1B20] text-[#D4D4D8] border border-[#2A2A32] px-2 py-0.5 rounded-full font-semibold">
          Puedes cambiarla antes de enviar
        </span>
      </div>
      
      <div className="grid grid-cols-3 gap-2">
        {options.map((opt) => {
          const Icon = opt.icon;
          const isActive = currentType === opt.id;
          return (
            <button
              key={opt.id}
              onClick={() => onChange(opt.id)}
              type="button"
              className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all duration-200 text-center relative ${
                isActive
                  ? 'bg-[#FACC15] text-[#0B0B0D] border-[#FDE047] shadow-lg shadow-[#FACC15]/15'
                  : 'bg-[#151519] border-[#2A2A32] text-[#D4D4D8] hover:bg-[#1B1B20] hover:border-[#3F3F46]'
              }`}
            >
              <div className={`p-2 rounded-xl mb-1.5 transition-colors ${
                isActive ? 'bg-[#0B0B0D]/10 text-[#0B0B0D]' : 'bg-[#0E0E11] text-[#FACC15]'
              }`}>
                <Icon className="w-5 h-5 stroke-[2.2]" />
              </div>
              <span className="text-xs sm:text-sm font-extrabold leading-tight">{opt.label}</span>
              <span className={`text-[10px] hidden sm:block mt-0.5 font-medium ${
                isActive ? 'text-[#0B0B0D]/80' : 'text-[#A1A1AA]'
              }`}>
                {opt.sublabel}
              </span>
              <span className={`mt-1.5 text-[9px] px-2 py-0.5 rounded-full font-black ${
                isActive ? 'bg-[#0B0B0D] text-[#FACC15]' : 'bg-[#0E0E11] text-[#A1A1AA] border border-[#2A2A32]'
              }`}>
                {opt.tag}
              </span>
            </button>
          );
        })}
      </div>
      {currentType === 'PICKUP' && (
        <a
          href="https://maps.app.goo.gl/pjF6fizvDVroQhNF6"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors"
        >
          <span className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0" />
            <span>Ubicación de Donde Mely para recoger tu pedido</span>
          </span>
          <ExternalLink className="h-4 w-4 shrink-0" />
        </a>
      )}
    </div>
  );
};
