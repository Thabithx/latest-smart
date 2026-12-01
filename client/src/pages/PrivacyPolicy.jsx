import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function PrivacyPolicy() {
   return (
      <PolicyLayout title="Privacy Policy">
         <p className="text-xs text-white/50">Last Updated: December 30, 2025</p>
         <p>
            Latest Smart is committed to protecting your privacy and ensuring the security of your personal information.
         </p>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
            <h2 className="text-base font-extrabold text-white">Information We Collect</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/70">
               <li>Name, email address, and phone number</li>
               <li>Billing and shipping addresses</li>
               <li>Payment details (processed securely through our payment gateways)</li>
               <li>Order history and preferences</li>
            </ul>
         </section>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
            <h2 className="text-base font-extrabold text-white">How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/70">
               <li>Process and fulfill your orders</li>
               <li>Communicate order updates and support replies</li>
               <li>Improve store experience and prevent fraud</li>
            </ul>
         </section>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-2">
            <h2 className="text-base font-extrabold text-white">Contact</h2>
            <p className="text-white/70">Phone: 076 480 0541 · WhatsApp: 078 142 3168 · Email: contact@luzzio.com</p>
         </section>
      </PolicyLayout>
   );
}
