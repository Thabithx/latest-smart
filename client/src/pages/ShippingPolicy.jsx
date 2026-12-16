import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, PolicyCard, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

export function ShippingPolicy() {
   return (
      <PolicyLayout
         title="Shipping Policy"
         intro="At Latest Smart, we aim to get your order to you as quickly as possible, anywhere in Sri Lanka."
      >
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <PolicyCard title="Ships from">
               <p className="text-base font-bold text-white">Anuradhapura</p>
               <p className="text-xs text-white/55">Packed and dispatched from our own showroom.</p>
            </PolicyCard>
            <PolicyCard title="Express Fast Shipping">
               <p className="text-base font-bold text-white">1-2 business days</p>
               <p className="text-xs text-white/55">After dispatch, for most areas. All orders arrive within 1-5 business days.</p>
            </PolicyCard>
            <PolicyCard title="Free delivery">
               <p className="text-base font-bold text-white">Over LKR 10,000</p>
               <p className="text-xs text-white/55">The delivery fee is shown at checkout before you pay.</p>
            </PolicyCard>
         </div>

         <PolicySection n={1} title="Order Processing">
            <Bullets items={[
               'Orders placed before 2:00 PM are usually processed and dispatched the same business day.',
               'Orders placed after 2:00 PM, or on Sundays and public holidays, are processed the next business day.',
               'We only dispatch orders once payment has been confirmed.'
            ]} />
         </PolicySection>

         <PolicySection n={2} title="Delivery Times">
            <p>
               We deliver island-wide with our courier partner, Fadar Express. Most areas receive their parcel within 1-2 business days
               after dispatch, and all orders are normally delivered within 1-5 business days. Remote areas can take a little longer.
            </p>
            <p>
               Delivery times are estimates, not guarantees. Delays can happen because of weather, public holidays, courier volumes,
               or an incomplete address or phone number.
            </p>
         </PolicySection>

         <PolicySection n={3} title="Delivery Charges">
            <p>
               Express Fast Shipping is charged at the rate shown in your bag and at checkout, and is free on orders over LKR 10,000.
               You will always see the delivery fee before you pay.
            </p>
         </PolicySection>

         <PolicySection n={4} title="Tracking Your Order">
            <p>
               As soon as your parcel is handed to the courier, we email you a tracking number and a link to follow it. Logged-in
               customers can also check the order status under <Link to="/profile" className="text-white underline">My Account</Link>.
            </p>
         </PolicySection>

         <PolicySection n={5} title="Your Delivery Details">
            <Bullets items={[
               'Please give your full address, nearest town and a phone number the courier can reach.',
               'The courier will call before delivery. If they cannot reach you after several attempts, the parcel may be returned to us, and re-delivery may be charged.',
               'If you notice a mistake in your address, message us on WhatsApp straight away. We will do our best to update it before dispatch.'
            ]} />
         </PolicySection>

         <PolicySection n={6} title="Damaged or Missing Parcels">
            <p>
               If your parcel arrives damaged or something is missing, contact us within 48 hours of delivery with photos of the parcel
               and the items. See our <Link to="/return-policy" className="text-white underline">Return Policy</Link> for how we help.
            </p>
         </PolicySection>

         <PolicyContact title="Questions about your delivery?" />
      </PolicyLayout>
   );
}
