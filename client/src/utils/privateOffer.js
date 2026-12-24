/** Wording for the Private Offer. Every claim comes from the product's real price and stock. */

export const hasPrivateOffer = (product) =>
   !product?.inStoreOnly && product?.salePrice > 0 && product.salePrice < product.price;

/** Rarity note for the chosen size on the product page. */
export function sizeRarityLabel(stock, size) {
   const n = Number(stock) || 0;
   if (n <= 0 || n > 4) return '';
   const where = size && size !== 'One Size' ? ` in size ${size}` : '';
   return n === 1 ? `The only one left${where}` : `Only ${n} left${where}`;
}
