// Shared in-memory cache for the storefront product list.
// Cleared automatically whenever any Product document is written (orders, restocks,
// inventory adjustments, admin edits), so shoppers never see stale stock or prices.
const productCache = {
   products: null,
   lastFetch: 0,
   ttl: 5 * 60 * 1000 // 5 minutes
};

function clearProductCache() {
   productCache.products = null;
   productCache.lastFetch = 0;
}

module.exports = { productCache, clearProductCache };
