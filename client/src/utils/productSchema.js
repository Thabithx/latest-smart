/**
 * Google Merchant listing fields shared by the prerendered product pages (scripts/prerender.mjs)
 * and the live product page. Keep these in step with the policy pages and checkout shipping.
 */
const ORIGIN = 'https://latestsmartclothing.com';
export const SHIPPING_RATE_LKR = 390; // checkout default when no custom shipping rule matches
export const FREE_SHIPPING_FROM_LKR = 10000;
export const EXCHANGE_DAYS = 7;
export const EXCHANGE_COURIER_FEE_LKR = 400;

/** 7-day exchange (no cash refunds), Rs. 400 courier fee: matches /exchange-policy and /refund-policy. */
export const merchantReturnPolicy = {
   '@type': 'MerchantReturnPolicy',
   applicableCountry: 'LK',
   returnPolicyCountry: 'LK',
   returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
   merchantReturnDays: EXCHANGE_DAYS,
   returnMethod: 'https://schema.org/ReturnByMail',
   returnFees: 'https://schema.org/ReturnShippingFees',
   returnShippingFeesAmount: { '@type': 'MonetaryAmount', value: EXCHANGE_COURIER_FEE_LKR, currency: 'LKR' },
   refundType: 'https://schema.org/ExchangeRefund',
   itemCondition: 'https://schema.org/NewCondition',
   merchantReturnLink: `${ORIGIN}/exchange-policy`
};

/** Island-wide delivery, 1-3 business days, free from LKR 10,000: matches /shipping-policy. */
export function shippingDetails(price) {
   return {
      '@type': 'OfferShippingDetails',
      shippingRate: {
         '@type': 'MonetaryAmount',
         value: Number(price) >= FREE_SHIPPING_FROM_LKR ? 0 : SHIPPING_RATE_LKR,
         currency: 'LKR'
      },
      shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'LK' },
      deliveryTime: {
         '@type': 'ShippingDeliveryTime',
         handlingTime: { '@type': 'QuantitativeValue', minValue: 0, maxValue: 1, unitCode: 'DAY' },
         transitTime: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 3, unitCode: 'DAY' }
      }
   };
}

/**
 * Only publishes a barcode as a GTIN if it is a real, globally registered one.
 * Store barcodes starting with 2 (GS1 in-store range) or with a bad check digit are left out.
 */
export function validGtin(code) {
   const c = String(code || '').trim();
   if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(c)) return undefined;
   const padded = c.padStart(14, '0');
   if (padded[1] === '2') return undefined; // GS1 prefixes 20-29: in-store codes, not global
   const digits = padded.split('').map(Number);
   const sum = digits.slice(0, 13).reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
   return (10 - (sum % 10)) % 10 === digits[13] ? c : undefined;
}

export function productOffer({ url, price, inStock, inStoreOnly = false, sellerName = 'Latest Smart Clothing' }) {
   const year = new Date().getFullYear();
   if (inStoreOnly) {
      return {
         '@type': 'Offer',
         url,
         priceCurrency: 'LKR',
         price: Number(price || 0).toFixed(2),
         priceValidUntil: `${year + 1}-12-31`,
         availability: 'https://schema.org/InStoreOnly',
         itemCondition: 'https://schema.org/NewCondition',
         seller: { '@type': 'Organization', name: sellerName }
      };
   }
   return {
      '@type': 'Offer',
      url,
      priceCurrency: 'LKR',
      price: Number(price || 0).toFixed(2),
      priceValidUntil: `${year + 1}-12-31`,
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: sellerName },
      shippingDetails: shippingDetails(price),
      hasMerchantReturnPolicy: merchantReturnPolicy
   };
}
