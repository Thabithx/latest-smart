import React from 'react';
import { Link } from 'react-router-dom';
import { NAV_CATEGORIES, productMatchesCategory } from '../../utils/categories';
import { toThumbnailImageSrc } from '../../utils/imageOptimizer';

const TILES = 4;

/** The ways into the shop: a tile per category that has pieces, filled up to one full row. */
export function Categories({ products = [] }) {
   const pieces = products
      .filter((p) => p.images?.[0])
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
   if (pieces.length === 0) return null;

   const categories = NAV_CATEGORIES.map(({ label, slug }) => ({
      label,
      to: `/products?category=${slug}`,
      pieces: pieces.filter((p) => productMatchesCategory(p, slug))
   }));
   const extras = [
      { label: 'New in', to: '/products', pieces },
      { label: 'Linen', to: '/products?search=linen', pieces: pieces.filter((p) => /linen/i.test(p.name)) }
   ];

   const tiles = categories.filter((c) => c.pieces.length > 0);
   extras.forEach((extra) => {
      if (tiles.length < TILES && extra.pieces.length > 0) tiles.push(extra);
   });

   // Each tile shows a different piece, and not the same kind of piece as its neighbour, while there are enough
   const pictured = [];
   tiles.forEach((tile) => {
      const unused = tile.pieces.filter((p) => !pictured.some((t) => t.piece === p));
      const neighbour = pictured.at(-1)?.piece.productType;
      const fresh = unused.filter((p) => p.productType !== neighbour);
      const choice = fresh.length > 0 ? fresh : unused.length > 0 ? unused : tile.pieces;
      pictured.push({ ...tile, piece: tile.label === 'New in' ? choice[0] : choice.at(-1) });
   });

   return (
      <section className="lx-categories" aria-labelledby="lx-categories-title">
         <div className="lx-categories-intro">
            <h2 id="lx-categories-title">Menswear</h2>
            <p>Shirts, tees and trousers in linen, cotton and fine knit, chosen for the way you live here.</p>
         </div>
         <nav aria-label="Shop by category">
            {pictured.map(({ label, to, piece }) => (
               <Link key={label} to={to}>
                  <span className="lx-category-photo">
                     <img src={toThumbnailImageSrc(piece.images[0])} alt="" width="800" height="1000" loading="lazy" decoding="async" />
                  </span>
                  <span className="lx-category-name">{label}</span>
               </Link>
            ))}
         </nav>
      </section>
   );
}
