import React, { useId } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Slim, dimensional 3D upside-down V ('^') red crystal chevron prism replacing only the 'A' in LATEST.
 * Sized to match uppercase letter cap height (~0.725em) with thinner structural legs, 3D extruded bevels,
 * brushed enamel micro-grain texture, and signature white wave hairlines.
 */
function RedPrismA() {
   const uid = useId().replace(/:/g, '');
   const leftArmGrad = `ls-v-left-${uid}`;
   const rightArmGrad = `ls-v-right-${uid}`;
   const depthBevelGrad = `ls-v-depth-${uid}`;
   const innerDepthGrad = `ls-v-inner-${uid}`;
   const sheenGrad = `ls-v-sheen-${uid}`;
   const grainPattern = `ls-v-grain-${uid}`;
   const clipFace = `ls-v-clip-face-${uid}`;
   const clipLeft = `ls-v-clip-l-${uid}`;
   const clipRight = `ls-v-clip-r-${uid}`;

   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 50 52"
         className="inline-block h-[0.725em] w-auto -ml-[0.015em] -mr-[0.075em] shrink-0 align-baseline drop-shadow-[0_1.5px_2px_rgba(35,0,0,0.24)]"
         fill="none"
      >
         <defs>
            <linearGradient id={leftArmGrad} x1="10%" y1="4%" x2="88%" y2="96%">
               <stop offset="0%" stopColor="#FF544B" />
               <stop offset="32%" stopColor="#E11B1F" />
               <stop offset="76%" stopColor="#A60509" />
               <stop offset="100%" stopColor="#7A0205" />
            </linearGradient>

            <linearGradient id={rightArmGrad} x1="12%" y1="6%" x2="94%" y2="94%">
               <stop offset="0%" stopColor="#C41015" />
               <stop offset="52%" stopColor="#860307" />
               <stop offset="100%" stopColor="#4F0103" />
            </linearGradient>

            <linearGradient id={depthBevelGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#720306" />
               <stop offset="58%" stopColor="#3B0002" />
               <stop offset="100%" stopColor="#1B0001" />
            </linearGradient>

            <linearGradient id={innerDepthGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#5C0204" />
               <stop offset="100%" stopColor="#260001" />
            </linearGradient>

            <linearGradient id={sheenGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
               <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
               <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            <pattern id={grainPattern} width="3.5" height="3.5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
               <line x1="0" y1="0" x2="0" y2="3.5" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="0.6" />
               <line x1="1.8" y1="0" x2="1.8" y2="3.5" stroke="#180000" strokeOpacity="0.14" strokeWidth="0.55" />
            </pattern>

            <clipPath id={clipFace}>
               <polygon points="1.8,51.5 23.2,0.8 43.2,51.5 34.8,51.5 23.2,18.2 10.2,51.5" />
            </clipPath>
            <clipPath id={clipLeft}>
               <polygon points="1.8,51.5 23.2,0.8 23.2,18.2 10.2,51.5" />
            </clipPath>
            <clipPath id={clipRight}>
               <polygon points="23.2,0.8 43.2,51.5 34.8,51.5 23.2,18.2" />
            </clipPath>
         </defs>

         {/* Inner 3D hollow depth reveal inside left chevron leg */}
         <polygon points="10.2,51.5 23.2,18.2 25.4,22.2 13.6,51.5" fill={`url(#${innerDepthGrad})`} />

         {/* Slim extruded 3D right outer flank */}
         <polygon points="23.2,0.8 27.6,3.4 48.2,51.5 43.2,51.5" fill={`url(#${depthBevelGrad})`} />

         {/* Illuminated Front Left Chevron Leg */}
         <polygon points="1.8,51.5 23.2,0.8 23.2,18.2 10.2,51.5" fill={`url(#${leftArmGrad})`} />

         {/* Shaded Front Right Chevron Leg */}
         <polygon points="23.2,0.8 43.2,51.5 34.8,51.5 23.2,18.2" fill={`url(#${rightArmGrad})`} />

         {/* Satin Micro-Texture & Apex Specular Sheen */}
         <g clipPath={`url(#${clipFace})`}>
            <rect x="0" y="0" width="50" height="52" fill={`url(#${grainPattern})`} />
            <polygon points="1.8,51.5 23.2,0.8 23.2,18.2 7.5,35.5" fill={`url(#${sheenGrad})`} />
         </g>

         {/* Delicate White Flowing Wave Hairlines Inside Chevron Arms */}
         <g clipPath={`url(#${clipLeft})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M4 38 C 11 32, 16 33, 19 23 C 20 17, 15 15, 13 20" strokeOpacity="0.82" strokeWidth="1.05" />
            <path d="M2 48 C 8 42, 12 44, 15 39" strokeOpacity="0.65" strokeWidth="0.9" />
            <path d="M16 10 C 19 14, 21 16, 23.5 18" strokeOpacity="0.72" strokeWidth="0.85" />
         </g>

         <g clipPath={`url(#${clipRight})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M23 15 C 29 19, 34 17, 36 27 C 38 35, 31 39, 36 49" strokeOpacity="0.62" strokeWidth="1.0" />
            <path d="M25 8 C 29 12, 33 13, 34 20" strokeOpacity="0.5" strokeWidth="0.85" />
            <path d="M31 37 C 35 35, 39 39, 43 47" strokeOpacity="0.54" strokeWidth="0.85" />
         </g>

         {/* Razor-sharp 3D Bevel Ridge & Apex Catchlights */}
         <path
            d="M2.0 51.2 L23.2 1.1 L23.2 18.2"
            stroke="#FFE5E3"
            strokeOpacity="0.82"
            strokeWidth="1.0"
            strokeLinejoin="round"
         />
         <path
            d="M23.2 1.1 L43.0 51.2 M23.2 1.1 L27.5 3.5 L47.8 51.2 M10.3 51.2 L23.2 18.2 L34.9 51.2"
            stroke="#FFA39C"
            strokeOpacity="0.45"
            strokeWidth="0.8"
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
