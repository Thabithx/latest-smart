/**
 * The four postcard pictures, drawn as old travel posters in a 600 by 400 frame. Movement lives in postcard.css;
 * without it (reduced motion, link previews) everything rests where it is drawn here.
 */
const each = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));

function Como() {
   return (
      <>
         <defs>
            <linearGradient id="pc-como-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E6B98A" /><stop offset=".6" stopColor="#F3DDB4" /></linearGradient>
            <linearGradient id="pc-como-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6FA3A3" /><stop offset="1" stopColor="#1F5160" /></linearGradient>
         </defs>
         <rect width="600" height="400" fill="url(#pc-como-sky)" />
         <g transform="translate(408 150)">
            <g className="pc-spin" fill="#FBF0D2" opacity=".42">
               {each(16, (i) => <path key={i} d="M0 0 L640 -55 L640 55Z" transform={`rotate(${i * 22.5})`} />)}
            </g>
            <circle r="38" fill="#D9643F" />
         </g>
         <path d="M0 214 L70 138 L118 172 L196 92 L262 160 L318 128 L402 196 L470 142 L540 184 L600 150 V250 H0Z" fill="#A9B7B1" />
         <path d="M196 92 L222 119 L204 124 L190 114 L174 122Z M70 138 L88 151 L72 156 L56 153Z" fill="#F7EBD0" />
         <path d="M0 236 L0 186 Q60 158 128 192 T262 204 T392 214 T600 178 V244 H0Z" fill="#6C8B8C" />
         <path d="M330 244 Q420 196 500 206 T600 186 V246Z" fill="#456B66" />
         <rect y="238" width="600" height="162" fill="url(#pc-como-water)" />
         {/* village */}
         <g>
            {[[452, 214, 20, 26, '#E9C48D'], [472, 206, 18, 34, '#D98E6A'], [490, 216, 24, 24, '#F2DDB4'], [530, 210, 20, 30, '#E3A877'], [550, 218, 26, 22, '#F2DDB4']].map(([x, y, w, h, fill]) => (
               <g key={x}>
                  <rect x={x} y={y} width={w} height={h} fill={fill} />
                  <path d={`M${x - 2} ${y} L${x + w / 2} ${y - 7} L${x + w + 2} ${y}Z`} fill="#A4452E" />
                  {[0.25, 0.65].map((f) => <rect key={f} x={x + w * f - 1} y={y + 6} width="3.4" height="6" fill="#3D5B5C" />)}
               </g>
            ))}
            <rect x="516" y="176" width="13" height="64" fill="#F2DDB4" /><path d="M514 176 L522.500 158 L531 176Z" fill="#A4452E" /><rect x="520" y="182" width="5" height="9" fill="#3D5B5C" />
         </g>
         <g stroke="#FBF0D2" strokeWidth="2.200" strokeLinecap="round">
            {[[392, 250, 34], [380, 262, 56], [398, 274, 26], [370, 288, 66], [396, 303, 36], [376, 320, 58], [120, 262, 24], [210, 280, 30], [60, 300, 28], [520, 296, 32], [280, 330, 26]].map(([x, y, w], i) => (
               <path key={i} className="pc-glint" style={{ '--d': `${(i * 0.37) % 2.4}s` }} d={`M${x} ${y}h${w}`} />
            ))}
         </g>
         {/* the launch */}
         <g className="pc-boat"><g transform="translate(236 268)"><g className="pc-bob">
            <path d="M-92 36 Q-40 26 6 34 L4 40 Q-46 34 -92 42Z" fill="#FBF0D2" opacity=".7" />
            <path d="M0 16 L96 14 Q126 14 142 8 Q130 38 104 40 H14 Q2 36 0 16Z" fill="#7A2E1C" />
            <path d="M0 16 L96 14 Q126 14 142 8 L139 14 Q124 20 96 20 L1 22Z" fill="#C98A4E" />
            <path d="M8 32 H122" stroke="#F7EBD0" strokeWidth="2" />
            <path d="M80 14 L70 -2 H64 L72 14Z" fill="#DCEBE4" opacity=".85" />
            <path d="M28 14 Q28 6 36 6 H54 Q60 6 60 14Z" fill="#F2DDB4" />
            <path d="M4 16 V-14" stroke="#F7EBD0" strokeWidth="1.600" /><path className="pc-flag" d="M4 -14 Q-6 -18 -16 -13 V-3 Q-6 -8 4 -4Z" fill="#74141B" />
         </g></g></g>
         {/* terrace */}
         <g fill="#EAD5AC">
            <rect y="346" width="600" height="11" /><rect y="386" width="600" height="14" />
            {each(26, (i) => <path key={i} d={`M${i * 24 + 5} 357 h12 q-3 5 0 10 q6 8 0 14 l-1 5 h-10 l-1 -5 q-6 -6 0 -14 q3 -5 0 -10Z`} />)}
         </g>
         <rect y="357" width="600" height="3" fill="#8D6B4A" opacity=".35" />
         <g fill="#1F3D35">
            <path className="pc-sway" d="M46 348 Q22 250 48 112 Q76 250 52 348Z" />
            <path className="pc-sway" style={{ '--d': '-2s' }} d="M88 348 Q70 270 90 172 Q112 270 94 348Z" />
         </g>
      </>
   );
}

