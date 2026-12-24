import React from 'react';
import { Link } from 'react-router-dom';

const TILES = [
   { label: 'T-Shirts', slug: 't-shirts' },
   { label: 'Shirts', slug: 'shirts' },
   { label: 'Trousers', slug: 'trousers' },
   { label: 'Denims', slug: 'denims' }
];

/** The ways into the shop. Photos live in public/images/categories, named after the category. */
export function Categories() {
   return (
      <section className="lx-categories" aria-labelledby="lx-categories-title">
         <div className="lx-categories-intro">
            <h2 id="lx-categories-title">Menswear</h2>
            <p>Shirts, tees and trousers in linen, cotton and fine knit, chosen for the way you live here.</p>
         </div>
         <nav aria-label="Shop by category">
            {TILES.map(({ label, slug }) => (
               <Link key={slug} to={`/products?category=${slug}`}>
                  <span className="lx-category-photo">
                     <img src={`/images/categories/${slug}.webp`} alt="" width="880" height="1100" loading="lazy" decoding="async" />
                  </span>
                  <span className="lx-category-name">{label}</span>
               </Link>
            ))}
         </nav>
      </section>
   );
}
