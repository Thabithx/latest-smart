import React from 'react';
import { Link } from 'react-router-dom';

const PromoTicker = ({ message = 'Complimentary islandwide shipping on orders over LKR 10,000' }) => {
   return (
      <div className="w-full bg-[#161616] border-b border-white/10 py-2 px-4 text-center">
         <p className="text-[11px] font-medium tracking-wide text-white/65 flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-block w-1.5 h-1.5 bg-[#D71920]" aria-hidden="true" />
            <span>{message}</span>
            <Link to="/products" className="text-white/90 underline underline-offset-4 hover:text-white transition-colors font-semibold">
               Shop
            </Link>
         </p>
      </div>
   );
};

export default PromoTicker;
