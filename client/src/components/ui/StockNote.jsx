import React from 'react';
import { maxQtyFor } from '../../context/CartContext';

/** Tells the shopper when a bag line has sold out. How many are left is never shown. */
export default function StockNote({ item }) {
   const left = maxQtyFor(item.product, item.size);
   if (left <= 0) {
      return <span className="text-[11px] font-semibold text-[#FF6B6B]">Sold out. Please remove</span>;
   }
   return null;
}
