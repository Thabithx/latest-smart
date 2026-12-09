import React from 'react';
import { motion as Motion, useReducedMotion } from 'framer-motion';

export function MotionReveal({
   children,
   className = '',
   delay = 0,
   y = 22
}) {
   const reducedMotion = useReducedMotion();
   return (
      <Motion.div
         initial={reducedMotion ? false : { opacity: 0, y, filter: 'blur(6px)' }}
         whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
         viewport={{ once: true, amount: 0.12 }}
         transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
         className={className}
      >
         {children}
      </Motion.div>
   );
}
