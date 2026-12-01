import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function ExchangePolicy() {
   return (
      <PolicyLayout title="Exchange Policy">
         <p className="text-base text-white/85">
            Latest Smart offers a straightforward exchange process within 7 days of delivery.
         </p>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
               <h2 className="text-base font-extrabold text-white">1. Request Exchange</h2>
               <p className="text-white/70">Message us on WhatsApp (<span className="text-white font-semibold">078 142 3168</span>) or visit our Anuradhapura showroom with your order number.</p>
            </section>
            <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
               <h2 className="text-base font-extrabold text-white">2. Collection &amp; Replacement</h2>
               <p className="text-white/70">Our courier collects the unworn item with original tags attached. After inspection, your replacement is dispatched (Rs. 400 courier fee applies).</p>
            </section>
         </div>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
            <h2 className="text-base font-extrabold text-white">Conditions</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/70">
               <li>Exchanges must be requested within 7 days of delivery.</li>
               <li>Items must be unused, unwashed, and in original packaging with all tags attached.</li>
               <li>Subject to stock availability of the requested size.</li>
               <li>Accessories and customized items are non-exchangeable for hygiene reasons.</li>
            </ul>
         </section>
      </PolicyLayout>
   );
}
