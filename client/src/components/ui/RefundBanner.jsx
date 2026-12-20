import React from 'react';
import { Link } from 'react-router-dom';
import { RotateCcw } from 'lucide-react';

export function RefundBanner() {
   return (
      <Link
         to="/refund-policy"
         className="ls-keep-dark ls-keep-white flex items-center justify-center gap-2.5 w-full px-4 py-2.5 rounded-xl text-center transition-opacity hover:opacity-90"
         style={{ backgroundColor: '#141414', color: '#FFFFFF' }}
      >
         <RotateCcw size={16} className="shrink-0" style={{ color: '#E53935' }} />
         <span className="text-xs sm:text-sm font-bold">Not happy? Get a refund, no reason needed.</span>
         <span className="hidden sm:inline text-xs underline" style={{ color: 'rgba(255,255,255,0.7)' }}>7-day refunds</span>
      </Link>
   );
}