function Hills() {
   return (
      <>
         <defs>
            <linearGradient id="pc-hills-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#E9C58E" /><stop offset=".7" stopColor="#F6E9C6" /></linearGradient>
         </defs>
         <rect width="600" height="400" fill="url(#pc-hills-sky)" />
         <circle cx="516" cy="92" r="34" fill="#D9643F" />
         <path d="M0 190 L90 112 L150 150 L236 84 L330 164 L420 120 L520 170 L600 128 V300 H0Z" fill="#B3BF9D" />
         <path d="M0 226 Q90 150 190 196 T380 190 T600 178 V400 H0Z" fill="#7F9D7C" />
         <g className="pc-mist" fill="#FBF3DC" opacity=".75"><ellipse cx="150" cy="196" rx="130" ry="10" /><ellipse cx="420" cy="184" rx="160" ry="9" /><ellipse cx="250" cy="208" rx="90" ry="7" /></g>
         {/* train, behind the parapet */}
         <g className="pc-train"><g transform="translate(150 206)">
            <g className="pc-puffs" fill="#FFF8E6">{each(5, (i) => <circle key={i} cx="22" cy="-18" r="7" style={{ '--d': `${i * -0.56}s` }} />)}</g>
            <path d="M2 24 V8 H12 V-10 H17 L16 -16 H29 L28 -10 H32 V4 H40 V-2 Q44 -6 48 -2 V4 H62 V-12 H92 V24Z" fill="#74141B" />
            <path d="M2 8 H62" stroke="#E2B35F" strokeWidth="2" /><rect x="68" y="-6" width="16" height="12" fill="#F6E3AE" />
            {[14, 32, 50, 78].map((x) => <circle key={x} className="pc-wheel" cx={x} cy="24" r="6.500" fill="#2A1A17" stroke="#E2B35F" strokeWidth="1.500" strokeDasharray="6 4" />)}
            {[98, 184, 270].map((x) => (
               <g key={x} transform={`translate(${x} 0)`}>
                  <path d="M0 24 V-6 Q0 -12 6 -12 H74 Q80 -12 80 -6 V24Z" fill="#2F5F82" /><path d="M0 14 H80" stroke="#F6E3AE" strokeWidth="2.500" />
                  {each(5, (i) => <rect key={i} x={7 + i * 14} y="-4" width="9" height="11" rx="1" fill="#F6E3AE" />)}
                  <path d="M14 26 H28 M52 26 H66" stroke="#2A1A17" strokeWidth="7" strokeLinecap="round" />
               </g>
            ))}
         </g></g>
         {/* the bridge */}
         <path fillRule="evenodd" fill="#C9A878" d={`M0 232 H600 V360 H0Z ${each(9, (i) => `M${i * 70 - 8} 370 V276 a26 26 0 0 1 52 0 V370Z`).join(' ')}`} />
         <path d="M0 230 H600 V240 H0Z" fill="#E3C797" /><path d="M0 240 H600" stroke="#8D6B4A" strokeWidth="2" opacity=".5" />
         <g fill="none" stroke="#8D6B4A" strokeWidth="2.500" opacity=".55">{each(9, (i) => <path key={i} d={`M${i * 70 - 8} 300 V276 a26 26 0 0 1 52 0 V300`} />)}</g>
         {/* tea */}
         <path d="M0 312 Q120 270 260 322 T600 296 V400 H0Z" fill="#4F7B57" />
         <g fill="none" stroke="#7FA672" strokeWidth="5" strokeDasharray="13 5" strokeLinecap="round">
            <path d="M0 326 Q120 284 260 336 T600 310" /><path d="M0 344 Q120 302 260 354 T600 328" /><path d="M0 362 Q120 320 260 372 T600 346" /><path d="M0 380 Q120 338 260 390 T600 364" />
         </g>
         <g className="pc-sway" fill="#23483A">
            <path d="M556 400 Q562 300 548 214 L554 213 Q572 300 568 400Z" />
            {[[-150, 1], [-118, 0.9], [-68, 0.85], [-30, 1], [14, 0.9], [172, 0.85]].map(([r, s]) => <path key={r} transform={`translate(551 214) rotate(${r}) scale(${s})`} d="M0 0 Q36 -20 78 10 Q40 -2 0 6Z" />)}
         </g>
      </>
   );
}

