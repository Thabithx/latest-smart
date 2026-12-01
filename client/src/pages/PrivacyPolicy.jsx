import React from 'react';
import { PolicyLayout } from '../components/layout/PolicyLayout';

export function PrivacyPolicy() {
   return (
      <PolicyLayout title="Privacy Policy">
         <p className="text-xs text-white/50">Last Updated: December 30, 2025</p>
         <p>
            At <span className="text-[#D71920] font-bold">L</span>atest Smart, we are committed to protecting your privacy and ensuring the security of your personal information.
         </p>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
            <h2 className="text-base font-extrabold text-white">Information We Collect</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/70">
               <li>Name, email address, and phone number</li>
               <li>Billing and shipping addresses</li>
               <li>Payment information (processed securely through our payment provider)</li>
               <li>Order history, device type, and browsing preferences</li>
            </ul>
         </section>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-4">
            <h2 className="text-base font-extrabold text-white">How We Use Your Information</h2>
            <ul className="list-disc list-inside space-y-1.5 text-white/70">
               <li>Process and fulfill your orders</li>
               <li>Communicate with you about your orders and account</li>
               <li>Improve our website, sizing accuracy, and client support</li>
               <li>Prevent fraud and comply with legal obligations</li>
            </ul>
         </section>

         <section className="bg-[#161616] p-6 border border-white/15 space-y-3">
            <h2 className="text-base font-extrabold text-white">Contact Us</h2>
            <p className="text-white/70">
               Email: contact@luzzio.com · Phone: 076 480 0541 / 078 142 3168
            </p>
         </section>
      </PolicyLayout>
   );
}
