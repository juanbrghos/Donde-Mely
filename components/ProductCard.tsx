import React, { useState } from 'react';
import { Product } from '@/lib/types';
import { Plus } from 'lucide-react';
import Image from 'next/image';

interface Props {
  product: Product;
  onSelect: (product: Product) => void;
}

export const ProductCard: React.FC<Props> = ({ product, onSelect }) => {
  const [imgSrc, setImgSrc] = useState(product.imageUrl);

  return (
    <div
      onClick={() => onSelect(product)}
      className="group bg-[#151519] hover:bg-[#1B1B20] rounded-2xl overflow-hidden border border-[#2A2A32] hover:border-[#FACC15]/40 shadow-sm hover:shadow-xl hover:shadow-[#FACC15]/5 transition-all duration-200 cursor-pointer flex flex-col active:scale-[0.98]"
    >
      {/* 1:1 Aspect Ratio Card Image Container */}
      <div className="relative aspect-square w-full bg-[#0E0E11] overflow-hidden border-b border-[#2A2A32]">
        <Image
          src={imgSrc}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className="object-cover group-hover:scale-105 transition-transform duration-300"
          onError={() => {
            setImgSrc('/menu/default-placeholder.svg');
          }}
          priority={false}
        />
        
        {/* Subtle vignette gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

        {/* Price Tag in Quetzales (Q) */}
        <div className="absolute bottom-2.5 left-2.5 bg-[#0B0B0D]/95 backdrop-blur-md text-white font-black text-xs sm:text-sm px-2.5 py-1 rounded-xl shadow-lg border border-[#2A2A32] flex items-center gap-1">
          <span className="text-[#FACC15] text-[11px] font-black">Q</span>
          <span>{product.price.toFixed(2)}</span>
        </div>

        {/* Add Button Badge (Yellow/Gold) */}
        <div className="absolute bottom-2.5 right-2.5 w-8 h-8 rounded-xl bg-[#FACC15] group-hover:bg-[#FDE047] text-[#0B0B0D] flex items-center justify-center shadow-lg transition-transform group-hover:scale-105">
          <Plus className="w-5 h-5 stroke-[3]" />
        </div>

        {/* Customization badge */}
        {(product.options.length > 0 || product.toppings.length > 0) && (
          <div className="absolute top-2.5 right-2.5 bg-[#0B0B0D]/90 backdrop-blur-md text-[#FACC15] border border-[#FACC15]/30 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full shadow">
            Personalizable
          </div>
        )}
      </div>

      {/* Info Section */}
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-extrabold text-[#F4F4F5] text-xs sm:text-sm leading-snug line-clamp-1 group-hover:text-[#FACC15] transition-colors">
            {product.name}
          </h3>
          {product.description && (
            <p className="text-[11px] text-[#A1A1AA] mt-1 line-clamp-2 leading-relaxed">
              {product.description}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
