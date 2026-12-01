import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function TermsAndConditions() {
   return (
      <PolicyLayout title="Terms & Conditions">
         <p className="text-xs text-white/50">Last Updated: December 30, 2025</p>
         <p>
            Welcome to <span className="text-[#D71920] font-bold">L</span>atest Smart. By accessing and using our website, you agree to be bound by these Terms and Conditions.
         </p>

         <div className="space-y-4">
            {[
               {
                  h: '1. Product Information & Pricing',
                  p: 'We strive to display accurate product descriptions, photography, and pricing in LKR. We reserve the right to correct errors or update product availability at any time prior to dispatch.'
               },
               {
                  h: '2. Orders & Payment',
                  p: 'Orders constitute an offer to purchase and are confirmed upon dispatch. Online payments are encrypted via PayHere and Koko Pay; Cash on Delivery is verified prior to courier dispatch.'
               },
               {
                  h: '3. Intellectual Property',
                  p: 'All brand assets, 3D visuals, product photography, and copy on this website belong to Latest Smart and may not be reproduced without written permission.'
               },
               {
                  h: '4. Returns & Exchanges',
                  p: 'All exchanges and defect reports are governed by our Exchange Policy and Return Policy.'
               }
            ].map((item) => (
               <section key={item.h} className="bg-[#161616] p-6 border border-white/15 space-y-2">
                  <h2 className="text-base font-extrabold text-white">{item.h}</h2>
                  <p className="text-white/70">{item.p}</p>
               </section>
            ))}
         </div>
      </PolicyLayout>
   );
}
