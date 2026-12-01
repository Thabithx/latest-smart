import React from 'react';
import { cn } from '../../utils/cn';

export function BrandMark({ className = '' }) {
   return (
      <span className={cn('inline-flex items-baseline font-extrabold uppercase tracking-[0.18em] text-white select-none', className)}>
         <span className="text-[#E53935]">L</span>
         <span>atest Smart</span>
      </span>
   );
}
