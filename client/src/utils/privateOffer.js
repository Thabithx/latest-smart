import { offSale } from './saleState.js';

/** Wording for the Private Offer. Every claim comes from the product's real price. */

export const hasPrivateOffer = (product) =>
   !product?.inStoreOnly && !offSale(product) && product?.salePrice > 0 && product.salePrice < product.price;
