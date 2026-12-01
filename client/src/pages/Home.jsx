import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronDown, RefreshCw } from 'lucide-react';
import Meta from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
import CountdownTimer from '../components/ui/CountdownTimer';
import { ShowroomSection } from '../components/ShowroomSection';
import { MotionReveal } from '../components/ui/MotionReveal';
import api from '../services/api';
import { cn } from '../utils/cn';

const Hero3DShowroom = lazy(() => import('../components/hero/Hero3DShowroom'));

const COLLECTION_CARDS = [
   {
      title: 'T-Shirts',
      subtitle: 'Heavyweight Cotton',
      slug: 't-shirts',
      image: '/images/products/tee-black.jpg'
   },
   {
      title: 'Shirts',
      subtitle: 'Relaxed Tailoring',
      slug: 'shirts',
      image: '/images/products/shirt-bone.svg'
   },
   {
      title: 'Hoodies',
      subtitle: 'Brushed Fleece',
      slug: 'hoodies',
      image: '/images/products/hoodie-crimson.jpg'
   },
   {
      title: 'Jackets',
      subtitle: 'Structured Outerwear',
      slug: 'jackets',
      image: '/images/products/jacket-black.svg'
   }
];

const SHOWROOM_FILTERS = [
   { id: 'all', label: 'All' },
   { id: 't-shirts', label: 'T-Shirts' },
   { id: 'shirts', label: 'Shirts' },
   { id: 'hoodies', label: 'Hoodies' },
   { id: 'jackets', label: 'Jackets' },
   { id: 'premium polos', label: 'Polos' },
   { id: 'premium chinos', label: 'Chinos' },
   { id: 'sale', label: 'Sale' }
];

