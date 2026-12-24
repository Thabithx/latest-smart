import React from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

// Copperplate wordmark, as engraved on a visiting card.
const BRAND_FONT = "'Pinyon Script', 'Snell Roundhand', cursive";

export function BrandMark({ className = '', bare = false }) {
   const themeCtx = useTheme();
   const isWhiteMode = themeCtx?.isWhiteMode ?? true;

   const letterColorClass =
      !bare && isWhiteMode
         ? 'lx-brand'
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
               fontSize: '1.5em',
                              lineHeight: 1,
               paddingRight: '0.1em'
            }}
         >
            Latest&nbsp;Smart
         </span>
      </span>
   );
}
