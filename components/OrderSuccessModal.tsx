import React from 'react';
import { Order } from '@/lib/types';
import { requiresBeerSelection } from '@/lib/types';
import { CheckCircle2, Clock, MapPin, UtensilsCrossed, AlertTriangle, ExternalLink } from 'lucide-react';

interface Props {
  order: Order | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<Props> = ({ order, isOpen, onClose }) => {
  if (!isOpen || !order) return null;

  const formatDateTime = (dateStr?: string | null) => {
    if (!dateStr) return '';
    const d = new Date(dateStr);
    return d.toLocaleTimeString('es-GT', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const getModalityLabel = () => {
    switch (order.orderType) {
      case 'PICKUP':
        return 'Para pasar a recoger';
      case 'DELIVERY':
        return 'Entrega a domicilio';
      case 'DINE_IN':
        return `Mesa ${order.tableNumber || ''}`;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in text-[#F4F4F5]">
      <div className="bg-[#151519] border border-[#2A2A32] w-full max-w-md rounded-3xl shadow-2xl p-6 text-center space-y-5 animate-slide-up">
        {/* Success Icon */}
        <div className="w-16 h-16 bg-[#FACC15]/10 border border-[#FACC15]/30 text-[#FACC15] rounded-full flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-10 h-10" />
        </div>

        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#FACC15] bg-[#0E0E11] border border-[#FACC15]/30 px-3 py-1 rounded-full">
            ¡Pedido Recibido en Cocina!
          </span>
          <h2 className="text-2xl font-black text-white mt-2">
            Orden #{order.orderNumber}
          </h2>
          <p className="text-xs text-[#A1A1AA] mt-1">
            Gracias por tu preferencia, {order.customerName}.
          </p>
        </div>

        {/* Modality Details Box */}
        <div className="p-4 bg-[#0E0E11] rounded-2xl border border-[#2A2A32] text-left text-xs space-y-2.5">
          <div className="flex items-center justify-between border-b border-[#2A2A32] pb-2">
            <span className="text-[#A1A1AA] font-medium">Modalidad:</span>
            <span className="font-extrabold text-[#F4F4F5] flex items-center gap-1.5">
              {order.orderType === 'PICKUP' && <Clock className="w-3.5 h-3.5 text-[#FACC15]" />}
              {order.orderType === 'DELIVERY' && <MapPin className="w-3.5 h-3.5 text-[#FACC15]" />}
              {order.orderType === 'DINE_IN' && <UtensilsCrossed className="w-3.5 h-3.5 text-[#FACC15]" />}
              {getModalityLabel()}
            </span>
          </div>

          {order.orderType === 'PICKUP' && order.pickupTime && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[#A1A1AA]">Hora programada:</span>
                <span className="font-bold text-[#F4F4F5]">
                  {formatDateTime(order.pickupTime)}
                </span>
              </div>
              {order.pickupMarginEnd && (
                <div className="flex items-center justify-between text-[#FDE047] font-semibold">
                  <span>Ventana límite (40 min):</span>
                  <span>Hasta las {formatDateTime(order.pickupMarginEnd)}</span>
                </div>
              )}
              <div className="p-2.5 bg-[#1B1B20] rounded-xl border border-[#EAB308]/30 text-[11px] text-[#D4D4D8] flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-[#FACC15] flex-shrink-0 mt-0.5" />
                <span>
                  Recuerda presentarte dentro de los 40 minutos posteriores a tu hora. Si no te presentas, la orden pasará a estar disponible según demanda.
                </span>
              </div>
              <a
                href="https://maps.app.goo.gl/pjF6fizvDVroQhNF6"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-bold text-amber-800 underline"
              >
                <MapPin className="h-3.5 w-3.5" />
                Ver ubicación para recoger
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {order.orderType === 'DELIVERY' && (
            <div>
              <span className="text-[#A1A1AA] block font-medium">Dirección de entrega:</span>
              <p className="font-semibold text-[#F4F4F5] mt-0.5">{order.deliveryAddress}</p>
            </div>
          )}

          {order.orderType === 'DINE_IN' && (
            <div className="flex items-center justify-between">
              <span className="text-[#A1A1AA]">Mesa asignada:</span>
              <span className="font-bold text-[#FACC15]">{order.tableNumber}</span>
            </div>
          )}

          <div className="space-y-1.5 border-t border-[#2A2A32] pt-2">
            <span className="text-[#A1A1AA] font-medium">Productos:</span>
            {order.items.map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-2">
                <span className="font-semibold text-[#F4F4F5]">
                  {item.quantity}x {item.productName}
                  {item.selectedOption && (
                    <span className="block text-[11px] text-[#FACC15]">
                      {requiresBeerSelection(item.productName)
                        ? `Tipo de cerveza: ${item.selectedOption}`
                        : item.selectedOption}
                    </span>
                  )}
                </span>
                <span className="font-bold whitespace-nowrap">Q{item.subtotal.toFixed(2)}</span>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#2A2A32] font-black text-sm">
            <span className="text-[#A1A1AA]">Total a pagar:</span>
            <span className="text-[#FACC15]">Q{order.total.toFixed(2)}</span>
          </div>
        </div>

        {/* Action Button */}
        <button
          onClick={onClose}
          className="w-full py-3 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-[#0B0B0D] font-black text-sm shadow-lg shadow-[#FACC15]/20 transition-all"
        >
          Entendido / Hacer otro pedido
        </button>
      </div>
    </div>
  );
};
