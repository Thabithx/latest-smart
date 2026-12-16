import React from 'react';
import { MapPin, MessageCircle, Store } from 'lucide-react';

export const SHOP_MAP_URL = 'https://www.google.com/maps/search/?api=1&query=New+Bus+Stand+Near+BOC+Bank+Anuradhapura+50000+Sri+Lanka';
export const SHOP_WHATSAPP = '94720902629';

/** Replaces the buy buttons on products that are sold in the shop only. */
export function InStoreOnlyPanel({ productName = '', size = '', color = '' }) {
   const detail = [size && `size ${size}`, color].filter(Boolean).join(', ');
   const message = `Hi Latest Smart, is "${productName}"${detail ? ` (${detail})` : ''} available in the shop?`;
   return (
      <div className="border border-white/20 bg-[#161616] p-5 space-y-4">
         <div className="flex items-start gap-3">
            <Store size={20} className="text-[#D71920] shrink-0 mt-0.5" />
            <div className="space-y-1">
               <p className="text-sm font-bold uppercase tracking-wider text-white">Available in shop</p>
               <p className="text-xs text-white/65 leading-relaxed">
                  This piece isn't sold online. Try it on and buy it at our Anuradhapura shop: New Bus Stand, near BOC Bank.
                  Open Monday to Saturday, 9:30 AM to 7:30 PM.
               </p>
            </div>
         </div>
         <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
               href={SHOP_MAP_URL}
               target="_blank"
               rel="noopener noreferrer"
               className="min-h-[48px] bg-[#D71920] hover:bg-[#B8141A] text-white text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors"
            >
               <MapPin size={15} /> Get Directions
            </a>
            <a
               href={`https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(message)}`}
               target="_blank"
               rel="noopener noreferrer"
               className="min-h-[48px] bg-white text-[#1C1C1C] hover:bg-white/90 text-xs font-bold uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-colors"
            >
               <MessageCircle size={15} /> Ask on WhatsApp
            </a>
         </div>
      </div>
   );
}
