import React, { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';

// The countdown restarts every 10 hours. Cycles are counted from a fixed point in time,
// so every visitor sees the same time left, and a page reload doesn't change it.
const CYCLE_MS = 10 * 60 * 60 * 1000;

const timeLeft = () => CYCLE_MS - (Date.now() % CYCLE_MS);

const pad = (n) => String(n).padStart(2, '0');

export function SaleCountdown() {
   const [left, setLeft] = useState(timeLeft);

   useEffect(() => {
      const id = setInterval(() => setLeft(timeLeft()), 1000);
      return () => clearInterval(id);
   }, []);

   const totalSeconds = Math.floor(left / 1000);
   const h = Math.floor(totalSeconds / 3600);
   const m = Math.floor((totalSeconds % 3600) / 60);
   const s = totalSeconds % 60;

   return (
      <div
         className="ls-keep-dark ls-keep-white w-full py-1.5 px-3 text-center text-white"
         style={{ backgroundColor: '#D71920', color: '#FFFFFF' }}
         role="timer"
         aria-live="off"
         aria-label={`Sale ends in ${h} hours ${m} minutes`}
      >
         <p className="inline-flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.16em]">
            <Timer size={13} className="shrink-0" />
            <span>Sale ends in</span>
            <span className="tabular-nums tracking-[0.08em] text-[11px] sm:text-xs">
               {pad(h)}:{pad(m)}:{pad(s)}
            </span>
         </p>
      </div>
   );
}
