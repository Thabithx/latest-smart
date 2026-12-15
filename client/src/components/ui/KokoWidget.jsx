import React, { useState } from 'react';
import { KOKO_ENABLED } from '../../config/payments';

export function KokoWidget({ price, className = '' }) {
   const [imgError, setImgError] = useState(false);

   if (!KOKO_ENABLED || !price || price <= 0) return null;

   const installment = (price / 3).toFixed(2);
   const formattedInstallment = Number(installment).toLocaleString();

   return (
      <div className={`flex flex-wrap items-center gap-1.5 text-xs text-white/60 ${className}`}>
         <span>or 3 interest-free payments of</span>
         <span className="font-bold text-white">LKR {formattedInstallment}</span>
         <span>with</span>
         <a
            href="https://paykoko.com/customer-education"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center px-2 py-0.5 bg-white text-[#161616] hover:bg-white/90 transition-colors font-black text-[10px] tracking-wider"
            aria-label="Learn about Koko 3-installment payments"
         >
            {imgError ? (
               <span>KOKO</span>
            ) : (
               <img
                  src="https://paykoko.com/img/logo1.7ff549c0.png"
                  alt="Koko"
                  onError={() => setImgError(true)}
                  className="h-[13px] w-auto"
               />
            )}
         </a>
      </div>
   );
}
