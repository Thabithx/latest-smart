import React, { useId } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Slim, dimensional 3D red crystal 'L' prism mark with white flowing wave hairlines.
 * Sized to match uppercase letter cap height (~0.725em) with 3D extruded bevels,
 * brushed enamel micro-grain texture, while the rest of LATEST SMART uses crisp normal lettering.
 */
function RedPrismL() {
   const uid = useId().replace(/:/g, '');
   const vertArmGrad = `ls-l-vert-${uid}`;
   const baseArmGrad = `ls-l-base-${uid}`;
   const depthBevelGrad = `ls-l-depth-${uid}`;
   const innerDepthGrad = `ls-l-inner-${uid}`;
   const sheenGrad = `ls-l-sheen-${uid}`;
   const grainPattern = `ls-l-grain-${uid}`;
   const clipFace = `ls-l-clip-face-${uid}`;
   const clipStem = `ls-l-clip-stem-${uid}`;
   const clipBase = `ls-l-clip-base-${uid}`;

   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 42 53"
         className="inline-block h-[0.735em] w-auto -mr-[0.04em] shrink-0 align-baseline drop-shadow-[0_1.5px_2px_rgba(35,0,0,0.24)]"
         fill="none"
      >
         <defs>
            <linearGradient id={vertArmGrad} x1="10%" y1="4%" x2="88%" y2="96%">
               <stop offset="0%" stopColor="#FF544B" />
               <stop offset="32%" stopColor="#E11B1F" />
               <stop offset="76%" stopColor="#A60509" />
               <stop offset="100%" stopColor="#7A0205" />
            </linearGradient>

            <linearGradient id={baseArmGrad} x1="8%" y1="12%" x2="94%" y2="92%">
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
               <polygon points="1.8,1.0 12.2,1.0 12.2,40.4 35.4,40.4 35.4,49.6 1.8,49.6" />
            </clipPath>
            <clipPath id={clipStem}>
               <polygon points="1.8,1.0 12.2,1.0 12.2,40.4 1.8,49.6" />
            </clipPath>
            <clipPath id={clipBase}>
               <polygon points="1.8,49.6 12.2,40.4 35.4,40.4 35.4,49.6" />
            </clipPath>
         </defs>

         {/* Inner 3D vertical flank inside L elbow */}
         <polygon points="12.2,1.0 15.8,3.4 15.8,40.4 12.2,40.4" fill={`url(#${innerDepthGrad})`} />

         {/* Slim extruded 3D right end bevel & bottom base bevel */}
         <polygon points="35.4,40.4 39.0,42.8 39.0,52.0 35.4,49.6" fill={`url(#${depthBevelGrad})`} />
         <polygon points="1.8,49.6 5.4,52.0 39.0,52.0 35.4,49.6" fill={`url(#${depthBevelGrad})`} />

         {/* Illuminated Front Vertical L Stem */}
         <polygon points="1.8,1.0 12.2,1.0 12.2,40.4 1.8,49.6" fill={`url(#${vertArmGrad})`} />

         {/* Shaded Front Horizontal L Base */}
         <polygon points="1.8,49.6 12.2,40.4 35.4,40.4 35.4,49.6" fill={`url(#${baseArmGrad})`} />

         {/* Satin Micro-Texture & Upper Specular Sheen */}
         <g clipPath={`url(#${clipFace})`}>
            <rect x="0" y="0" width="42" height="53" fill={`url(#${grainPattern})`} />
            <polygon points="1.8,1.0 12.2,1.0 12.2,19.5 1.8,31.0" fill={`url(#${sheenGrad})`} />
         </g>

         {/* Delicate White Flowing Wave Hairlines Inside L Arms */}
         <g clipPath={`url(#${clipStem})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M2 16 C 7 19, 11 14, 9.5 25 C 8 33, 4 36, 10 43" strokeOpacity="0.82" strokeWidth="1.05" />
            <path d="M3 5 C 6.5 9, 9.5 8, 11.5 12" strokeOpacity="0.7" strokeWidth="0.9" />
            <path d="M2 37 C 6 33, 8.5 41, 4 47" strokeOpacity="0.65" strokeWidth="0.9" />
         </g>

         <g clipPath={`url(#${clipBase})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M8 48 C 14 42, 20 48, 27 43 C 30.5 41, 33 43, 35 45" strokeOpacity="0.68" strokeWidth="1.0" />
            <path d="M14 42 C 19 44, 24 41, 29 44" strokeOpacity="0.52" strokeWidth="0.85" />
         </g>

         {/* Razor-sharp 3D Bevel Ridge & Catchlights */}
         <path
            d="M2.0 49.4 L2.0 1.2 L12.0 1.2"
            stroke="#FFE5E3"
            strokeOpacity="0.82"
            strokeWidth="1.0"
            strokeLinejoin="round"
         />
         <path
            d="M2.2 49.4 L12.2 40.4 L35.2 40.4 M12.2 1.2 L12.2 40.4 M35.2 40.4 L35.2 49.4 L2.0 49.4 M5.4 51.8 L38.8 51.8 L38.8 42.8"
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
         <RedPrismL />
         <span className="sr-only">L</span>
         <span>ATEST&nbsp;SMART</span>
      </span>
   );
}