function Galle() {
   const wave = `M-120 0 ${each(14, () => 'q15 -9 30 0 t30 0').join(' ')} V120 H-120Z`;
   return (
      <>
         <defs>
            <linearGradient id="pc-galle-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1C2C4C" /><stop offset=".5" stopColor="#4F6485" /><stop offset=".72" stopColor="#D98E6A" /></linearGradient>
            <radialGradient id="pc-galle-beam" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="430"><stop offset="0" stopColor="#FFEDB8" /><stop offset="1" stopColor="#FFEDB8" stopOpacity="0" /></radialGradient>
         </defs>
         <rect width="600" height="400" fill="url(#pc-galle-sky)" />
         <g fill="#FFF3D2">
            {each(34, (i) => <circle key={i} className="pc-star" style={{ '--d': `${(i * 0.61) % 3.4}s` }} cx={(i * 173) % 600} cy={(i * 67) % 190 + 8} r={i % 5 === 0 ? 1.9 : 1.1} />)}
         </g>
         <path transform="translate(420 -52)" d="M118 92 a30 30 0 1 0 26 44 a24 24 0 1 1 -26 -44Z" fill="#F6E3AE" />
         <rect y="284" width="600" height="116" fill="#2B4C66" />
         <g className="pc-sail"><g transform="translate(196 270)"><g className="pc-bob">
            <path d="M0 14 H52 Q46 26 38 26 H12 Q4 24 0 14Z" fill="#2A1A17" /><path d="M24 12 V-40 Q50 -14 48 12Z" fill="#F2DDB4" /><path d="M21 12 V-32 Q4 -8 4 12Z" fill="#D98E6A" /><circle cx="42" cy="11" r="3" fill="#FFE59A" />
         </g></g></g>
         <g transform="translate(0 302)"><path className="pc-wave" d={wave} fill="#3E6680" /></g>
         <g transform="translate(0 322)"><path className="pc-wave" style={{ '--t': '7s' }} d={wave} fill="#2C5069" /></g>
         {/* light, tower and rampart */}
         <g transform="translate(446 112)"><path className="pc-beam" d="M0 -5 L-440 -74 V66 L0 5Z M0 -5 L440 -74 V66 L0 5Z" fill="url(#pc-galle-beam)" opacity=".7" /></g>
         <path d="M432 292 L437 136 H455 L460 292Z" fill="#F7EBD0" /><path d="M446 136 H455 L460 292 H446Z" fill="#C9B08C" opacity=".6" />
         <path d="M430 136 H462 V130 H430Z M438 104 H454 L446 92Z" fill="#74141B" /><rect x="439" y="104" width="14" height="26" fill="#FFE59A" /><path d="M439 104 V130 M446 104 V130 M453 104 V130" stroke="#2A1A17" strokeWidth="1.500" />
         {[170, 206, 242].map((y) => <rect key={y} x="443" y={y} width="6" height="10" rx="3" fill="#2B3A52" />)}
         <path d="M330 400 L346 290 H600 V400Z" fill="#6B4F3C" /><path d="M340 290 H600 V280 H340Z" fill="#9A7656" />
         <g stroke="#4B3528" strokeWidth="1.500" opacity=".6">{each(6, (i) => <path key={i} d={`M${344 - i * 2} ${306 + i * 17} H600`} />)}{each(18, (i) => <path key={i} d={`M${356 + (i % 9) * 30 + (i > 8 ? 14 : 0)} ${i > 8 ? 306 : 290} v17`} />)}</g>
         <g transform="translate(0 348)"><path className="pc-wave" style={{ '--t': '5s' }} d={wave} fill="#1D3B52" /></g>
         {[[40, 400, 176, 0], [104, 400, 226, -2]].map(([x, y, top, d]) => (
            <g key={x} className="pc-sway" style={{ '--d': `${d}s` }} fill="#121C30">
               <path d={`M${x} ${y} Q${x + 4} ${(y + top) / 2} ${x + 22} ${top} L${x + 27} ${top + 2} Q${x + 14} ${(y + top) / 2} ${x + 12} ${y}Z`} />
               {[-165, -130, -80, -40, -5, 25, 160].map((r) => <path key={r} transform={`translate(${x + 24} ${top}) rotate(${r})`} d="M0 -2 Q38 -22 80 12 Q40 -2 0 6Z" />)}
            </g>
         ))}
      </>
   );
}

