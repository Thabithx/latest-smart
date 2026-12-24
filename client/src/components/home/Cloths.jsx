import React from 'react';
import { Link } from 'react-router-dom';
import { hasPrivateOffer, rarityLabel } from '../../utils/privateOffer';

const CLOTHS = [
   { name: 'The knits', to: '/products?category=t-shirts', image: '/images/hero/cloth-knit.webp', alt: 'Ivory knit with burgundy pinstripes, in soft folds' },
   { name: 'The linens', to: '/products?category=trousers', image: '/images/hero/cloth-linen.webp', alt: 'Natural linen in window light' }
];

/** One quiet sentence about the collection, then a way in through each cloth. */
export function Cloths({ products = [] }) {
   const offers = products.filter(hasPrivateOffer);
   const onePerSize = offers.length > 0 && offers.every((p) => ['One per size', 'The last piece'].includes(rarityLabel(p)));

   return (
      <section className="lx-cloths" aria-label="Our cloths">
         <p className="lx-serif">
            {onePerSize
               ? 'Pinstripe knits and easy linen. One piece in each size, offered to you at a private price.'
               : 'Pinstripe knits and easy linen, offered to you at a private price.'}
         </p>
         <div>
            {CLOTHS.map((cloth) => (
               <Link key={cloth.name} to={cloth.to}>
                  <span><img src={cloth.image} alt={cloth.alt} width="1080" height="1350" loading="lazy" decoding="async" /></span>
                  <span className="lx-serif">{cloth.name}</span>
               </Link>
            ))}
         </div>
      </section>
   );
}
