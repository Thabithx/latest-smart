import React from 'react';
import { PolicyLayout, PolicySection, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

export function PrivacyPolicy() {
   return (
      <PolicyLayout
         title="Privacy Policy"
         intro="At Latest Smart, we respect your privacy and protect the personal information you share with us. This policy explains what we collect when you use latestsmartclothing.com, buy from us or contact us, and how we use and protect it."
      >
         <PolicySection n={1} title="Information We Collect">
            <p className="font-semibold text-white">Contact and account details</p>
            <Bullets items={['Full name', 'Phone number', 'Email address', 'Delivery and billing address', 'Account details, if you create an account']} />
            <p className="font-semibold text-white pt-2">Order details</p>
            <Bullets items={['Products you buy, order numbers and order values', 'Payment status (we never see your full card number)', 'Delivery and tracking details', 'Exchanges, returns and refunds', 'Messages you send to our team']} />
            <p className="font-semibold text-white pt-2">Technical details</p>
            <Bullets items={['IP address, device and browser type', 'Pages you visit and how you use our website', 'Cookies and similar identifiers', 'Bag and checkout activity']} />
            <p>We only collect what we reasonably need to run our store and serve you.</p>
         </PolicySection>

         <PolicySection n={2} title="How We Use Your Information">
            <Bullets items={[
               'To process, confirm and deliver your orders across Sri Lanka.',
               'To take payment securely.',
               'To send order confirmations, shipping and tracking updates by email.',
               'To handle exchanges, returns and refunds.',
               'To answer your questions on WhatsApp, Instagram, phone or email.',
               'To prevent fraud and unauthorised transactions.',
               'To improve our products, website and shopping experience.',
               'To measure our advertising and, where you allow it, show you relevant offers.',
               'To meet our legal obligations.'
            ]} />
         </PolicySection>

         <PolicySection n={3} title="Payments">
            <p>
               Online payments are processed by PayHere, a licensed Sri Lankan payment provider. Your card details are entered on PayHere's secure
               page and are never stored on our systems. PayHere handles your payment information under its own security standards and privacy notice.
            </p>
         </PolicySection>

         <PolicySection n={4} title="Delivery Partners">
            <p>
               To deliver your order, we share the details needed with our courier partner, Fadar Express: your name, phone number, delivery address
               and parcel details. They use this only for delivery, tracking and returns.
            </p>
         </PolicySection>

         <PolicySection n={5} title="Other Service Providers">
            <p>
               We use trusted providers for website hosting, payments, sending emails, analytics, advertising and customer support. They process
               information on our behalf, or under their own privacy terms. We never sell your personal information or customer lists to anyone.
            </p>
         </PolicySection>

         <PolicySection n={6} title="Cookies and Advertising">
            <p>Our website uses cookies and similar technologies to:</p>
            <Bullets items={['Keep items in your bag', 'Remember your preferences', 'Understand how our website performs', 'Measure our advertising, including on Meta (Facebook and Instagram)', 'Show you relevant products and offers']} />
            <p>You can block or delete cookies in your browser settings. Some parts of the website, like the bag, may not work without them.</p>
         </PolicySection>

         <PolicySection n={7} title="Keeping Your Information Safe">
            <p>
               We take reasonable technical and organisational steps to protect your information, and only authorised staff and service providers
               can access it. No online system can be completely secure, but we work to keep your data safe.
            </p>
         </PolicySection>

         <PolicySection n={8} title="How Long We Keep It">
            <p>
               We keep your information for as long as needed to complete your orders, provide after-sales support, keep our business records and
               meet legal requirements. After that, it is deleted or anonymised.
            </p>
         </PolicySection>

         <PolicySection n={9} title="Your Rights">
            <p>Under the Personal Data Protection Act of Sri Lanka, you can ask us to:</p>
            <Bullets items={['Show you the personal information we hold about you', 'Correct information that is wrong or incomplete', 'Delete your information, where the law allows', 'Stop using your information for marketing', 'Withdraw consent you have given']} />
            <p>Contact us using the details below to make a request.</p>
         </PolicySection>

         <PolicySection n={10} title="Marketing Messages">
            <p>
               We may tell you about new arrivals, offers and restocks. You can opt out at any time by using the unsubscribe link or by contacting us.
               We will still send messages you need about your orders.
            </p>
         </PolicySection>

         <PolicySection n={11} title="Children">
            <p>Our website is meant for adults, or for younger shoppers with a parent or guardian. We do not knowingly collect children's information.</p>
         </PolicySection>

         <PolicySection n={12} title="Changes to This Policy">
            <p>We may update this policy from time to time. The latest version is always on this page, with the date it was last updated.</p>
         </PolicySection>

         <PolicyContact title="Privacy questions" />
      </PolicyLayout>
   );
}
