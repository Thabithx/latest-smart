import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

export function RefundPolicy() {
   return (
      <PolicyLayout
         title="Refund Policy"
         intro="Not happy with your order? Send it back within 7 days of delivery and get a refund. No reason needed."
      >
         <PolicySection n={1} title="7-Day Refunds, No Reason Needed">
            <Bullets items={[
               'If you are not happy with an item for any reason, you can return it for a refund within 7 days of delivery.',
               'You do not need to tell us why.',
               'The item must be unworn and unwashed, with its tags and packaging, so we can check it and sell it again.',
               <>Prefer a different size or colour instead? See our <Link to="/exchange-policy" className="text-white underline">Exchange Policy</Link>.</>
            ]} />
         </PolicySection>

         <PolicySection n={2} title="How to Ask for a Refund">
            <Bullets items={[
               'Contact us by WhatsApp, phone or email within 7 days of delivery with your order number.',
               'We arrange a courier to collect the item from your address.',
               'For damaged, defective or wrong items, please also send clear photos within 48 hours of delivery so we can sort it out quickly.'
            ]} />
            <p>
               We also refund you in full if we cancel your paid order, for example because an item went out of stock.
            </p>
         </PolicySection>

         <PolicySection n={3} title="How Refunds Are Paid">
            <Bullets items={[
               'Refunds are made to the card or account you paid with, through our payment provider, PayHere.',
               'We start the refund within 7 business days of approving it. Approval happens after we receive and inspect the returned item, where a return is needed.',
               'Your bank may take a further 5-10 business days to show the money in your account.',
               'If we are at fault (wrong, damaged or defective item), you pay nothing: the original delivery fee is refunded too, and the return pickup is free.',
               'For any other refund, we refund the item price. The original delivery fee is not refunded, and a Rs. 900 return courier fee is taken from the refund.'
            ]} />
         </PolicySection>

         <PolicySection n={4} title="Items That Cannot Be Refunded">
            <Bullets items={[
               'Items that have been worn, washed, altered or damaged after delivery.',
               'Innerwear, and customised or personalised items, unless they are defective (for hygiene reasons).',
               'Items returned more than 7 days after delivery.'
            ]} />
         </PolicySection>

         <p className="text-white/60 text-xs border-l-2 border-[#D71920] pl-4">
            Nothing in this policy limits your rights under Sri Lankan consumer law for goods that are faulty or not as described.
         </p>

         <PolicyContact title="Ask about a refund" />
      </PolicyLayout>
   );
}
