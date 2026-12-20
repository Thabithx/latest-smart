/** Latest Smart's starting FAQs. Added to the store once, when it has none; edit them in Admin > FAQs. */
module.exports = [
   {
      category: 'General',
      question: 'Where is Latest Smart based?',
      answer: 'We are proudly based in Anuradhapura, Sri Lanka. Visit our showroom at New Bus Stand, near BOC Bank, Anuradhapura, or shop online with delivery across Sri Lanka.'
   },
   {
      category: 'General',
      question: 'How can I place an order?',
      answer: 'Simply browse our collection, select your favourite items, choose your size and click "Add to Cart". Once you are ready, go to checkout, enter your delivery details and pay securely.'
   },
   {
      category: 'Payment',
      question: 'What payment methods do you accept?',
      answer: 'We accept major credit and debit cards (Visa, Mastercard and American Express) and the other secure payment options shown at checkout. All online payments are processed securely by PayHere.'
   },
   {
      category: 'General',
      question: 'Can I change or cancel my order after placing it?',
      answer: 'Unfortunately, once an order is placed we cannot guarantee any changes or cancellations. Please review your order carefully before confirming. If you need help, message us on WhatsApp (072 090 2629) as soon as possible.'
   },
   {
      category: 'Shipping',
      question: 'How long does shipping take?',
      answer: 'Orders are delivered within 1-5 business days. With our express delivery, most areas receive their parcel within 1-2 business days after dispatch.'
   },
   {
      category: 'Shipping',
      question: 'How do I track my order?',
      answer: 'Once your order is shipped, you will receive an email with your tracking number and a link to follow your parcel. You can also see your order status under My Account.'
   },
   {
      category: 'Returns',
      question: 'Can I get a refund?',
      answer: 'Yes. If you are not happy with an item, return it within 7 days of delivery for a refund. No reason needed.\n\n• The item must be unworn and unwashed, with its tags.\n• Contact us with your order number and we will arrange a pickup.\n• Refunds go back to the card or account you paid with.\n• A Rs. 900 return courier fee applies, unless the item was damaged, defective or wrong.'
   },
   {
      category: 'Returns',
      question: 'What if I receive a damaged item?',
      answer: 'Please contact us within 48 hours of receiving your order with clear photos of the damaged item. We will review the issue and assist you accordingly.'
   },
   {
      category: 'Returns',
      question: 'How do I request an exchange?',
      answer: 'Contact us within 7 days of receiving your order through:\n• Instagram DM: @latestsmart.clo\n• WhatsApp: 072 090 2629\n\nOur team will review your request and arrange the exchange.'
   },
   {
      category: 'Returns',
      question: 'How does the exchange process work?',
      answer: '• The courier will collect your item after your request is approved.\n• Once received, we will inspect the item.\n• If approved, your replacement will be delivered to your doorstep.'
   },
   {
      category: 'Returns',
      question: 'Is there an exchange fee?',
      answer: 'Yes:\n• Rs. 450 for item pickup\n• Rs. 450 for delivery of the replacement\n\nTotal exchange fee: Rs. 900.'
   },
   {
      category: 'Returns',
      question: 'What are the exchange conditions?',
      answer: '• The item must be unused, unwashed and in its original packaging with all tags attached.\n• No signs of wear, stains, perfume or damage.\n• The original invoice or proof of purchase is required.\n• Exchanges are subject to stock availability.\n• Sale or promotional items cannot be exchanged unless they are defective.'
   },
   {
      category: 'Returns',
      question: 'Which items cannot be exchanged?',
      answer: '• Innerwear\n• Accessories\n• Customised or personalised items'
   },
   {
      category: 'Returns',
      question: 'What if I receive a defective item?',
      answer: '• You may request an exchange or a size replacement.\n• If the new item costs more, you pay the difference.\n• If it costs less, the balance will be refunded.\n• If you prefer not to replace it, you may request a full refund.\n\nLatest Smart reserves the right to reject exchange requests that do not meet these conditions.'
   }
].map((faq, i) => ({ ...faq, order: i + 1, isPublished: true }));
