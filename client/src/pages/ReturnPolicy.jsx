import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

export function ReturnPolicy() {
   return (
      <PolicyLayout
         title="Return Policy"
         intro="Every Latest Smart piece is checked before it leaves our showroom. If something still arrives damaged, defective or incorrect, we will put it right."
      >
         <PolicySection n={1} title="What You Can Return">
            <Bullets items={[
               'A damaged or defective item.',
               'An item different from what you ordered (wrong product, size or colour).',
               <>For a different size, colour or style, please use our <Link to="/exchange-policy" className="text-white underline">Exchange Policy</Link> instead.</>
            ]} />
         </PolicySection>

         <PolicySection n={2} title="How to Report a Problem">
            <Bullets items={[
               <>Contact us within <span className="font-bold text-white">48 hours</span> of receiving your order.</>,
               'Send your order number and clear photos (or a short video) of the item and the issue.',
               'Keep the item, its tags and packaging until we have reviewed your request.'
            ]} />
         </PolicySection>

         <PolicySection n={3} title="What Happens Next">
            <Bullets items={[
               'We review your request and reply as quickly as we can, usually within one business day.',
               'If approved, our courier collects the item from your address at no cost to you.',
               <>After inspection we send a replacement, exchange it for another item, or refund you, in line with our <Link to="/refund-policy" className="text-white underline">Refund Policy</Link>.</>
            ]} />
         </PolicySection>

         <p className="text-white/60 text-xs border-l-2 border-[#D71920] pl-4">
            Latest Smart may refuse returns of items that were worn, washed, altered or damaged after delivery. This does not affect your
            rights under Sri Lankan consumer law.
         </p>

         <PolicyContact title="Report a problem" />
      </PolicyLayout>
   );
}
