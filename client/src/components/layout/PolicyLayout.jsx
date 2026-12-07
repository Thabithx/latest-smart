import React from 'react';
import Meta from '../ui/Meta';

export function PolicyLayout({ title, eyebrow = 'Client Policies', children }) {
   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-10 sm:py-16 px-3 sm:px-8">
         <Meta title={title} />
         <div className="max-w-4xl mx-auto ls-glass-section rounded-none p-6 sm:p-10 space-y-10">
            <div className="border-b border-white/15 pb-6">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">{eyebrow}</p>
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{title}</h1>
            </div>
            <div className="space-y-8 text-sm text-white/75 leading-relaxed">
               {children}
            </div>
         </div>
      </div>
   );
}