function Riviera() {
   const coast = 'M0 250 L30 214 L78 196 L120 214 L170 208 L214 236 L300 250Z M360 250 L420 226 L470 232 L540 210 L600 250Z';
   const palm = (x) => (
      <g key={x} transform={`translate(${x} 0)`} fill="#1F4A40">
         <path d="M0 318 Q8 240 2 158 L9 158 Q18 240 14 318Z" fill="#6B4F3C" />
         {[-168, -135, -90, -45, -12, 22, 158].map((r) => <path key={r} transform={`translate(5 158) rotate(${r})`} d="M0 -2 Q36 -22 74 12 Q36 0 0 6Z" />)}
      </g>
   );
   return (
      <>
         <defs>
            <linearGradient id="pc-riv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7DB7B5" /><stop offset=".62" stopColor="#F3E2BC" /></linearGradient>
         </defs>
         <rect width="600" height="400" fill="url(#pc-riv-sky)" />
         <circle cx="470" cy="92" r="36" fill="#F2B84B" />
         <g className="pc-mist" fill="#FFF8E6" opacity=".85"><path transform="translate(190 56)" d="M70 96 q8 -18 28 -14 q12 -16 32 -4 q22 -4 24 18Z" /><path d="M330 66 q8 -14 24 -10 q12 -12 26 -2 q16 -2 18 12Z" /></g>
         <rect y="248" width="600" height="80" fill="#2E8794" />
         <g className="pc-scroll" style={{ '--t': '48s' }} fill="#C98F62"><path d={coast} /><path d={coast} transform="translate(600 0)" />
            {[0, 600].map((o) => <g key={o} transform={`translate(${o} 0)`}>{[[60, 206], [84, 200], [104, 212], [134, 214], [506, 224], [530, 218]].map(([x, y]) => <g key={x}><rect x={x} y={y} width="13" height="16" fill="#F7EBD0" /><path d={`M${x - 1} ${y} l7.500 -6 l7.500 6Z`} fill="#A4452E" /></g>)}</g>)}
         </g>
         <g stroke="#F7EBD0" strokeWidth="2" strokeLinecap="round">{[[300, 262, 40], [80, 268, 30], [440, 276, 46], [190, 284, 34], [540, 290, 28]].map(([x, y, w], i) => <path key={i} className="pc-glint" style={{ '--d': `${i * 0.5}s` }} d={`M${x} ${y}h${w}`} />)}</g>
         {[[250, 1], [330, 0.7]].map(([x, s]) => <g key={x} transform={`translate(${x} 266) scale(${s})`}><g className="pc-bob" style={{ '--d': `${-s}s` }}><path d="M0 0 H34 L28 8 H6Z" fill="#74141B" /><path d="M16 -3 V-38 L34 -3Z M13 -3 V-30 L1 -3Z" fill="#FFF8E6" /></g></g>)}
         <rect y="318" width="600" height="82" fill="#8A7A6C" /><rect y="314" width="600" height="8" fill="#EAD5AC" />
         <g className="pc-scroll" style={{ '--t': '7s' }}>
            {[0, 600].map((o) => <g key={o} transform={`translate(${o} 0)`}>
               {each(10, (i) => <rect key={i} x={i * 60 + 8} y="298" width="12" height="20" rx="3" fill="#F7EBD0" />)}<rect y="302" width="600" height="4" fill="#F7EBD0" />
               {[40, 340].map(palm)}
            </g>)}
         </g>
         <g className="pc-scroll" style={{ '--t': '3.2s' }} fill="#F3E2BC">{each(10, (i) => <rect key={i} x={i * 120} y="374" width="62" height="5" />)}</g>
         {/* the car */}
         <g transform="translate(176 284) scale(1.220)">
            <ellipse cx="98" cy="70" rx="104" ry="5" fill="#2A1A17" opacity=".35" />
            <g className="pc-ride">
               <rect x="12" y="6" width="38" height="18" rx="2" fill="#B5763F" /><path d="M22 6 V24 M40 6 V24" stroke="#5B3417" strokeWidth="2.500" /><path d="M27 6 q4 -6 8 0" fill="none" stroke="#5B3417" strokeWidth="2" />
               <path className="pc-flag" d="M46 12 Q30 4 14 10 Q26 10 30 16 Q38 12 46 16Z" fill="#F2B84B" />
               <path d="M62 24 V12 Q62 8 68 8 H76 L80 24Z M88 24 V14 Q88 10 94 10 H100 L104 24Z" fill="#EAD5AC" />
               <path d="M122 24 L110 2" stroke="#F7EBD0" strokeWidth="2.500" strokeLinecap="round" /><path d="M121 23 L110.500 4 L104 23Z" fill="#DCEFEA" opacity=".55" />
               <path d="M108 22 l-8 -7" stroke="#2A1A17" strokeWidth="2.500" strokeLinecap="round" />
               <path d="M0 42 Q0 26 24 23 H122 Q176 23 192 34 Q200 40 198 52 L194 57 H178 a20 20 0 0 0 -40 0 H60 a20 20 0 0 0 -40 0 H6 Q0 54 0 42Z" fill="#8E1C22" />
               <path d="M6 32 Q14 26 26 25 H122 Q166 25 184 33 Q150 29 118 31 H26 Q14 31 6 32Z" fill="#D2695C" opacity=".7" />
               <path d="M4 45 H58 M62 46 H136 M180 45 H197" stroke="#F7EBD0" strokeWidth="2" /><path d="M84 28 V54 M112 28 V54" stroke="#5E0E14" strokeWidth="1.200" /><path d="M90 36 h8" stroke="#F7EBD0" strokeWidth="2" />
               <circle cx="191" cy="40" r="5" fill="#FFE9AE" stroke="#F7EBD0" strokeWidth="1.500" /><path d="M188 55 H202 M-4 52 H8" stroke="#E9E2D2" strokeWidth="4" strokeLinecap="round" />
            </g>
            {[40, 158].map((x) => <g key={x}><circle cx={x} cy="56" r="15" fill="#2A1A17" /><circle cx={x} cy="56" r="11" fill="#F7EBD0" /><g className="pc-wheel"><circle cx={x} cy="56" r="7" fill="#B9AFA0" /><path d={`M${x - 6} 56 h12 M${x} 50 v12`} stroke="#5B5148" strokeWidth="1.600" /></g></g>)}
         </g>
      </>
   );
}

const PICTURES = { como: Como, hills: Hills, galle: Galle, riviera: Riviera };

export function Scene({ id, children }) {
   const Picture = PICTURES[id];
   return <svg className="pc-scene" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><Picture />{children}</svg>;
}
