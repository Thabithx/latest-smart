import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function RefundPolicy() {
   return (
      <PolicyLayout title="Refund Policy">
         <section className="border-l-4 border-[#D71920] pl-6 space-y-2">
            <h2 className="text-xl font-black text-white">All Sales Are Final</h2>
            <p className="text-white/70">
               At <span className="text-[#D71920] font-bold">L</span>atest Smart, we do not offer monetary refunds once an order transaction has been completed, except in verified cases of manufacturing defects where a replacement is unavailable.
            </p>
         </section>

         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
               <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">Review Before Checkout</h2>
               <p className="text-white/70">
                  Please double-check your selected size, color, and delivery details prior to checkout. Refer to our Size Guide on every product page for exact garment measurements.
               </p>
            </section>
            <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
               <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">Size Exchanges</h2>
               <p className="text-white/70">
                  Need a different fit? We offer convenient size exchanges within 7 days of delivery under our Exchange Policy.
               </p>
            </section>
         </div>
      </PolicyLayout>
   );
}
