import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function ShippingPolicy() {
   return (
      <PolicyLayout title="Shipping Policy">
         <p className="text-base text-white/85">
            At <span className="text-[#D71920] font-bold">L</span>atest Smart, we deliver your orders as quickly and transparently as possible across Sri Lanka.
         </p>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-[#161616] p-6 border border-white/15 space-y-5">
               <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">Shipping Origin</h2>
                  <p className="text-base font-bold text-white mt-1">Anuradhapura, Sri Lanka</p>
                  <p className="text-xs text-white/55 mt-1">Dispatched directly from our showroom & fulfillment hub.</p>
               </div>
               <div className="pt-4 border-t border-white/15">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-white/50">Estimated Delivery</h2>
                  <p className="text-base font-bold text-white mt-1">1–3 Business Days</p>
                  <p className="text-xs text-white/55 mt-1">Free delivery on orders above LKR 10,000.</p>
               </div>
            </section>

            <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
               <h2 className="text-sm font-extrabold uppercase tracking-wider text-white border-b border-white/15 pb-3">Order Processing</h2>
               <p>Orders placed <span className="font-bold text-white">before 2:00 PM</span> are processed the same business day.</p>
               <p>Orders placed <span className="font-bold text-white">after 2:00 PM</span> or on public holidays are processed the next business day.</p>
            </section>
         </div>

         <section className="bg-[#161616] p-6 border border-white/15 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
               <h2 className="text-base font-bold text-white">Islandwide Coverage</h2>
               <p className="text-xs text-white/60 mt-1">Once dispatched, you'll receive tracking details via email and SMS.</p>
            </div>
            <span className="px-4 py-2 bg-[#D71920] text-white text-xs font-bold uppercase tracking-wider shrink-0">
               Islandwide Delivery
            </span>
         </section>
      </PolicyLayout>
   );
}
