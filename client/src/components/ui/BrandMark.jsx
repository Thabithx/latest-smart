import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

export function BrandMark({ className = '', bare = false }) {
   const themeCtx = useTheme();
   const isWhiteMode = themeCtx?.isWhiteMode ?? true;

   const letterColorClass =
      !bare && isWhiteMode
         ? 'text-[#B91C1C]'
         : 'ls-keep-white text-white';

   return (
      <span
         style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', 'Inter', sans-serif" }}
         className={cn(
            'inline-flex items-baseline font-semibold uppercase tracking-[-0.025em] select-none leading-none transition-colors duration-200',
            letterColorClass,
            className
         )}
      >
         <span>LATEST&nbsp;SMART</span>
      </span>
   );
}
