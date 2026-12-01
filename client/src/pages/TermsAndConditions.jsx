import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function TermsAndConditions() {
   return (
      <PolicyLayout title="Terms & Conditions">
         <p className="text-xs text-white/50">Last Updated: December 30, 2025</p>
         <p>
            Welcome to Latest Smart. By accessing and using our website, you agree to these Terms and Conditions.
         </p>

         <div className="space-y-4">
            {[
               {
                  h: '1. Product Information & Pricing',
                  p: 'We strive to display accurate product descriptions, images, and pricing in LKR. We reserve the right to correct errors or update availability prior to dispatch.'
               },
               {
                  h: '2. Orders & Payment',
                  p: 'Orders are confirmed upon dispatch. Online payments are encrypted via PayHere and Koko Pay; Cash on Delivery orders are verified prior to dispatch.'
               },
               {
                  h: '3. Intellectual Property',
                  p: 'All website content, branding, product photography, and copy belong to Latest Smart and may not be reproduced without written permission.'
               },
               {
                  h: '4. Returns & Exchanges',
                  p: 'Exchanges and defect reports are governed by our Exchange Policy and Return Policy.'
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
