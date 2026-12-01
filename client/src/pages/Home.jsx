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
   { id: 'all', label: 'All Pieces' },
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

         {/* 2. INTERACTIVE MINIMAL SHOWROOM GRID */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
            <MotionReveal>
               <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
                  <div>
                     <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45 mb-2">
                        Showroom
                     </p>
                     <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                        Selected Pieces
                     </h2>
                  </div>

                  <div className="flex items-center gap-6">
                     <span className="text-xs text-white/45 hidden sm:inline">
                        {loading ? 'Loading...' : `${showroomProducts.length} of ${allProducts.length} styles`}
                     </span>
                     <Link
                        to="/products"
                        className="text-xs font-semibold uppercase tracking-[0.16em] text-white/80 hover:text-white inline-flex items-center gap-2 py-2 transition-colors group"
                     >
                        Full Catalog
                        <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-1" />
                     </Link>
                  </div>
               </div>

               {/* Clean Inline Category & Sort Bar */}
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 py-5 border-b border-white/10">
                  <div
                     role="tablist"
                     aria-label="Filter showroom by category"
                     className="flex items-center gap-1 overflow-x-auto no-scrollbar -mx-4 px-4 md:mx-0 md:px-0"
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
                                 "relative px-3.5 py-2 text-xs font-medium tracking-wide whitespace-nowrap transition-colors",
                                 active ? "text-white" : "text-white/50 hover:text-white/85"
                              )}
                           >
                              {cat.label}
                              {active && (
                                 <Motion.span
                                    layoutId="homeShowroomUnderline"
                                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                    className="absolute inset-x-3.5 bottom-0 h-[2px] bg-[#D71920]"
                                 />
                              )}
                           </button>
                        );
                     })}
                  </div>

                  <div className="relative self-start md:self-auto shrink-0">
                     <label htmlFor="home-showroom-sort" className="visually-hidden">
                        Sort showroom products
                     </label>
                     <select
                        id="home-showroom-sort"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="min-h-[38px] bg-[#181818] border border-white/10 hover:border-white/25 pl-3.5 pr-9 text-xs font-medium text-white/85 appearance-none cursor-pointer focus:outline-none focus:border-white/40 transition-colors"
                     >
                        <option value="featured">Sort: Featured</option>
                        <option value="newest">Sort: Newest</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                     </select>
                     <ChevronDown
                        size={14}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none"
                     />
                  </div>
               </div>
            </MotionReveal>

            {/* Showroom Grid */}
            <div className="pt-8 sm:pt-10">
               {error && !loading ? (
                  <div className="bg-[#181818] border border-white/10 p-10 text-center space-y-4">
                     <p className="text-sm font-medium text-white/80">
                        Unable to load showroom items right now.
                     </p>
                     <button type="button" onClick={loadStorefront} className="btn-brand-outline">
                        <RefreshCw size={14} /> Retry
                     </button>
                  </div>
               ) : loading ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8">
                     {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="space-y-4">
                           <div className="aspect-[3/4] bg-[#181818] border border-white/10 animate-pulse" />
                           <div className="h-4 w-2/3 bg-[#181818] animate-pulse" />
                        </div>
                     ))}
                  </div>
               ) : showroomProducts.length > 0 ? (
                  <Motion.div
                     layout
                     className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-8"
                  >
                     <AnimatePresence mode="popLayout">
                        {showroomProducts.map((product) => (
                           <Motion.div
                              key={product._id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.98 }}
                              transition={{ duration: 0.25, ease: 'easeOut' }}
                           >
                              <ProductCard product={product} />
                           </Motion.div>
                        ))}
                     </AnimatePresence>
                  </Motion.div>
               ) : (
                  <div className="bg-[#181818] border border-white/10 p-12 text-center space-y-4">
                     <p className="text-sm text-white/70">No pieces found in this category yet.</p>
                     <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className="btn-brand-outline"
                     >
                        Show All Pieces
                     </button>
                  </div>
               )}

               {!loading && !error && allProducts.length > 0 && (
                  <div className="mt-10 sm:mt-12 flex justify-center">
                     <Link
                        to={selectedCategory === 'all' ? '/products' : `/products?category=${encodeURIComponent(selectedCategory)}`}
                        className="inline-flex items-center gap-2.5 px-7 min-h-[46px] border border-white/15 hover:border-white hover:bg-white hover:text-[#1C1C1C] text-xs font-semibold uppercase tracking-[0.18em] text-white transition-colors duration-200 group"
                     >
                        Explore Full Collection
                        <ArrowRight size={14} className="transition-transform duration-200 group-hover:translate-x-1" />
                     </Link>
                  </div>
               )}
            </div>
         </section>

         {/* 3. MINIMAL SILHOUETTE INDEX (NO GRADIENTS) */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-14 sm:py-20 border-t border-white/10">
            <MotionReveal>
               <div className="flex items-end justify-between mb-8 gap-4">
                  <div>
                     <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45 mb-2">
                        Departments
                     </p>
                     <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                        Browse by Category
                     </h2>
                  </div>
               </div>

               <div className="grid grid-cols-2 lg:grid-cols-4 border border-white/10 divide-y sm:divide-y-0 sm:divide-x divide-white/10 bg-[#181818]">
                  {COLLECTION_CARDS.map((col) => (
                     <Link
                        key={col.slug}
                        to={`/products?category=${col.slug}`}
                        className="group flex flex-col justify-between transition-colors hover:bg-[#1E1E1E]"
                     >
                        <div className="aspect-[4/5] bg-[#141414] border-b border-white/10 overflow-hidden">
                           <img
                              src={col.image}
                              alt={col.title}
                              loading="lazy"
                              width="600"
                              height="750"
                              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                           />
                        </div>
                        <div className="p-4 sm:p-5 flex items-center justify-between gap-3">
                           <div>
                              <h3 className="text-sm font-semibold text-white">{col.title}</h3>
                              <p className="text-[11px] text-white/45 mt-0.5">{col.subtitle}</p>
                           </div>
                           <ArrowRight
                              size={15}
                              className="text-white/40 group-hover:text-white group-hover:translate-x-1 transition-all duration-200 shrink-0"
                           />
                        </div>
                     </Link>
                  ))}
               </div>
            </MotionReveal>
         </section>

         {/* 4. MINIMAL EDITORIAL NOTE / SEASONAL OFFER */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
            <MotionReveal>
               <div className="bg-[#181818] border border-white/10 p-8 sm:p-14 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
                  <div className="space-y-4 max-w-xl">
                     <div className="flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-white/55">
                        <span className="w-1.5 h-1.5 bg-[#D71920]" aria-hidden="true" />
                        <span>{saleProducts.length > 0 ? 'Archive Pricing' : 'Complimentary Shipping'}</span>
                     </div>
                     <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
                        {saleProducts.length > 0
                           ? 'Refined daily silhouettes with seasonal archive reductions.'
                           : 'Considered essentials. Delivered free over LKR 10,000.'}
                     </h2>
                     <p className="text-sm text-white/55 leading-relaxed">
                        Heavyweight combed cotton, relaxed tailoring, Cash on Delivery across Sri Lanka, and 3-installment flexibility with Koko Pay.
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
                     <Link
                        to={saleProducts.length > 0 ? '/products?category=sale' : '/products'}
                        className="btn-brand"
                     >
                        {saleProducts.length > 0 ? 'Shop Sale Pieces' : 'Shop Collection'}
                        <ArrowRight size={15} />
                     </Link>
                     <Link to="/products" className="btn-brand-outline">
                        Browse All
                     </Link>
                  </div>
               </div>
            </MotionReveal>
         </section>

         {/* 5. PHYSICAL SHOWROOM & LOCATIONS */}
         <MotionReveal>
            <ShowroomSection />
         </MotionReveal>

         {/* 6. CLIENT NOTES */}
         <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 border-t border-white/10">
            <MotionReveal>
               <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                  <div>
                     <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/45 mb-2">
                        Client Feedback
                     </p>
                     <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                        Worn Daily
                     </h2>
                  </div>
                  <p className="text-xs text-white/45">4.9 / 5 average across verified orders</p>
               </div>

               <div className="grid grid-cols-1 md:grid-cols-3 border border-white/10 divide-y md:divide-y-0 md:divide-x divide-white/10 bg-[#181818]">
                  {testimonials.map((t) => (
                     <blockquote key={t.id} className="p-7 sm:p-8 flex flex-col justify-between gap-8">
                        <p className="text-sm text-white/80 leading-relaxed font-normal">
                           “{t.quote}”
                        </p>

                        <footer className="pt-5 border-t border-white/10 flex items-center justify-between gap-3 text-xs">
                           <div>
                              <p className="font-semibold text-white">{t.name}</p>
                              <p className="text-white/40 mt-0.5">{t.location}</p>
                           </div>
                           <span className="text-[11px] text-white/45 text-right line-clamp-1 max-w-[160px]">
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
