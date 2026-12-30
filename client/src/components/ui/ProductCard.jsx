import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError, setBackClass } from '../../utils/imageOptimizer';
import { productMatchesCategory } from '../../utils/categories';
import { SaveButton } from './SaveButton';
import { offSale } from '../../utils/saleState';
import { hasPrivateOffer } from '../../utils/privateOffer';
import { storyOf } from '../../utils/stories';

/** A piece shown the way a gallery would: one image, then its name and price centred beneath. Sizes are chosen on its own page. */
export function ProductCard({ product, priority = false }) {
   const fallbackImg = getProductFallbackImage(product);
   const images = Array.isArray(product.images) ? product.images : [];
   const primary = images[0] || fallbackImg;
   const secondary = images[1] && images[1] !== primary ? images[1] : null;

   const isTrousers = productMatchesCategory(product, 'trousers') || productMatchesCategory(product, 'denims');

   const variants = product.variants || [];
   const inStoreOnly = Boolean(product.inStoreOnly);
   const off = offSale(product);
   const story = storyOf(product._id);
   const soldOut = !off && !inStoreOnly && !product.continueSellingOutOfStock && variants.length > 0 && variants.every((v) => v.stock <= 0);
   const offer = hasPrivateOffer(product);
   const price = Number((offer ? product.salePrice : product.price) || 0).toLocaleString();
   const note = off ? off.note : inStoreOnly ? 'In our showroom only' : soldOut ? 'Sold out' : '';

   return (
      <div className="lx-card-cell">
         <Link to={`/products/${product._id}`} className="lx-card group">
            <span className={cn('lx-card-frame lx-lit', soldOut && 'opacity-60')}>
               <img
                  src={toThumbnailImageSrc(primary)}
                  alt={product.name}
                  loading={priority ? 'eager' : 'lazy'}
                  fetchPriority={priority ? 'high' : 'auto'}
                  decoding="async"
                  width="800"
                  height="1000"
                  onError={(e) => handleImageError(e, fallbackImg)}
                  className={cn(setBackClass(primary, isTrousers), secondary && 'lx-card-first')}
               />
               {secondary && (
                  <img src={toThumbnailImageSrc(secondary)} alt="" loading="lazy" decoding="async" width="800" height="1000" className={cn(setBackClass(secondary, isTrousers), 'lx-card-second')} />
               )}
            </span>
            <span className="lx-card-text">
               <h3 className="lx-serif">{product.name}</h3>
               {story && <p className="lx-serif lx-card-identity">{story.identity}</p>}
               {note && <p className="lx-note">{note}</p>}
               {!inStoreOnly && !off?.hidePrice && <p>LKR {price}</p>}
            </span>
         </Link>
         <SaveButton product={product} />
      </div>
   );
}
