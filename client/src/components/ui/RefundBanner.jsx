import React from 'react';
import { Link } from 'react-router-dom';

export function RefundBanner() {
   return (
      <Link to="/refund-policy" className="block w-full px-4 py-2.5 text-center">
         <span className="lx-serif italic text-[17px]">Not happy? Get a refund, no reason needed.</span>
         <span className="ml-3 text-[11px] underline underline-offset-4 opacity-70 whitespace-nowrap">Within 7 days</span>
      </Link>
   );
}
