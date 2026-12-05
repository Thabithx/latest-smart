import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Geometric 3D faceted red prism glyph specifically for the single 'A' in LATEST.
 */
function RedPrismA() {
   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 22 22"
         className="inline-block h-[0.76em] w-auto -mx-[0.02em] shrink-0 align-baseline"
         fill="none"
      >
         {/* Left sunlit bright vermilion facet */}
         <polygon points="1.2,20.5 11,1.2 11,7.8 5.2,20.5" fill="#FF5252" />
         {/* Right deep ruby shaded facet */}
         <polygon points="11,1.2 20.8,20.5 16.8,20.5 11,7.8" fill="#B71C1C" />
         {/* Inner triangular prism facet crossbar */}
         <polygon points="6.6,15.6 15.4,15.6 13.7,12.2 8.3,12.2" fill="#E53935" />
         {/* Crisp specular prism ridge lines */}
         <path
            d="M11 1.4L11 7.6M1.5 20.3L11 1.4L20.5 20.3"
            stroke="#FFFFFF"
            strokeOpacity="0.45"
            strokeWidth="0.7"
            strokeLinejoin="round"
         />
      </svg>
   );
}

export function BrandMark({ className = '', bare = false }) {
   const themeCtx = useTheme();
   const isWhiteMode = themeCtx?.isWhiteMode ?? true;

   return (
      <span
         style={{ fontFamily: "'Space Grotesk', 'Plus Jakarta Sans', 'Inter', sans-serif" }}
         className={cn(
            'inline-flex items-baseline font-semibold uppercase tracking-[-0.025em] select-none leading-none transition-colors duration-200',
            !bare && isWhiteMode
               ? 'ls-keep-dark ls-keep-white bg-[#141414] text-white px-2.5 py-1.5 border border-black/15'
               : 'ls-keep-white text-white',
            className
         )}
      >
         <span className="text-white">L</span>
         <RedPrismA />
         <span className="sr-only">A</span>
         <span className="text-white">TEST&nbsp;SMART</span>
      </span>
   );
}
