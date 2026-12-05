import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Solid red filled 3D faceted prism glyph replacing the single 'A' in LATEST.
 */
function RedPrismA() {
   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 22 22"
         className="inline-block h-[0.76em] w-auto -mx-[0.01em] shrink-0 align-baseline"
         fill="none"
      >
         {/* Solid bright scarlet left prism face */}
         <polygon points="1.4,20.2 11.2,1.2 9.4,20.2" fill="#FF4B42" />
         {/* Solid core crimson right prism face */}
         <polygon points="11.2,1.2 20.6,20.2 9.4,20.2" fill="#D31919" />
         {/* Subtle lower pyramidal refraction facet for 3D depth */}
         <polygon points="1.4,20.2 11.2,13.6 20.6,20.2" fill="#9E0B0B" fillOpacity="0.45" />
         {/* Crisp specular center ridge and outer bevel */}
         <path
            d="M11.2 1.4 L9.4 20.0 M1.6 20.1 L11.2 1.4 L20.4 20.1"
            stroke="#FFFFFF"
            strokeOpacity="0.42"
            strokeWidth="0.65"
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
