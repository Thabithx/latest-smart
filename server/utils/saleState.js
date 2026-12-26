/**
 * Why a shopper can't buy this piece online right now, or null when they can.
 * The website keeps the same rules in client/src/utils/saleState.js; this copy is the one that decides.
 * `product.launch` must be loaded (Product queries do that on their own, see models/Product.js).
 */
function saleBlock(product, now = Date.now()) {
   if (!product) return null;
   if (product.notForSale) return `${product.name} is not for sale.`;
   const shopOnly = product.inStoreOnly ? `${product.name} is available in our shop only.` : null;
   const launch = product.launch;
   if (!launch) return shopOnly;
   // A bare id means the launch was not loaded: refuse, because its dates can't be checked
   if (!launch.startsAt || !launch.endsAt) return `${product.name} can't be ordered right now. Please try again shortly.`;
   if (now < new Date(launch.startsAt).getTime()) return `${product.name} is not on sale yet. It opens with ${launch.name}.`;
   if (now > new Date(launch.endsAt).getTime()) return `${launch.name} has closed, so ${product.name} is no longer for sale.`;
   return shopOnly;
}

module.exports = { saleBlock };
