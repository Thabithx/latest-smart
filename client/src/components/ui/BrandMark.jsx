import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Dimensional 3D red crystal prism glyph replacing only the 'A' in LATEST.
 * Features left illuminated plane, right ruby facet, extruded 3D side bevel, and crisp ridge gleam.
 */
function RedPrismA() {
   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 26 24"
         className="inline-block h-[0.78em] w-auto -mx-[0.02em] shrink-0 align-baseline"
         fill="none"
      >
         {/* Soft 3D depth extrusion on right edge */}
         <polygon points="12.5,1.2 15.2,2.8 24.2,21.5 20.6,21.5" fill="#6D0808" />
         {/* Lower pyramidal depth shadow plane */}
         <polygon points="1.8,21.5 12.2,14.8 20.6,21.5" fill="#8C0D0D" />
         {/* Bright sunlit left prism face */}
         <polygon points="1.8,21.5 12.5,1.2 10.6,21.5" fill="#FF4B42" />
         {/* Deep crimson center-right prism face */}
         <polygon points="12.5,1.2 20.6,21.5 10.6,21.5" fill="#D31919" />
         {/* Specular center ridge & bevel highlights */}
         <path
            d="M12.5 1.4 L10.6 21.3 M12.5 1.4 L15.1 2.9 M2.0 21.4 L12.5 1.4 L20.4 21.4"
            stroke="#FFFFFF"
            strokeOpacity="0.48"
            strokeWidth="0.7"
            strokeLinejoin="round"
         />
      </svg>
   );
}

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
         <span>L</span>
         <RedPrismA />
         <span className="sr-only">A</span>
         <span>TEST&nbsp;SMART</span>
      </span>
   );
}
