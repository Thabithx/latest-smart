import React from 'react';
import { cn } from '../../utils/cn';

function InvertedRedA() {
   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 18 20"
         className="inline-block h-[0.72em] w-auto -mx-[0.02em] shrink-0 align-baseline"
         fill="none"
      >
         <path
            d="M1.1 19L7.65 1.2H10.35L16.9 19H14.05L9.0 4.65L3.95 19H1.1Z"
            fill="#E53935"
         />
      </svg>
   );
}

export function BrandMark({ className = '' }) {
   return (
      <span
         style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', 'Inter', sans-serif" }}
         className={cn(
            'inline-flex items-baseline font-semibold uppercase tracking-[-0.025em] text-white select-none leading-none',
            className
         )}
      >
         <span>L</span>
         <InvertedRedA />
         <span>TEST&nbsp;SM</span>
         <InvertedRedA />
         <span>RT</span>
      </span>
   );
}
