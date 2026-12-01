import React from 'react';
import { Link } from 'react-router-dom';

const PromoTicker = ({ message = 'Free delivery on orders over LKR 10,000' }) => {
   return (
      <div className="w-full bg-[#161616] border-b border-white/10 py-2 px-4 text-center">
         <p className="text-[11px] font-semibold tracking-wider text-white/80 flex items-center justify-center gap-2 flex-wrap">
            <span className="inline-block w-1.5 h-1.5 bg-[#E53935]" aria-hidden="true" />
            <span>{message}</span>
            <Link to="/products" className="text-white underline underline-offset-4 hover:text-[#E53935] transition-colors font-bold">
               Shop Now
            </Link>
         </p>
      </div>
   );
};

export default PromoTicker;
