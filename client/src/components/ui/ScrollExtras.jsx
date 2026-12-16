import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import {
   motion as Motion,
   AnimatePresence,
   useScroll,
   useSpring,
   useReducedMotion
} from 'framer-motion';

/**
 * Storefront-wide scroll touches: a thin progress bar along the top edge and a
 * back-to-top button that eases in once the shopper has scrolled a screen down.
 */
export function ScrollExtras() {
   const reducedMotion = useReducedMotion();
   const { scrollYProgress } = useScroll();
   const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 34, mass: 0.4 });
   const [showTop, setShowTop] = useState(false);

   useEffect(() => {
      const onScroll = () => setShowTop(window.scrollY > window.innerHeight * 0.9);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
   }, []);

   return (
      <>
         <Motion.div
            aria-hidden="true"
            style={{ scaleX: reducedMotion ? scrollYProgress : progress }}
            className="fixed top-0 left-0 right-0 h-[2px] origin-left bg-[#E53935] z-[120] pointer-events-none"
         />

         <AnimatePresence>
            {showTop && (
               <Motion.button
                  type="button"
                  aria-label="Back to top"
                  onClick={() => window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' })}
                  initial={{ opacity: 0, y: 16, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 16, scale: 0.85 }}
                  whileHover={reducedMotion ? undefined : { y: -3 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                  data-on-photo="true"
                  style={{ backgroundColor: '#FFFFFF', color: '#D71920', borderColor: 'rgba(0,0,0,0.08)' }}
                  className="ls-keep-dark ls-keep-white fixed right-4 bottom-24 md:bottom-6 z-[90] w-9 h-9 inline-flex items-center justify-center rounded-full border shadow-[0_4px_14px_rgba(0,0,0,0.12)]"
               >
                  <ArrowUp size={15} strokeWidth={2.5} />
               </Motion.button>
            )}
         </AnimatePresence>
      </>
   );
}

/**
 * Wraps a call-to-action so it leans gently toward the cursor and springs back on leave.
 */
export function Magnetic({ children, strength = 0.28, className = '' }) {
   const reducedMotion = useReducedMotion();
   const x = useSpring(0, { stiffness: 260, damping: 18, mass: 0.5 });
   const y = useSpring(0, { stiffness: 260, damping: 18, mass: 0.5 });

   if (reducedMotion) return <div className={className}>{children}</div>;

   return (
      <Motion.div
         style={{ x, y }}
         onPointerMove={(e) => {
            if (e.pointerType !== 'mouse') return;
            const r = e.currentTarget.getBoundingClientRect();
            x.set((e.clientX - (r.left + r.width / 2)) * strength);
            y.set((e.clientY - (r.top + r.height / 2)) * strength);
         }}
         onPointerLeave={() => {
            x.set(0);
            y.set(0);
         }}
         whileTap={{ scale: 0.96 }}
         className={className}
      >
         {children}
      </Motion.div>
   );
}
