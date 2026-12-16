import React from 'react';
import { getSizeChartDiagramType } from '../../utils/sizeChartHelper';

/**
 * Editorial measurement diagram rendered strictly for T-Shirts and Shirts,
 * illustrating flat Chest width and shoulder-to-hem Length in crimson indicator arrows.
 */
function PantsDiagram() {
   const arrow = { stroke: '#E5232A', strokeWidth: 3, markerStart: 'url(#ls-arrow-red-end-p)', markerEnd: 'url(#ls-arrow-red-end-p)' };
   const label = { fill: '#FFFFFF', fontSize: 12, fontWeight: 800, letterSpacing: '0.14em', textAnchor: 'middle' };
   return (
      <svg
         viewBox="0 0 260 324"
         className="w-full max-w-[205px] h-auto"
         role="img"
         aria-label="Pants measurement diagram showing Waist across the waistband, Length from waist to hem, and leg Opening at the hem"
         fill="none"
      >
         <defs>
            <marker id="ls-arrow-red-end-p" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
               <path d="M 1 1 L 9 5 L 1 9 z" fill="#E5232A" />
            </marker>
         </defs>

         {/* Trouser silhouette */}
         <path
            d="M70 40 L190 40 L190 56 L204 290 L144 290 L130 126 L116 290 L56 290 L70 56 Z"
            fill="#121212"
            stroke="#FFFFFF"
            strokeOpacity="0.92"
            strokeWidth="2"
            strokeLinejoin="round"
         />
         {/* Waistband, belt loops, fly and pockets */}
         <line x1="70" y1="56" x2="190" y2="56" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
         {[86, 112, 148, 174].map((x) => (
            <line key={x} x1={x} y1="40" x2={x} y2="58" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
         ))}
         <path d="M130 56 L130 104 Q130 114 138 116" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
         <path d="M76 58 Q92 66 96 92" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.1" />
         <path d="M184 58 Q168 66 164 92" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.1" />
         <path d="M58 280 L116 280 M144 280 L202 280" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 2" />

         {/* WAIST */}
         <line x1="72" y1="28" x2="188" y2="28" {...arrow} />
         <text x="130" y="20" {...label}>WAIST</text>

         {/* LENGTH (waist to hem, outside leg) */}
         <line x1="226" y1="42" x2="226" y2="288" {...arrow} />
         <text x="244" y="166" {...label} transform="rotate(-90 244 166)">LENGTH</text>

         {/* OPENING (hem width) */}
         <line x1="146" y1="304" x2="202" y2="304" {...arrow} />
         <text x="174" y="321" {...label} fontSize="11">OPENING</text>
      </svg>
   );
}

