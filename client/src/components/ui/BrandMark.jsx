import React, { useId } from 'react';
import { useTheme } from '../../context/ThemeContext';
import { cn } from '../../utils/cn';

/**
 * Dimensional, textured 3D red crystal prism glyph replacing only the 'A' in LATEST.
 * Combines isometric extruded 3D facets, chamfered specular ridges, subtle brushed enamel grain,
 * and perspective-wrapped flowing ribbon curves matching the brand's signature wave motif.
 */
function RedPrismA() {
   const uid = useId().replace(/:/g, '');
   const leftFaceGrad = `ls-prism-lf-${uid}`;
   const rightFaceGrad = `ls-prism-rf-${uid}`;
   const bevelGrad = `ls-prism-bv-${uid}`;
   const coreGlow = `ls-prism-core-${uid}`;
   const sheenGrad = `ls-prism-sheen-${uid}`;
   const grainPattern = `ls-prism-grain-${uid}`;
   const clipFull = `ls-prism-full-${uid}`;
   const clipLeft = `ls-prism-clip-l-${uid}`;
   const clipRight = `ls-prism-clip-r-${uid}`;
   const clipSide = `ls-prism-clip-s-${uid}`;

   return (
      <svg
         aria-hidden="true"
         viewBox="0 0 64 60"
         className="inline-block h-[0.98em] w-auto -mx-[0.025em] shrink-0 align-baseline translate-y-[0.04em] drop-shadow-[0_2px_4px_rgba(40,0,0,0.34)]"
         fill="none"
      >
         <defs>
            {/* Lit front-left crimson facet */}
            <linearGradient id={leftFaceGrad} x1="8%" y1="6%" x2="92%" y2="95%">
               <stop offset="0%" stopColor="#FF524A" />
               <stop offset="28%" stopColor="#E11B1F" />
               <stop offset="72%" stopColor="#A50509" />
               <stop offset="100%" stopColor="#720205" />
            </linearGradient>

            {/* Shaded front-right ruby facet */}
            <linearGradient id={rightFaceGrad} x1="12%" y1="4%" x2="96%" y2="96%">
               <stop offset="0%" stopColor="#B80D12" />
               <stop offset="48%" stopColor="#820307" />
               <stop offset="100%" stopColor="#460002" />
            </linearGradient>

            {/* Extruded 3D right thickness bevel */}
            <linearGradient id={bevelGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#700306" />
               <stop offset="55%" stopColor="#3B0002" />
               <stop offset="100%" stopColor="#1E0001" />
            </linearGradient>

            {/* Internal crystal core caustic glow */}
            <radialGradient id={coreGlow} cx="42%" cy="46%" r="55%">
               <stop offset="0%" stopColor="#FF8E85" stopOpacity="0.48" />
               <stop offset="55%" stopColor="#D71920" stopOpacity="0.14" />
               <stop offset="100%" stopColor="#4E0002" stopOpacity="0" />
            </radialGradient>

            {/* Diagonal glass lacquer specular reflection */}
            <linearGradient id={sheenGrad} x1="0%" y1="0%" x2="100%" y2="100%">
               <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.46" />
               <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.08" />
               <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </linearGradient>

            {/* Tactile brushed metallic/enamel micro-texture */}
            <pattern id={grainPattern} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
               <line x1="0" y1="0" x2="0" y2="4" stroke="#FFFFFF" strokeOpacity="0.09" strokeWidth="0.7" />
               <line x1="2" y1="0" x2="2" y2="4" stroke="#180000" strokeOpacity="0.14" strokeWidth="0.6" />
            </pattern>

            <clipPath id={clipFull}>
               <polygon points="3.5,53.5 28.5,3.5 49.5,53.5" />
            </clipPath>
            <clipPath id={clipLeft}>
               <polygon points="3.5,53.5 28.5,3.5 26.2,53.5" />
            </clipPath>
            <clipPath id={clipRight}>
               <polygon points="28.5,3.5 49.5,53.5 26.2,53.5" />
            </clipPath>
            <clipPath id={clipSide}>
               <polygon points="28.5,3.5 34.8,6.8 59.0,53.5 49.5,53.5" />
            </clipPath>
         </defs>

         {/* Subtle grounded 3D contact shadow */}
         <ellipse cx="32" cy="55.2" rx="26" ry="2.8" fill="#1C0000" fillOpacity="0.28" />

         {/* Extruded 3D Right Flank Depth */}
         <polygon points="28.5,3.5 34.8,6.8 59.0,53.5 49.5,53.5" fill={`url(#${bevelGrad})`} />

         {/* Left Illuminated Prism Face */}
         <polygon points="3.5,53.5 28.5,3.5 26.2,53.5" fill={`url(#${leftFaceGrad})`} />

         {/* Right Ruby Facet */}
         <polygon points="28.5,3.5 49.5,53.5 26.2,53.5" fill={`url(#${rightFaceGrad})`} />

         {/* Lower Chamfered Pyramid Base Refraction */}
         <polygon points="3.5,53.5 26.2,37.8 49.5,53.5" fill="#2A0001" fillOpacity="0.42" />
         <polygon points="26.2,37.8 28.5,3.5 14.5,53.5" fill={`url(#${coreGlow})`} />

         {/* Brushed Satin Enamel Micro-Texture */}
         <g clipPath={`url(#${clipFull})`}>
            <rect x="0" y="0" width="64" height="60" fill={`url(#${grainPattern})`} />
            {/* Upper-left glass enamel sheen */}
            <polygon points="3.5,53.5 28.5,3.5 27.6,27.0 9.5,41.5" fill={`url(#${sheenGrad})`} />
         </g>

         {/* Signature Ribbon-Loop Wave Artwork Wrapped Around 3D Facets */}
         <g clipPath={`url(#${clipLeft})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M9 12 C 4 24, 24 27, 20 40 C 17 49, 26 52, 30 56" strokeOpacity="0.82" strokeWidth="1.25" />
            <path d="M1 31 C 14 27, 25 32, 20 40 C 15 47, 5 45, 2 52" strokeOpacity="0.68" strokeWidth="1.05" />
            <path d="M18 4 C 14 14, 24 19, 28 24" strokeOpacity="0.72" strokeWidth="1.0" />
            <path d="M8 55 C 12 46, 22 46, 27 51" strokeOpacity="0.54" strokeWidth="0.95" />
         </g>

         <g clipPath={`url(#${clipRight})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            {/* Perspective-bent continuation cresting over center edge onto shaded right face */}
            <path d="M25 22 C 33 25, 42 19, 44 29 C 46 39, 32 42, 34 55" strokeOpacity="0.62" strokeWidth="1.15" />
            <path d="M26 39 C 33 34, 41 37, 44 29 C 47 22, 38 14, 33 11" strokeOpacity="0.52" strokeWidth="0.95" />
            <path d="M27 52 C 34 45, 44 47, 50 42" strokeOpacity="0.48" strokeWidth="0.95" />
         </g>

         <g clipPath={`url(#${clipSide})`} stroke="#FFFFFF" strokeLinecap="round" fill="none">
            <path d="M47 28 C 52 33, 55 38, 56 44" strokeOpacity="0.34" strokeWidth="0.9" />
            <path d="M49 41 C 54 45, 56 49, 57 54" strokeOpacity="0.28" strokeWidth="0.85" />
         </g>

         {/* Razor-sharp 3D Bevel Edge & Apex Catchlights */}
         <path
            d="M3.8 53.1 L28.5 3.9 L26.2 53.1"
            stroke="#FFE5E3"
            strokeOpacity="0.78"
            strokeWidth="1.15"
            strokeLinejoin="round"
         />
         <path
            d="M28.5 3.9 L49.3 53.1 M28.5 3.9 L34.6 7.0 L58.6 53.1"
            stroke="#FF9D96"
            strokeOpacity="0.44"
            strokeWidth="0.9"
            strokeLinejoin="round"
         />
         <line x1="3.8" y1="53.1" x2="58.6" y2="53.1" stroke="#300001" strokeOpacity="0.65" strokeWidth="1.1" />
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
