import React from 'react';
import { cn } from '../../utils/cn';

export function BrandMark({ className = '' }) {
   return (
      <span className={cn('inline-flex items-baseline font-black uppercase tracking-[0.18em] text-white select-none', className)}>
         <span className="text-[#D71920]">L</span>
         <span>atest Smart</span>
      </span>
   );
}