const DEFAULT_TESTIMONIALS = [
   {
      id: 't1',
      name: 'Kaveesha P.',
      location: 'Colombo',
      item: 'Obsidian 320GSM Boxy Tee',
      quote: 'Clean drape and substantial cotton weight. Keeps its neckline shape even after weeks of wear.'
   },
   {
      id: 't2',
      name: 'Aryan F.',
      location: 'Kandy',
      item: 'Crimson Signature Hoodie',
      quote: 'Quick order flow and fast islandwide courier. The fleece weight and stitch finish are understated and sharp.'
   },
   {
      id: 't3',
      name: 'Dilantha S.',
      location: 'Anuradhapura',
      item: 'Atelier Camp Overshirt',
      quote: 'Visited the showroom near New Bus Stand, tried two sizes in five minutes, and walked out with the exact fit.'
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
   const [saleProducts, setSaleProducts] = useState([]);
   const [globalSettings, setGlobalSettings] = useState(null);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);

   const [selectedCategory, setSelectedCategory] = useState('all');
   const [sortBy, setSortBy] = useState('featured');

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

         const matchesSale = products.filter(
            (p) =>
               p.salePrice > 0 ||
               p.categories?.some((cat) => cat?.name?.toLowerCase() === 'sale') ||
               p.category?.name?.toLowerCase() === 'sale'
         );
         setSaleProducts(matchesSale);
      } catch {
         setError(true);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      loadStorefront();
   }, []);

   const showroomProducts = useMemo(() => {
      const filtered = allProducts.filter((product) => {
         if (selectedCategory === 'all') return true;
         if (selectedCategory === 'sale') {
            return (
               (product.salePrice > 0 && product.salePrice < product.price) ||
               product.categories?.some((cat) => cat?.name?.toLowerCase() === 'sale')
            );
         }

         const target = selectedCategory.toLowerCase();
         const inCategories = product.categories?.some(
            (cat) => cat?.name?.toLowerCase() === target || cat?.slug?.toLowerCase() === target
         );
         const inSingleCategory =
            product.category?.name?.toLowerCase() === target ||
            product.category?.slug?.toLowerCase() === target;

         return Boolean(inCategories || inSingleCategory);
      });

      const sorted = [...filtered].sort((a, b) => {
         const priceA = a.salePrice > 0 ? a.salePrice : a.price;
         const priceB = b.salePrice > 0 ? b.salePrice : b.price;
         switch (sortBy) {
            case 'price-low':
               return priceA - priceB;
            case 'price-high':
               return priceB - priceA;
            case 'newest':
               return new Date(b.createdAt) - new Date(a.createdAt);
            case 'featured':
            default:
               return (b.rating || 0) - (a.rating || 0);
         }
      });

      return sorted.slice(0, 8);
   }, [allProducts, selectedCategory, sortBy]);

   const testimonials = useMemo(() => {
      const liveReviews = allProducts
         .flatMap((p) =>
            (p.reviews || []).map((r) => ({
               id: r._id || `${p._id}-${r.name}`,
               name: r.name || 'Verified Client',
               location: 'Verified Buyer',
               item: p.name,
               quote: r.comment
            }))
         )
         .slice(0, 3);
      return liveReviews.length >= 3
         ? liveReviews
         : [...liveReviews, ...DEFAULT_TESTIMONIALS].slice(0, 3);
   }, [allProducts]);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white">
         <Meta
            title="Wear Your Confidence"
            description="Latest Smart — Contemporary minimal menswear showroom. Browse curated essentials, select your size, and order effortlessly."
         />

         {/* 1. INTERACTIVE 3D CLOTHING HERO (Preserved) */}
         <Suspense fallback={<HeroSkeleton />}>
            <Hero3DShowroom products={allProducts} />
         </Suspense>

         {/* 2. EDGE-TO-EDGE MINIMAL SHOWROOM TOOLBAR & ZERO-GAP GRID */}
         <section className="w-full">
            <div className="px-3 sm:px-5 py-3 border-b border-white/12 flex flex-wrap items-center justify-between gap-3">
               <div
                  role="tablist"
                  aria-label="Filter showroom by category"
                  className="flex items-center gap-1 overflow-x-auto no-scrollbar"
               >
                  {SHOWROOM_FILTERS.map((cat) => {
                     const active = selectedCategory === cat.id;
                     return (
                        <button
                           key={cat.id}
                           type="button"
                           role="tab"
                           aria-selected={active}
                           onClick={() => setSelectedCategory(cat.id)}
                           className={cn(
                              "relative px-3 py-1.5 text-xs font-medium tracking-wide whitespace-nowrap transition-colors",
                              active ? "text-white" : "text-white/45 hover:text-white/85"
                           )}
                        >
                           {cat.label}
                           {active && (
                              <Motion.span
                                 layoutId="homeShowroomUnderline"
                                 transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                 className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#D71920]"
                              />
                           )}
                        </button>
                     );
                  })}
               </div>

               <div className="flex items-center gap-3 ml-auto">
                  <div className="relative">
                     <label htmlFor="home-showroom-sort" className="visually-hidden">
                        Sort showroom products
                     </label>
                     <select
                        id="home-showroom-sort"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="h-8 bg-[#181818] border border-white/12 hover:border-white/30 pl-2.5 pr-7 text-[11px] font-medium text-white/85 appearance-none cursor-pointer focus:outline-none transition-colors"
                     >
                        <option value="featured">Featured</option>
                        <option value="newest">Newest</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                     </select>
                     <ChevronDown
                        size={12}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none"
                     />
                  </div>

                  <Link
                     to={selectedCategory === 'all' ? '/products' : `/products?category=${encodeURIComponent(selectedCategory)}`}
                     className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/70 hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                     View All <ArrowRight size={12} />
                  </Link>
               </div>
            </div>

            {error && !loading ? (
               <div className="p-10 border-b border-white/12 text-center space-y-3">
                  <p className="text-sm text-white/75">Unable to load showroom items right now.</p>
                  <button type="button" onClick={loadStorefront} className="btn-brand-outline">
                     <RefreshCw size={14} /> Retry
                  </button>
               </div>
            ) : loading ? (
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {[1, 2, 3, 4].map((i) => (
                     <div key={i} className="aspect-[3/4] bg-[#181818] animate-pulse" />
                  ))}
               </div>
            ) : showroomProducts.length > 0 ? (
               <Motion.div
                  layout
                  className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 bg-[#1C1C1C] [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0"
               >
                  <AnimatePresence mode="popLayout">
                     {showroomProducts.map((product) => (
                        <Motion.div
                           key={product._id}
                           layout
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           exit={{ opacity: 0 }}
                           transition={{ duration: 0.2 }}
                        >
                           <ProductCard product={product} />
                        </Motion.div>
                     ))}
                  </AnimatePresence>
               </Motion.div>
            ) : (
               <div className="p-10 border-b border-white/12 text-center space-y-3">
                  <p className="text-sm text-white/65">No pieces found in this category yet.</p>
                  <button
                     type="button"
                     onClick={() => setSelectedCategory('all')}
                     className="btn-brand-outline"
                  >
                     Show All Pieces
                  </button>
               </div>
            )}
         </section>

         {/* 3. EDGE-TO-EDGE SILHOUETTE STRIP */}
         <section className="w-full">
            <MotionReveal>
               <div className="px-3 sm:px-5 py-3 border-b border-white/12 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                     Categories
                  </h2>
                  <Link
                     to="/products"
                     className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/55 hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                     Catalog <ArrowRight size={12} />
                  </Link>
               </div>

               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {COLLECTION_CARDS.map((col) => (
                     <Link
                        key={col.slug}
                        to={`/products?category=${col.slug}`}
                        className="group flex flex-col bg-[#1C1C1C]"
                     >
                        <div className="aspect-[4/5] bg-[#161616] overflow-hidden">
                           <img
                              src={col.image}
                              alt={col.title}
                              loading="lazy"
                              width="600"
                              height="750"
                              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                           />
                        </div>
                        <div className="px-3 py-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                           <div className="min-w-0">
                              <h3 className="text-xs sm:text-[13px] font-medium text-white truncate">{col.title}</h3>
                              <p className="text-[11px] text-white/45 truncate">{col.subtitle}</p>
                           </div>
                           <ArrowRight
                              size={13}
                              className="text-white/40 group-hover:text-white group-hover:translate-x-0.5 transition-all duration-200 shrink-0"
                           />
                        </div>
                     </Link>
                  ))}
               </div>
            </MotionReveal>
         </section>

         {/* 4. FLUSH ARCHIVE / DELIVERY STRIP */}
         <section className="w-full border-b border-white/12 bg-[#181818]">
            <MotionReveal>
               <div className="px-3 sm:px-5 py-6 sm:py-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-2 max-w-2xl">
                     <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.18em] text-white/50">
                        <span className="w-1.5 h-1.5 bg-[#D71920]" aria-hidden="true" />
                        <span>{saleProducts.length > 0 ? 'Seasonal Archive' : 'Islandwide Shipping'}</span>
                     </div>
                     <h2 className="text-lg sm:text-2xl font-semibold tracking-tight text-white">
                        {saleProducts.length > 0
                           ? 'Heavyweight essentials with limited archive reductions.'
                           : 'Complimentary delivery islandwide on orders over LKR 10,000.'}
                     </h2>
                     {globalSettings?.timerEnabled && (
                        <div className="pt-1">
                           <CountdownTimer
                              endTime={globalSettings.timerEndTime}
                              message={globalSettings.timerMessage}
                           />
                        </div>
                     )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                     <Link
                        to={saleProducts.length > 0 ? '/products?category=sale' : '/products'}
                        className="btn-brand"
                     >
                        {saleProducts.length > 0 ? 'Shop Archive' : 'Shop Collection'}
                        <ArrowRight size={14} />
                     </Link>
                  </div>
               </div>
            </MotionReveal>
         </section>

         {/* 5. PHYSICAL SHOWROOM & LOCATIONS */}
         <MotionReveal>
            <ShowroomSection />
         </MotionReveal>

         {/* 6. EDGE-TO-EDGE CLIENT NOTES */}
         <section className="w-full border-t border-white/12">
            <MotionReveal>
               <div className="px-3 sm:px-5 py-3 border-b border-white/12 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                     Client Feedback
                  </h2>
                  <p className="text-[11px] text-white/45">4.9 / 5 verified orders</p>
               </div>

               <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-white/12 bg-[#1C1C1C]">
                  {testimonials.map((t) => (
                     <blockquote key={t.id} className="px-3 sm:px-5 py-5 flex flex-col justify-between gap-5">
                        <p className="text-xs sm:text-sm text-white/80 leading-relaxed">
                           “{t.quote}”
                        </p>

                        <footer className="flex items-center justify-between gap-2 text-[11px]">
                           <span className="font-medium text-white">
                              {t.name} <span className="text-white/40">· {t.location}</span>
                           </span>
                           <span className="text-white/45 truncate max-w-[160px]">
                              {t.item}
                           </span>
                        </footer>
                     </blockquote>
                  ))}
               </div>
            </MotionReveal>
         </section>
      </div>
   );
}
