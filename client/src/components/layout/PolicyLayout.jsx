import React from 'react';
import Meta from '../ui/Meta';

export function PolicyLayout({ title, eyebrow = 'Store Policies', children }) {
   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-12 px-4 sm:px-6">
         <Meta title={`${title} | Latest Smart`} />
         <div className="max-w-4xl mx-auto space-y-8">
            <div className="border-b border-white/15 pb-5">
               <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E53935] mb-1">{eyebrow}</p>
               <h1 className="text-3xl font-extrabold tracking-tight">{title}</h1>
            </div>
            <div className="space-y-6 text-sm text-white/75 leading-relaxed">
               {children}
            </div>
         </div>
      </div>
   );
}
