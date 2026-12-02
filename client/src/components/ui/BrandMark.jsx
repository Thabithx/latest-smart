import React from 'react';
import { cn } from '../../utils/cn';

export function BrandMark({ className = '' }) {
   return (
      <span
         style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', 'Inter', sans-serif" }}
         className={cn(
            'inline-flex items-baseline font-semibold uppercase tracking-[-0.03em] text-white select-none leading-none',
            className
         )}
      >
         {/* Subtly customised geometric grotesk red L */}
         <svg
            aria-hidden="true"
            viewBox="0 0 18 22"
            className="inline-block h-[0.76em] w-auto mr-[0.02em] shrink-0 self-baseline"
            fill="none"
         >
            <path
               d="M2.6 2.2C2.6 1.54 3.14 1 3.8 1H6.6L6.6 17.6H16.8L15.1 21H2.6V2.2Z"
               fill="#E53935"
            />
         </svg>
         <span className="sr-only">L</span>
         <span>ATEST&nbsp;SMART</span>
      </span>
   );
}
