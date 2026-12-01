import React from 'react';
import { motion as Motion } from 'framer-motion';

export function MotionReveal({
   children,
   className = '',
   delay = 0,
   y = 14
}) {
   return (
      <Motion.div
         initial={{ opacity: 0, y }}
         whileInView={{ opacity: 1, y: 0 }}
         viewport={{ once: true, amount: 0.12 }}
         transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
         className={className}
      >
         {children}
      </Motion.div>
   );
}
