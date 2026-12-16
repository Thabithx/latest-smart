import React from 'react';
import { maxQtyFor } from '../../context/CartContext';

/** Tells the shopper when a bag line is at the last pieces on the shelf, or sold out. */
export default function StockNote({ item }) {
   const left = maxQtyFor(item.product, item.size);
   if (left >= 99) return null;
   if (left <= 0) {
      return <span className="text-[11px] font-semibold text-[#FF6B6B]">Sold out. Please remove</span>;
   }
   if (item.quantity >= left) {
      return <span className="text-[11px] text-white/50">{left === 1 ? 'Last piece' : `Only ${left} left`}</span>;
   }
   return null;
}
