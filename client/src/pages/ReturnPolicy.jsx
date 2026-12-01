import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function ReturnPolicy() {
   return (
      <PolicyLayout title="Return Policy">
         <section className="border-l-4 border-[#D71920] pl-6">
            <p className="text-white/80">
               At <span className="text-[#D71920] font-bold">L</span>atest Smart, returns are accepted exclusively for items proven to be defective or damaged upon arrival.
            </p>
         </section>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
            <h2 className="text-base font-extrabold text-white border-b border-white/15 pb-3">Defect Reporting Steps</h2>
            <ul className="space-y-3 text-white/75">
               <li>• Contact our client concierge within <span className="font-bold text-white">48 hours</span> of delivery.</li>
               <li>• Include clear <span className="font-bold text-white">photographic evidence</span> of the defect and your order ID.</li>
               <li>• Every piece undergoes quality inspection prior to dispatch.</li>
            </ul>
         </section>
      </PolicyLayout>
   );
}
