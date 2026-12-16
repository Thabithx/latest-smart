import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, PolicyCard, Bullets, PolicyContact, STORE_CONTACT } from '../components/layout/PolicyLayout';

export function ExchangePolicy() {
   return (
      <PolicyLayout
         title="Exchange Policy"
         intro="Getting the right fit matters. If your piece doesn't fit or isn't quite right, we offer door-to-door exchanges within 7 days of delivery."
      >
         <PolicySection n={1} title="How to Request an Exchange">
            <p>Contact us within <span className="font-bold text-white">7 days of receiving your order</span> through:</p>
            <Bullets items={[
               <>Instagram DM: <a href={STORE_CONTACT.instagramLink} target="_blank" rel="noopener noreferrer" className="text-white underline">{STORE_CONTACT.instagram}</a></>,
               <>WhatsApp: <a href={STORE_CONTACT.whatsappLink} target="_blank" rel="noopener noreferrer" className="text-white underline">{STORE_CONTACT.whatsapp}</a></>
            ]} />
            <p>Please send your order number and the size or item you would like instead. Our team will review your request and arrange the exchange.</p>
         </PolicySection>

         <PolicySection n={2} title="Exchange Process">
            <ol className="space-y-2">
               {[
                  'The courier collects your item after your request is approved.',
                  'Once we receive it, we inspect the item.',
                  'If approved, your replacement is delivered to your doorstep.'
               ].map((step, i) => (
                  <li key={step} className="flex gap-3">
                     <span className="h-6 w-6 shrink-0 bg-[#D71920] text-white text-xs font-bold flex items-center justify-center">{i + 1}</span>
                     <span className="pt-0.5">{step}</span>
                  </li>
               ))}
            </ol>
         </PolicySection>

         <PolicyCard title="Exchange fee">
            <div className="space-y-1.5 text-sm">
               <div className="flex justify-between"><span>Item pickup</span><span className="text-white font-semibold">Rs. 450</span></div>
               <div className="flex justify-between"><span>Delivery of replacement</span><span className="text-white font-semibold">Rs. 450</span></div>
               <div className="flex justify-between pt-2 border-t border-white/15"><span className="font-bold text-white">Total exchange fee</span><span className="text-white font-black">Rs. 900</span></div>
            </div>
            <p className="text-xs text-white/55">There is no exchange fee if we sent the wrong item or the item is defective.</p>
         </PolicyCard>

         <PolicySection n={3} title="Exchange Conditions">
            <Bullets items={[
               'The item must be unused, unwashed and in its original packaging with all tags attached.',
               'No signs of wear, stains, perfume or damage.',
               'The original invoice or proof of purchase is required.',
               'Exchanges are subject to stock availability.',
               'Sale or promotional items cannot be exchanged unless they are defective.'
            ]} />
         </PolicySection>

         <PolicySection n={4} title="Non-Exchangeable Items">
            <Bullets items={['Innerwear', 'Accessories', 'Customised or personalised items']} />
         </PolicySection>

         <PolicySection n={5} title="Defective Items">
            <p>If you receive a defective item:</p>
            <Bullets items={[
               'You may request an exchange or a size replacement.',
               'If the new item costs more, you pay the difference.',
               'If it costs less, the balance will be refunded.',
               <>If you prefer not to replace it, you may request a full refund. See our <Link to="/refund-policy" className="text-white underline">Refund Policy</Link>.</>
            ]} />
         </PolicySection>

         <p className="text-white/60 text-xs border-l-2 border-[#D71920] pl-4">
            Latest Smart reserves the right to reject exchange requests that do not meet the above conditions. This does not affect your
            rights under Sri Lankan consumer law for faulty or incorrectly supplied goods.
         </p>

         <PolicyContact title="Request an exchange" />
      </PolicyLayout>
   );
}