export function SizeChartDiagram({ product }) {
   const type = getSizeChartDiagramType(product);
   if (!type) return null;

   if (type === 'pants') {
      return (
         <div className="ls-keep-dark ls-keep-white bg-[#0B0B0B] text-white border border-white/15 p-4 flex flex-col items-center justify-center shrink-0">
            <PantsDiagram />
            <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60 text-center">
               Flat Garment Measurement Guide
            </p>
         </div>
      );
   }

   return (
      <div className="ls-keep-dark ls-keep-white bg-[#0B0B0B] text-white border border-white/15 p-4 flex flex-col items-center justify-center shrink-0">
         {type === 'shirt' ? (
            <svg
               viewBox="0 0 260 280"
               className="w-full max-w-[205px] h-auto"
               role="img"
               aria-label="Shirt measurement diagram showing Chest width across torso and Length from high shoulder to hem"
               fill="none"
            >
               <defs>
                  <marker id="ls-arrow-red-end-s" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                     <path d="M 1 1 L 9 5 L 1 9 z" fill="#E5232A" />
                  </marker>
               </defs>

               {/* Collared Button Shirt Silhouette */}
               <path
                  d="M98 22 L130 34 L162 22 L198 38 L244 136 L220 148 L194 94 L194 252 C170 262 90 262 66 252 L66 94 L40 148 L16 136 L62 38 Z"
                  fill="#121212"
                  stroke="#FFFFFF"
                  strokeOpacity="0.92"
                  strokeWidth="2"
                  strokeLinejoin="round"
               />
               {/* Collar */}
               <path d="M98 22 L114 48 L130 34 L146 48 L162 22" stroke="#FFFFFF" strokeOpacity="0.88" strokeWidth="1.6" strokeLinejoin="round" />
               <path d="M98 22 Q130 14 162 22" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1.4" />
               {/* Center Placket & Buttons */}
               <line x1="130" y1="34" x2="130" y2="258" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1.2" />
               {[64, 96, 128, 160, 192, 224].map((cy) => (
                  <circle key={cy} cx="130" cy={cy} r="2" fill="#FFFFFF" fillOpacity="0.65" />
               ))}
               {/* Cuffs & Hem Stitch */}
               <line x1="19" y1="130" x2="43" y2="142" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.1" />
               <line x1="241" y1="130" x2="217" y2="142" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1.1" />
               <path d="M66 246 C90 256 170 256 194 246" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2" />

               {/* CHEST Horizontal Red Arrow */}
               <line
                  x1="71"
                  y1="112"
                  x2="189"
                  y2="112"
                  stroke="#E5232A"
                  strokeWidth="3"
                  markerStart="url(#ls-arrow-red-end-s)"
                  markerEnd="url(#ls-arrow-red-end-s)"
               />
               <text
                  x="130"
                  y="102"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.14em"
               >
                  CHEST
               </text>

               {/* LENGTH Vertical Red Arrow */}
               <line
                  x1="168"
                  y1="30"
                  x2="168"
                  y2="253"
                  stroke="#E5232A"
                  strokeWidth="3"
                  markerStart="url(#ls-arrow-red-end-s)"
                  markerEnd="url(#ls-arrow-red-end-s)"
               />
               <text
                  x="156"
                  y="182"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.14em"
                  transform="rotate(-90 156 182)"
               >
                  LENGTH
               </text>
            </svg>
         ) : (
            <svg
               viewBox="0 0 260 280"
               className="w-full max-w-[205px] h-auto"
               role="img"
               aria-label="T-Shirt measurement diagram showing Chest width and shoulder-to-hem Length"
               fill="none"
            >
               <defs>
                  <marker id="ls-arrow-red-end-t" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                     <path d="M 1 1 L 9 5 L 1 9 z" fill="#E5232A" />
                  </marker>
               </defs>

               {/* Crewneck T-Shirt Silhouette */}
               <path
                  d="M95 24 Q130 42 165 24 L208 42 L248 118 L214 134 L194 98 L194 256 L66 256 L66 98 L46 134 L12 118 L52 42 Z"
                  fill="#121212"
                  stroke="#FFFFFF"
                  strokeOpacity="0.92"
                  strokeWidth="2"
                  strokeLinejoin="round"
               />
               {/* Neck Ribbing & Shoulder Seam Curves */}
               <path d="M91 27 Q130 48 169 27" stroke="#FFFFFF" strokeOpacity="0.72" strokeWidth="1.6" />
               <path d="M100 22 Q130 33 160 22" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.2" />
               <path d="M96 31 Q66 64 66 98" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.1" />
               <path d="M164 31 Q194 64 194 98" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.1" />
               {/* Double Sleeve & Hem Stitching */}
               <line x1="15" y1="113" x2="49" y2="129" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
               <line x1="245" y1="113" x2="211" y2="129" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
               <line x1="66" y1="249" x2="194" y2="249" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2" />

               {/* CHEST Horizontal Red Arrow */}
               <line
                  x1="71"
                  y1="114"
                  x2="189"
                  y2="114"
                  stroke="#E5232A"
                  strokeWidth="3"
                  markerStart="url(#ls-arrow-red-end-t)"
                  markerEnd="url(#ls-arrow-red-end-t)"
               />
               <text
                  x="130"
                  y="104"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.14em"
               >
                  CHEST
               </text>

               {/* LENGTH Vertical Red Arrow */}
               <line
                  x1="168"
                  y1="30"
                  x2="168"
                  y2="251"
                  stroke="#E5232A"
                  strokeWidth="3"
                  markerStart="url(#ls-arrow-red-end-t)"
                  markerEnd="url(#ls-arrow-red-end-t)"
               />
               <text
                  x="156"
                  y="184"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize="12"
                  fontWeight="800"
                  letterSpacing="0.14em"
                  transform="rotate(-90 156 184)"
               >
                  LENGTH
               </text>
            </svg>
         )}

         <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/60 text-center">
            Flat Garment Measurement Guide
         </p>
      </div>
   );
}

export default SizeChartDiagram;
