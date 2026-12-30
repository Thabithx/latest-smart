import { offSale } from './saleState.js';

/** Whether a piece sells at its lower price. The store shows only that price: no old price, no offer wording. */

export const hasPrivateOffer = (product) =>
   !product?.inStoreOnly && !offSale(product) && product?.salePrice > 0 && product.salePrice < product.price;
