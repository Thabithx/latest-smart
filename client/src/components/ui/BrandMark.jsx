import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

// Sign-painter script wordmark, matching the storefront sign. Yellowtail is the web-safe
// stand-in for SignPainter HouseScript so the logo looks the same on every device.
const BRAND_FONT = "'Yellowtail', 'SignPainter-HouseScript', 'SignPainter', cursive";

export function BrandMark({ className = '', bare = false }) {
   const themeCtx = useTheme();
   const isWhiteMode = themeCtx?.isWhiteMode ?? true;

   const letterColorClass =
      !bare && isWhiteMode
         ? 'text-[#B91C1C]'
         : 'ls-keep-white text-white';

   return (
      <span
         className={cn(
            'inline-flex items-baseline normal-case select-none leading-none transition-colors duration-200',
            letterColorClass,
            className
         )}
      >
         <span
            style={{
               fontFamily: BRAND_FONT,
               fontWeight: 400,
               fontSize: '1.35em',
               letterSpacing: '0.01em',
               lineHeight: 1,
               paddingRight: '0.08em'
            }}
         >
            Latest&nbsp;Smart
         </span>
      </span>
   );
}
