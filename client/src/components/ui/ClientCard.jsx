import React, { useRef } from 'react';
import { BrandMark } from './BrandMark';

/** A private client card, engraved with the client's own name. It tilts toward the mouse. */
export function ClientCard({ name = '', number = '', className = '' }) {
   const ref = useRef(null);

   const tilt = (e) => {
      if (e.pointerType !== 'mouse' || !ref.current) return;
      const box = ref.current.getBoundingClientRect();
      const x = (e.clientX - box.left) / box.width - 0.5;
      const y = (e.clientY - box.top) / box.height - 0.5;
      ref.current.style.setProperty('--tilt-x', `${(-y * 9).toFixed(2)}deg`);
      ref.current.style.setProperty('--tilt-y', `${(x * 11).toFixed(2)}deg`);
      ref.current.style.setProperty('--sheen', `${(x * 100 + 50).toFixed(0)}%`);
   };
   const settle = () => ['--tilt-x', '--tilt-y', '--sheen'].forEach((key) => ref.current?.style.removeProperty(key));

   return (
      <div ref={ref} onPointerMove={tilt} onPointerLeave={settle} className={`lx-client ${className}`}>
         <div className="lx-client-face">
            <div className="lx-client-row">
               <BrandMark bare className="lx-client-logo" />
               <span className="lx-client-vip">VIP</span>
            </div>
            <div className="lx-client-row">
               <span className="lx-client-name">{name.trim() || 'Your name'}</span>
               {number && <span className="lx-client-number">No. {number}</span>}
            </div>
         </div>
      </div>
   );
}
