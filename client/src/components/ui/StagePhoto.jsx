import React, { useRef } from 'react';
import { handleImageError } from '../../utils/imageOptimizer';

/** A large product photo on its lit backdrop. Moving a mouse over it brings the fabric closer. */
export function StagePhoto({ src, alt, fallback, eager = false, className = '' }) {
   const ref = useRef(null);

   const follow = (e) => {
      if (e.pointerType !== 'mouse' || !ref.current) return;
      const box = ref.current.getBoundingClientRect();
      ref.current.style.setProperty('--zoom-x', `${((e.clientX - box.left) / box.width) * 100}%`);
      ref.current.style.setProperty('--zoom-y', `${((e.clientY - box.top) / box.height) * 100}%`);
   };

   return (
      <div ref={ref} onPointerMove={follow} className={`lx-lit lx-photo ${className}`}>
         <img
            src={src}
            alt={alt}
            loading={eager ? 'eager' : 'lazy'}
            fetchPriority={eager ? 'high' : 'low'}
            decoding="async"
            onError={(e) => handleImageError(e, fallback)}
         />
      </div>
   );
}
