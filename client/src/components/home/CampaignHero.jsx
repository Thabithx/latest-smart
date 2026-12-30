import React from 'react';
import { Link } from 'react-router-dom';
import { SilkFilm } from '../ui/SilkFilm';

/** Full-screen campaign film. Footage: stock clips from Pexels (free licence, commercial use allowed). */
export function CampaignHero() {
   return (
      <section className="lx-hero" aria-labelledby="lx-hero-title">
         <SilkFilm film="campaign-glide" tall first still grain />
         <div className="lx-hero-copy">
            <h1 id="lx-hero-title" className="lx-serif">
               <span className="visually-hidden">Latest Smart Clothing. </span>
               <span className="lx-hero-line">Some doors open for the man.</span>{' '}
               <span className="lx-hero-line">Dress like him.</span>
            </h1>
            <Link to="/products" className="lx-link">Enter the collection</Link>
         </div>
      </section>
   );
}
