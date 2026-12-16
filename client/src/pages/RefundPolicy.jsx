import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

export function RefundPolicy() {
   return (
      <PolicyLayout
         title="Refund Policy"
         intro="We want you to love what you buy from Latest Smart. If something isn't right, we offer exchanges, and refunds in the cases below."
      >
         <PolicySection n={1} title="Change of Mind">
            <p>
               We do not offer refunds for change of mind. If the size, colour or style isn't right, you can exchange eligible items within
               7 days of delivery under our <Link to="/exchange-policy" className="text-white underline">Exchange Policy</Link>.
               Please check your size, colour and delivery details carefully before you pay. Every product page has a size guide.
            </p>
         </PolicySection>

         <PolicySection n={2} title="When You Can Get a Refund">
            <Bullets items={[
               'You received a defective or damaged item and prefer a refund instead of a replacement.',
               'You received the wrong item and we cannot send the correct one.',
               'We cancel your paid order, for example because an item went out of stock.',
               'You exchanged a defective item for one that costs less. We refund the difference.'
            ]} />
            <p>
               Damaged, defective or incorrect items must be reported within 48 hours of delivery, with clear photos.
               See our <Link to="/return-policy" className="text-white underline">Return Policy</Link>.
            </p>
         </PolicySection>

         <PolicySection n={3} title="How Refunds Are Paid">
            <Bullets items={[
               'Refunds are made to the card or account you paid with, through our payment provider, PayHere.',
               'We start the refund within 7 business days of approving it. Approval happens after we receive and inspect the returned item, where a return is needed.',
               'Your bank may take a further 5-10 business days to show the money in your account.',
               'If we are at fault (wrong or defective item), you will not pay any return delivery cost, and the original delivery fee is refunded with a full refund.'
            ]} />
         </PolicySection>

         <PolicySection n={4} title="Items That Cannot Be Refunded">
            <Bullets items={[
               'Items that have been worn, washed, altered or damaged after delivery.',
               'Innerwear, accessories, and customised or personalised items, unless they are defective.',
               'Sale or promotional items, unless they are defective.'
            ]} />
         </PolicySection>

         <p className="text-white/60 text-xs border-l-2 border-[#D71920] pl-4">
            Nothing in this policy limits your rights under Sri Lankan consumer law for goods that are faulty or not as described.
         </p>

         <PolicyContact title="Ask about a refund" />
      </PolicyLayout>
   );
}
