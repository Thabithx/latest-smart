import React, { useState, useEffect, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star, RefreshCw, ShieldCheck } from 'lucide-react';
import Meta from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
import CountdownTimer from '../components/ui/CountdownTimer';
import { ShowroomSection } from '../components/ShowroomSection';
import api from '../services/api';

const Hero3DShowroom = lazy(() => import('../components/hero/Hero3DShowroom'));

const COLLECTION_CARDS = [
   {
      title: 'T-Shirts',
      subtitle: '320GSM Heavyweight',
      slug: 't-shirts',
      image: '/images/products/tee-black.jpg'
   },
   {
      title: 'Shirts',
      subtitle: 'Architectural Cuts',
      slug: 'shirts',
      image: '/images/products/shirt-bone.svg'
   },
   {
      title: 'Hoodies',
      subtitle: '480GSM Fleece',
      slug: 'hoodies',
      image: '/images/products/hoodie-crimson.jpg'
   },
   {
      title: 'Jackets',
      subtitle: 'Technical Outerwear',
      slug: 'jackets',
      image: '/images/products/jacket-black.svg'
   }
];

const DEFAULT_TESTIMONIALS = [
   {
      id: 't1',
      name: 'Kaveesha P.',
      location: 'Colombo',
      item: 'Obsidian 320GSM Boxy Tee',
      quote: 'The fabric weight and collar structure put this above every tee in my wardrobe. Zero shrinkage after multiple washes.'
   },
   {
      id: 't2',
      name: 'Aryan F.',
      location: 'Kandy',
      item: 'Crimson Signature Hoodie',
      quote: 'Delivered in two days. The crimson tone looks even sharper in person and the double-lined hood sits perfectly.'
   },
   {
      id: 't3',
      name: 'Dilantha S.',
      location: 'Anuradhapura',
      item: 'Atelier Camp Overshirt',
      quote: 'Picked up directly at the Latest Smart showroom. Effortless fit and super quick checkout.'
   }
];

function HeroSkeleton() {
   return (
      <div className="w-full min-h-[84dvh] md:min-h-[88dvh] bg-[#080808] flex flex-col items-center justify-center px-6 border-b border-white/15">
         <p className="font-black uppercase tracking-tighter text-white/10 text-[clamp(2.8rem,10vw,8.5rem)] text-center leading-none">
            Wear your confidence.
         </p>
         <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-white/40 animate-pulse">
            Preparing 3D Showroom...
         </p>
      </div>
   );
}

