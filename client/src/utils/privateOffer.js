/** Wording for the Private Offer. Every claim comes from the product's real price and stock. */

export const hasPrivateOffer = (product) =>
   !product?.inStoreOnly && product?.salePrice > 0 && product.salePrice < product.price;

const sizeStocks = (product) =>
   (product?.variants || []).map((v) => Math.max(0, Number(v.stock) || 0)).filter((n) => n > 0);

/** Short rarity note for a product card, or '' when the piece is not scarce. */
export function rarityLabel(product) {
   if (!product || product.inStoreOnly || product.continueSellingOutOfStock) return '';
   const stocks = sizeStocks(product);
   const total = product.variants?.length > 0
      ? stocks.reduce((sum, n) => sum + n, 0)
      : Math.max(0, Number(product.stock) || 0);
   if (total <= 0) return '';
   if (total === 1) return 'The last piece';
   if (stocks.length > 1 && stocks.every((n) => n === 1)) return 'One per size';
   return total <= 5 ? `Only ${total} pieces` : '';
}

/** Rarity note for the chosen size on the product page. */
export function sizeRarityLabel(stock, size) {
   const n = Number(stock) || 0;
   if (n <= 0 || n > 4) return '';
   const where = size && size !== 'One Size' ? ` in size ${size}` : '';
   return n === 1 ? `The only one left${where}` : `Only ${n} left${where}`;
}
