import React from 'react';
import { Link } from 'react-router-dom';
import { PolicyLayout, PolicySection, Bullets, PolicyContact } from '../components/layout/PolicyLayout';

const link = 'text-white underline';

export function TermsAndConditions() {
   return (
      <PolicyLayout
         title="Terms & Conditions"
         intro="Welcome to Latest Smart. These terms apply when you browse latestsmartclothing.com or buy from us online. By placing an order, you agree to them."
      >
         <PolicySection n={1} title="About Us">
            <p>
               Latest Smart is a menswear store based in Anuradhapura, Sri Lanka, selling shirts, T-shirts, pants, jackets and more through our
               showroom and this website. All prices are in Sri Lankan Rupees (LKR).
            </p>
         </PolicySection>

         <PolicySection n={2} title="Products and Pricing">
            <p>We work hard to show accurate descriptions, photos, sizes and prices. Small differences can still happen because of:</p>
            <Bullets items={['Screen and display settings', 'Fabric texture, dyeing and finishing', 'Lighting in product photos']} />
            <p>Please check the size guide on each product page before you buy. If we make a clear pricing mistake, we will contact you before dispatch and you may cancel for a full refund.</p>
         </PolicySection>

         <PolicySection n={3} title="Stock">
            <p>
               All products and sizes are subject to availability. Adding an item to your bag does not reserve it. If an item you paid for is no
               longer available, we will contact you to offer an alternative or a full refund. Some products are sold in our showroom only and are
               marked "Available in Shop".
            </p>
         </PolicySection>

         <PolicySection n={4} title="Payment">
            <p>
               Online orders are paid at checkout by credit or debit card or the other options shown, processed securely by PayHere. Your order is
               confirmed once payment is successful. The delivery fee is shown before you pay.
            </p>
         </PolicySection>

         <PolicySection n={5} title="Placing an Order">
            <p>Please give accurate details: your full name, a phone number we can reach, your email and your full delivery address.</p>
            <p>
               We may cancel an order for good reason, such as stock problems, suspected fraud, a clear pricing error or delivery details we cannot
               verify. If a paid order is cancelled by us, you will receive a full refund.
            </p>
         </PolicySection>

         <PolicySection n={6} title="Changes and Cancellations">
            <p>
               Once an order is placed, we cannot guarantee changes or cancellations. Please review your order carefully before paying. If you need
               help, message us on WhatsApp as soon as possible and we will do our best.
            </p>
         </PolicySection>

         <PolicySection n={7} title="Shipping">
            <p>
               We dispatch from Anuradhapura and deliver island-wide. Orders usually arrive within 1-5 business days, and within 1-2 business days
               after dispatch in most areas. Full details are in our <Link to="/shipping-policy" className={link}>Shipping Policy</Link>.
            </p>
         </PolicySection>

         <PolicySection n={8} title="Exchanges, Returns and Refunds">
            <Bullets items={[
               <>Eligible items can be exchanged within 7 days of delivery, for a Rs. 900 courier fee. See our <Link to="/exchange-policy" className={link}>Exchange Policy</Link>.</>,
               <>Damaged, defective or incorrect items must be reported within 48 hours of delivery. See our <Link to="/return-policy" className={link}>Return Policy</Link>.</>,
               <>Not happy? Return unworn items within 7 days of delivery for a refund, no reason needed. See our <Link to="/refund-policy" className={link}>Refund Policy</Link>.</>
            ]} />
         </PolicySection>

         <PolicySection n={9} title="Promotions and Discount Codes">
            <Bullets items={[
               'Discount codes and offers follow their stated conditions and dates.',
               'Discounts cannot be exchanged for cash, and some offers cannot be combined.',
               'We may cancel a discount that is used fraudulently.'
            ]} />
         </PolicySection>

         <PolicySection n={10} title="Your Account">
            <p>Keep your password private. You must not:</p>
            <Bullets items={['Try to access our systems without permission', 'Place fraudulent orders or payments', 'Use the website for anything illegal', 'Disrupt the website or copy its content']} />
         </PolicySection>

         <PolicySection n={11} title="Intellectual Property">
            <p>
               The Latest Smart name, logo, designs, photos and website content belong to Latest Smart. Please do not copy or use them commercially
               without our written permission.
            </p>
         </PolicySection>

         <PolicySection n={12} title="Third-Party Services">
            <p>
               We work with PayHere for payments, Fadar Express for delivery, and other providers for hosting, email and analytics. Their own terms
               may also apply. We remain responsible for our obligations to you.
            </p>
         </PolicySection>

         <PolicySection n={13} title="Liability">
            <p>
               We take reasonable care in running our website and supplying our products. As far as the law allows, we are not liable for losses
               caused by misuse of the website or events beyond our reasonable control. Nothing in these terms removes your rights under Sri Lankan
               consumer law.
            </p>
         </PolicySection>

         <PolicySection n={14} title="Privacy">
            <p>We handle your personal information as described in our <Link to="/privacy-policy" className={link}>Privacy Policy</Link>.</p>
         </PolicySection>

         <PolicySection n={15} title="Governing Law">
            <p>These terms are governed by the laws of Sri Lanka.</p>
         </PolicySection>

         <PolicySection n={16} title="Changes to These Terms">
            <p>We may update these terms from time to time. Changes do not affect orders you have already placed.</p>
         </PolicySection>

         <PolicyContact title="Customer support" />
      </PolicyLayout>
   );
}