export function Home() {
   const [allProducts, setAllProducts] = useState([]);
   const [newArrivals, setNewArrivals] = useState([]);
   const [bestSellers, setBestSellers] = useState([]);
   const [saleProducts, setSaleProducts] = useState([]);
   const [globalSettings, setGlobalSettings] = useState(null);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);

   const loadStorefront = async () => {
      setLoading(true);
      setError(false);
      try {
         const [productsRes, settingsRes] = await Promise.all([
            api.get('/products?limit=1000'),
            api.get('/settings').catch(() => ({ data: { data: null } }))
         ]);

         const products = productsRes.data?.data || [];
         setAllProducts(products);
         setGlobalSettings(settingsRes.data?.data || null);

         const matchesCategory = (p, name) => {
            const search = name.toLowerCase();
            return (
               p.categories?.some((cat) => cat.name?.toLowerCase() === search) ||
               p.category?.name?.toLowerCase() === search
            );
         };

         const taggedNew = products.filter((p) => matchesCategory(p, 'new') || matchesCategory(p, 'new arrivals'));
         const taggedBest = products.filter((p) => matchesCategory(p, 'best sellers') || matchesCategory(p, 'bestsellers'));
         const taggedSale = products.filter((p) => p.salePrice > 0 || matchesCategory(p, 'sale'));

         const byNewest = [...products].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
         const byRating = [...products].sort((a, b) => (b.rating || 0) - (a.rating || 0));

         setNewArrivals((taggedNew.length >= 4 ? taggedNew : byNewest).slice(0, 4));
         setBestSellers((taggedBest.length >= 4 ? taggedBest : byRating).slice(0, 4));
         setSaleProducts(taggedSale);
      } catch {
         setError(true);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      loadStorefront();
   }, []);

   const testimonials = React.useMemo(() => {
      const liveReviews = allProducts
         .flatMap((p) => (p.reviews || []).map((r) => ({
            id: r._id || `${p._id}-${r.name}`,
            name: r.name || 'Verified Client',
            location: 'Verified Buyer',
            item: p.name,
            quote: r.comment
         })))
         .slice(0, 3);
      return liveReviews.length >= 3 ? liveReviews : [...liveReviews, ...DEFAULT_TESTIMONIALS].slice(0, 3);
   }, [allProducts]);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white">
         <Meta
            title="Wear Your Confidence"
            description="Latest Smart — Contemporary men's clothing designed for effortless shopping. Quick-add essentials, express checkout, and physical showroom."
         />

         {/* 1. INTERACTIVE 3D CLOTHING HERO (Preserved) */}
         <Suspense fallback={<HeroSkeleton />}>
            <Hero3DShowroom products={allProducts} />
         </Suspense>

         {/* 2. FEATURED COLLECTIONS (BOXED GRID) */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
            <div className="flex items-end justify-between mb-6 sm:mb-8 gap-4 border-b border-white/15 pb-4">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Collections</p>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Shop by Category</h2>
               </div>
               <Link
                  to="/products"
                  className="text-xs font-bold uppercase tracking-wider text-white/75 hover:text-white flex items-center gap-1.5 shrink-0 py-2"
               >
                  All Pieces <ArrowRight size={14} />
               </Link>
            </div>

            <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
               {COLLECTION_CARDS.map((col) => (
                  <Link
                     key={col.slug}
                     to={`/products?category=${col.slug}`}
                     className="snap-start shrink-0 w-[68vw] sm:w-[44vw] md:w-auto group relative aspect-[3/4] overflow-hidden bg-[#161616] border border-white/15 hover:border-white/40 transition-colors"
                  >
                     <img
                        src={col.image}
                        alt={col.title}
                        loading="lazy"
                        width="600"
                        height="800"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                     />
                     <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                     <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                        <div>
                           <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/65">{col.subtitle}</p>
                           <h3 className="text-lg font-extrabold text-white mt-0.5">{col.title}</h3>
                        </div>
                        <span className="w-9 h-9 bg-[#161616] border border-white/25 group-hover:bg-[#D71920] group-hover:border-[#D71920] text-white flex items-center justify-center transition-colors">
                           <ArrowRight size={15} />
                        </span>
                     </div>
                  </Link>
               ))}
            </div>
         </section>

         {/* Error Fallback */}
         {error && !loading && (
            <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-16">
               <div className="bg-[#161616] border border-white/15 p-8 text-center space-y-4">
                  <p className="text-base font-bold text-white">Unable to load products right now</p>
                  <p className="text-xs text-white/60">Please check your connection and try refreshing the catalog.</p>
                  <button type="button" onClick={loadStorefront} className="btn-brand">
                     <RefreshCw size={14} /> Retry
                  </button>
               </div>
            </section>
         )}

         {/* 3. NEW ARRIVALS (QUICK ADD READY) */}
         {!error && (
            <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16 border-t border-white/15">
               <div className="flex items-end justify-between mb-6 sm:mb-8 gap-4">
                  <div>
                     <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Just Landed</p>
                     <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">New Arrivals</h2>
                  </div>
                  <Link
                     to="/products?category=new%20arrivals"
                     className="text-xs font-bold uppercase tracking-wider text-white/75 hover:text-white flex items-center gap-1.5 shrink-0 py-2"
                  >
                     View All <ArrowRight size={14} />
                  </Link>
               </div>

               {loading ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="aspect-[3/4] bg-[#161616] animate-pulse border border-white/10" />
                     ))}
                  </div>
               ) : (
                  <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
                     {newArrivals.map((product) => (
                        <div key={product._id} className="snap-start shrink-0 w-[64vw] sm:w-[44vw] md:w-auto">
                           <ProductCard product={product} />
                        </div>
                     ))}
                  </div>
               )}
            </section>
         )}

         {/* 4. BEST SELLERS */}
         {!error && (
            <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16 border-t border-white/15">
               <div className="flex items-end justify-between mb-6 sm:mb-8 gap-4">
                  <div>
                     <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/50 mb-1">Client Favorites</p>
                     <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Best Sellers</h2>
                  </div>
                  <Link
                     to="/products?category=best%20sellers"
                     className="text-xs font-bold uppercase tracking-wider text-white/75 hover:text-white flex items-center gap-1.5 shrink-0 py-2"
                  >
                     Shop Best Sellers <ArrowRight size={14} />
                  </Link>
               </div>

               {loading ? (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                     {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="aspect-[3/4] bg-[#161616] animate-pulse border border-white/10" />
                     ))}
                  </div>
               ) : (
                  <div className="flex md:grid md:grid-cols-4 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
                     {bestSellers.map((product) => (
                        <div key={product._id} className="snap-start shrink-0 w-[64vw] sm:w-[44vw] md:w-auto">
                           <ProductCard product={product} />
                        </div>
                     ))}
                  </div>
               )}
            </section>
         )}

         {/* 5. MINIMAL BOXED PROMOTIONAL BANNER */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
            <div className="bg-[#161616] border border-white/15 p-7 sm:p-12 md:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
               <div className="space-y-4 max-w-xl">
                  <span className="inline-flex items-center px-3 py-1 bg-[#D71920]/15 border border-[#D71920] text-[#D71920] text-[11px] font-bold uppercase tracking-widest">
                     {saleProducts.length > 0 ? 'Seasonal Archive Sale' : 'Complimentary Delivery'}
                  </span>
                  <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white leading-[1.1]">
                     {saleProducts.length > 0
                        ? 'Elevated essentials. Limited archive reductions.'
                        : 'Built to last. Delivered free over LKR 10,000.'}
                  </h2>
                  <p className="text-sm text-white/65 leading-relaxed">
                     Architectural cuts, heavyweight combed cotton, and split-payment flexibility with Koko Pay or Cash on Delivery across Sri Lanka.
                  </p>

                  {globalSettings?.timerEnabled && (
                     <div className="pt-2">
                        <CountdownTimer
                           endTime={globalSettings.timerEndTime}
                           message={globalSettings.timerMessage}
                        />
                     </div>
                  )}
               </div>

               <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0">
                  <Link to={saleProducts.length > 0 ? '/products?category=sale' : '/products'} className="btn-brand">
                     {saleProducts.length > 0 ? 'Shop Archive Sale' : 'Explore Collection'} <ArrowRight size={15} />
                  </Link>
                  <Link to="/products" className="btn-brand-outline">
                     Browse All Pieces
                  </Link>
               </div>
            </div>
         </section>

         {/* 6. PHYSICAL SHOWROOM & LOCATIONS (CREATIVE BOXED EXPERIENCE) */}
         <ShowroomSection />

         {/* 7. CUSTOMER TESTIMONIALS */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-16 border-t border-white/15">
            <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Verified Feedback</p>
                  <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">Worn by Clients</h2>
               </div>
               <div className="flex items-center gap-2 text-xs text-white/60">
                  <ShieldCheck size={16} className="text-[#D71920]" />
                  <span>4.9 / 5 average rating across verified orders</span>
               </div>
            </div>

            <div className="flex md:grid md:grid-cols-3 gap-4 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2 md:pb-0 -mx-4 px-4 md:mx-0 md:px-0">
               {testimonials.map((t) => (
                  <blockquote
                     key={t.id}
                     className="snap-start shrink-0 w-[80vw] sm:w-[55vw] md:w-auto bg-[#161616] border border-white/15 p-6 flex flex-col justify-between gap-5"
                  >
                     <div className="space-y-3">
                        <div className="flex items-center gap-1 text-[#D71920]" aria-label="5 out of 5 stars">
                           {[1, 2, 3, 4, 5].map((s) => (
                              <Star key={s} size={13} fill="currentColor" strokeWidth={0} />
                           ))}
                        </div>
                        <p className="text-sm text-white/85 leading-relaxed">“{t.quote}”</p>
                     </div>

                     <footer className="pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                        <div>
                           <p className="font-bold text-white">{t.name}</p>
                           <p className="text-white/45">{t.location}</p>
                        </div>
                        <span className="text-[11px] font-semibold text-white/55 text-right line-clamp-1 max-w-[160px]">
                           {t.item}
                        </span>
                     </footer>
                  </blockquote>
               ))}
            </div>
         </section>
      </div>
   );
}
