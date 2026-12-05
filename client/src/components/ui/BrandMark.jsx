import React, { useId } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Dimensional 3D upside-down V ('^') red crystal chevron prism replacing only the 'A' in LATEST.
 * Sized to match uppercase letter cap height (~0.725em) with extruded 3D flanks, inner bevel reveal,
 * satin brushed grain texture, and signature flowing white wave hairlines.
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
         viewBox="0 0 60 52"
         className="inline-block h-[0.725em] w-auto -mx-[0.015em] shrink-0 align-baseline drop-shadow-[0_1.5px_2.5px_rgba(35,0,0,0.28)]"
         fill="none"
      >
         <defs>
            {/* Lit front-left leg gradient */}
            <linearGradient id={leftArmGrad} x1="8%" y1="4%" x2="88%" y2="96%">
               <stop offset="0%" stopColor="#FF544B" />
               <stop offset="30%" stopColor="#E11B1F" />
               <stop offset="75%" stopColor="#A60509" />
               <stop offset="100%" stopColor="#7A0205" />
            </linearGradient>

            {/* Rich shaded front-right leg gradient */}
            <linearGradient id={rightArmGrad} x1="10%" y1="6%" x2="94%" y2="94%">
               <stop offset="0%" stopColor="#C41015" />
               <stop offset="50%" stopColor="#860307" />
               <stop offset="100%" stopColor="#4F0103" />
            </linearGradient>

            {/* Extruded 3D outer right flank */}
            <linearGradient id={depthBevelGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#720306" />
               <stop offset="55%" stopColor="#3B0002" />
               <stop offset="100%" stopColor="#1B0001" />
            </linearGradient>

            {/* Inner hollow 3D reveal on underside of left leg */}
            <linearGradient id={innerDepthGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#5C0204" />
               <stop offset="100%" stopColor="#260001" />
            </linearGradient>

            {/* Upper-apex specular glass gleam */}
            <linearGradient id={sheenGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
               <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
               <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Satin brushed enamel micro-texture */}
            <pattern id={grainPattern} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
               <line x1="0" y1="0" x2="0" y2="4" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="0.65" />
               <line x1="2" y1="0" x2="2" y2="4" stroke="#180000" strokeOpacity="0.14" strokeWidth="0.6" />
            </pattern>

            <clipPath id={clipFace}>
               <polygon points="1.5,51.5 27.5,0.8 50.5,51.5 37.8,51.5 27.5,25.5 14.5,51.5" />
            </clipPath>
            <clipPath id={clipLeft}>
               <polygon points="1.5,51.5 27.5,0.8 27.5,25.5 14.5,51.5" />
            </clipPath>
            <clipPath id={clipRight}>
               <polygon points="27.5,0.8 50.5,51.5 37.8,51.5 27.5,25.5" />
            </clipPath>
         </defs>

         {/* Inner 3D hollow bevel reveal inside left arm cut */}
         <polygon points="14.5,51.5 27.5,25.5 30.8,29.8 19.8,51.5" fill={`url(#${innerDepthGrad})`} />

         {/* Extruded 3D outer right flank depth */}
         <polygon points="27.5,0.8 33.4,4.2 58.2,51.5 50.5,51.5" fill={`url(#${depthBevelGrad})`} />

         {/* Illuminated Front Left Chevron Leg */}
         <polygon points="1.5,51.5 27.5,0.8 27.5,25.5 14.5,51.5" fill={`url(#${leftArmGrad})`} />

         {/* Shaded Front Right Chevron Leg */}
         <polygon points="27.5,0.8 50.5,51.5 37.8,51.5 27.5,25.5" fill={`url(#${rightArmGrad})`} />

         {/* Brushed Satin Texture & Apex Glass Sheen */}
         <g clipPath={`url(#${clipFace})`}>
            <rect x="0" y="0" width="60" height="52" fill={`url(#${grainPattern})`} />
            <polygon points="1.5,51.5 27.5,0.8 27.5,25.5 8.5,38.0" fill={`url(#${sheenGrad})`} />
         </g>

         {/* Signature Ribbon-Loop Wave Artwork Wrapped Around Both Chevron Arms */}
         <g clipPath={`url(#${clipLeft})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M5 36 C 14 29, 22 33, 25 22 C 26 16, 17 14, 15 20" strokeOpacity="0.82" strokeWidth="1.2" />
            <path d="M1 47 C 11 40, 17 44, 21 37" strokeOpacity="0.65" strokeWidth="1.0" />
            <path d="M19 10 C 23 15, 25 18, 28 21" strokeOpacity="0.72" strokeWidth="0.95" />
         </g>

         <g clipPath={`url(#${clipRight})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M27 21 C 34 25, 42 20, 44 30 C 46 39, 36 42, 41 51" strokeOpacity="0.62" strokeWidth="1.15" />
            <path d="M29 11 C 34 15, 40 16, 41 24" strokeOpacity="0.5" strokeWidth="0.95" />
            <path d="M34 38 C 40 35, 46 39, 50 47" strokeOpacity="0.54" strokeWidth="0.95" />
         </g>

         {/* Crisp 3D Apex & Facet Ridge Specular Catchlights */}
         <path
            d="M1.8 51.2 L27.5 1.1 L27.5 25.4"
            stroke="#FFE5E3"
            strokeOpacity="0.82"
            strokeWidth="1.1"
            strokeLinejoin="round"
         />
         <path
            d="M27.5 1.1 L50.3 51.2 M27.5 1.1 L33.2 4.3 L57.8 51.2 M14.7 51.2 L27.5 25.5 L37.9 51.2"
            stroke="#FFA39C"
            strokeOpacity="0.45"
            strokeWidth="0.85"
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
