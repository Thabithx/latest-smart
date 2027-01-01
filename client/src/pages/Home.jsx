import React, { useState, useEffect, useMemo } from 'react';
import { BadgeCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import Meta, { HOME_TITLE, HOME_DESCRIPTION } from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
import { CampaignHero } from '../components/home/CampaignHero';
import { Categories, MenswearIntro } from '../components/home/Categories';
import { PrivateClient } from '../components/home/PrivateClient';
import { ClientService } from '../components/home/ClientService';
import { DropBanner } from '../components/story/DropBanner';
import { DROP } from '../utils/stories';
import api from '../services/api';
import { leadingLaunch, offSale, offSaleLast, shopDate } from '../utils/saleState';
import { compareFeatured } from '../utils/productSort';

export function Home() {
   const [allProducts, setAllProducts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);


   const loadStorefront = async () => {
      setLoading(true);
      setError(false);
      try {
         const productsRes = await api.get('/products?limit=1000');
         setAllProducts(productsRes.data?.data || []);
      } catch {
         setError(true);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      loadStorefront();
      const onSwrUpdate = (ev) => {
         if (ev?.detail?.url === '/products?limit=1000' && Array.isArray(ev?.detail?.data?.data)) {
            setAllProducts(ev.detail.data.data);
         }
      };
      window.addEventListener('ls:api-updated', onSwrUpdate);
      return () => window.removeEventListener('ls:api-updated', onSwrUpdate);
   }, []);

   const launch = useMemo(() => leadingLaunch(allProducts), [allProducts]);
   // The banner belongs to The Riviera Drop; a later launch under another name gets a plain title until it has its own
   const riviera = !launch || launch.name.trim().toLowerCase() === DROP.name.toLowerCase();
   // The launch now open leads, then the rest of what can be bought
   const showroomProducts = useMemo(() => {
      const inLaunch = (p) => Number(Boolean(launch) && p.launch?._id === launch._id && !offSale(p));
      return offSaleLast([...allProducts].sort(compareFeatured).sort((a, b) => inLaunch(b) - inLaunch(a))).slice(0, 8);
   }, [allProducts, launch]);

   const testimonials = useMemo(() => {
      const liveReviews = allProducts
         .flatMap((p) =>
            (p.reviews || []).map((r) => ({
               id: r._id || `${p._id}-${r.name}`,
               name: r.name || 'Client',
               verified: Boolean(r.isVerified),
               item: p.name,
               quote: r.comment
            }))
         )
         .slice(0, 3);
      return liveReviews;
   }, [allProducts]);

   return (
      <div className="lx-page">
         <Meta
            title={HOME_TITLE}
            description={HOME_DESCRIPTION}
         />

         <CampaignHero />

         <MenswearIntro />

         <section className={riviera ? 'lx-collection lx-under-banner' : 'lx-collection'} aria-labelledby="lx-collection-title">
            {riviera ? (
               <DropBanner id="lx-collection-title" until={launch && shopDate(launch.endsAt)} linked />
            ) : (
               <>
                  <h2 id="lx-collection-title" className="lx-serif">{launch.name}</h2>
                  <div className="lx-launch">
                     {launch.line && <p>{launch.line}</p>}
                     <p>Available until {shopDate(launch.endsAt)}</p>
                  </div>
               </>
            )}
            {error && !loading ? (
               <div className="lx-empty">
                  <p>We could not load the collection just now.</p>
                  <button type="button" onClick={loadStorefront} className="lx-link">Try again</button>
               </div>
            ) : (
               <div className="lx-gallery">
                  {loading
                     ? [1, 2, 3, 4].map((i) => <div key={i} className="lx-card-frame" />)
                     : showroomProducts.map((product, idx) => <ProductCard key={product._id} product={product} priority={idx < 4} />)}
               </div>
            )}
            {allProducts.length > showroomProducts.length && (
               <p className="lx-more"><Link to="/products" className="lx-link">View all {allProducts.length} pieces</Link></p>
            )}
         </section>

         <Categories />

         <PrivateClient />

         <ClientService />

         {testimonials.length > 0 && (
            <section className="lx-words" aria-label="Words from our clients">
               {testimonials.map((t) => (
                  <blockquote key={t.id}>
                     <p className="lx-serif">{t.quote}</p>
                     <footer>
                        {t.name}, on the {t.item}
                        {t.verified && <span className="mt-1.5 flex items-center justify-center gap-1 text-[var(--lx-wine)]"><BadgeCheck size={16} strokeWidth={1.6} aria-hidden="true" /> Verified buyer</span>}
                     </footer>
                  </blockquote>
               ))}
            </section>
         )}

         <section className="lx-about">
            <h2 className="lx-serif">A gentleman’s wardrobe, from Anuradhapura</h2>
            <p>
               Latest Smart is Sri Lankan menswear, chosen piece by piece: shirts, T-shirts, denims, trousers and jackets.
               Be received at our showroom by the New Bus Stand, or have your selection brought to your door in Colombo,
               Kandy, Kurunegala, Jaffna, Galle and every town in Sri Lanka.
            </p>
            <Link to="/products" className="lx-link">Enter the collection</Link>
         </section>
      </div>
   );
}
