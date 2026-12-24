import React from 'react';
import { Link } from 'react-router-dom';
import { SilkFilm } from '../ui/SilkFilm';

/** Full-screen film of the fabrics the shop sells: burgundy pinstripe, linen, midnight pinstripe. */
export function CampaignHero() {
   return (
      <section className="lx-hero" aria-labelledby="lx-hero-title">
         <SilkFilm film="cloth" />
         <div className="lx-hero-copy">
            <h1 id="lx-hero-title" className="lx-serif">
               <span className="visually-hidden">Latest Smart Clothing. </span>
               Reserved for the few
            </h1>
            <Link to="/products" className="lx-link">Enter the collection</Link>
         </div>
      </section>
   );
}
