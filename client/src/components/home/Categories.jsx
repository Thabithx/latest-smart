import React from 'react';
import { Link } from 'react-router-dom';

const TILES = [
   { label: 'T-Shirts', slug: 't-shirts', photo: 'ribbed-polo' },
   { label: 'Shirts', slug: 'shirts', photo: 'striped-shirt' },
   { label: 'Trousers', slug: 'trousers', photo: 'pleated-trousers' },
   { label: 'Denims', slug: 'denims', photo: 'blue-denims' }
];

/** The ways into the shop. Photos live in public/images/categories; give a new photo a new name, as browsers keep the old one for a month. */
export function Categories() {
   return (
      <section className="lx-categories" aria-labelledby="lx-categories-title">
         <div className="lx-categories-intro">
            <p className="lx-serif lx-categories-line">A considered wardrobe for the man whose presence arrives before he does.</p>
            <h2 id="lx-categories-title">Menswear</h2>
         </div>
         <nav aria-label="Shop by category">
            {TILES.map(({ label, slug, photo }) => (
               <Link key={slug} to={`/products?category=${slug}`}>
                  <span className="lx-category-photo">
                     <img src={`/images/categories/${photo}-set-back.webp`} alt="" width="880" height="1100" loading="lazy" decoding="async" />
                  </span>
                  <span className="lx-category-name">{label}</span>
               </Link>
            ))}
         </nav>
      </section>
   );
}
