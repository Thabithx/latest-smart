import React, { useState, useEffect, useMemo, Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronDown, RefreshCw, MessageSquareQuote, Quote, Sparkles, Star } from 'lucide-react';
import Meta from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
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
      subtitle: 'Tailored Pinstripes & Twill',
      slug: 'shirts',
      image: '/images/products/shirt-pinstripe-front.jpg'
   },
   {
      title: 'Hoodies',
      subtitle: 'Brushed Fleece',
      slug: 'hoodies',
      image: '/images/products/hoodie-crimson.jpg'
   },
   {
      title: 'Jackets',
      subtitle: 'Varsity & Bombers',
      slug: 'jackets',
      image: '/images/products/jacket-la-front.jpg'
   }
];

const SHOWROOM_FILTERS = [
   { id: 'all', label: 'All' },
   { id: 't-shirts', label: 'T-Shirts' },
   { id: 'shirts', label: 'Shirts' },
   { id: 'hoodies', label: 'Hoodies' },
   { id: 'jackets', label: 'Jackets' },
   { id: 'premium polos', label: 'Polos' },
   { id: 'premium chinos', label: 'Chinos' }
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
      quote: 'Tried the fleece heavyweight fit inside the showroom. The drape and stitch finish are sharp and understated.'
   },
   {
      id: 't3',
      name: 'Dilantha S.',
      location: 'Anuradhapura',
      item: 'Atelier Camp Overshirt',
      quote: 'Visited the showroom near New Bus Stand, explored the upper polo vault, and found the exact fit in minutes.'
   }
];

function HeroSkeleton() {
   return (
      <div className="w-full min-h-[84dvh] md:min-h-[88dvh] bg-[#141414] flex flex-col items-center justify-center px-6 border-b border-white/12">
         <p className="font-black uppercase tracking-tighter text-white/15 text-[clamp(3.8rem,15vw,14rem)] text-center leading-none">
            Own your moment.
         </p>
      </div>
   );
}

export function Home() {
   const [allProducts, setAllProducts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);

   const [selectedCategory, setSelectedCategory] = useState('all');
   const [sortBy, setSortBy] = useState('featured');
   const [activeNoteIdx, setActiveNoteIdx] = useState(0);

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
   }, []);

   const showroomProducts = useMemo(() => {
      const filtered = allProducts.filter((product) => {
         if (selectedCategory === 'all') return true;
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
         switch (sortBy) {
            case 'name-asc':
               return (a.name || '').localeCompare(b.name || '');
            case 'newest':
               return new Date(b.createdAt) - new Date(a.createdAt);
            case 'featured':
            default:
               return (b.rating || 0) - (a.rating || 0) || new Date(b.createdAt) - new Date(a.createdAt);
         }
      });

      return sorted.slice(0, 12);
   }, [allProducts, selectedCategory, sortBy]);

   const testimonials = useMemo(() => {
      const liveReviews = allProducts
         .flatMap((p) =>
            (p.reviews || []).map((r) => ({
               id: r._id || `${p._id}-${r.name}`,
               name: r.name || 'Verified Visitor',
               location: 'Showroom Client',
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
            title="OWN YOUR MOMENT"
            description="Latest Smart — OWN YOUR MOMENT. Interactive digital & physical menswear flagship in Anuradhapura & online across Sri Lanka."
         />

         {/* 1. INTERACTIVE 3D CLOTHING SHOWROOM HERO */}
         <Suspense fallback={<HeroSkeleton />}>
            <Hero3DShowroom products={allProducts} />
         </Suspense>

         {/* INTERACTIVE MOTTO & QUICK DROP BAR */}
         <Motion.section
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.4 }}
            className="w-full bg-[#151515] border-b border-white/12 px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
         >
            <div className="flex items-center gap-2.5">
               <span className="w-2 h-2 rounded-full bg-[#D71920] animate-pulse shrink-0" />
               <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-white">
                  Latest Smart · <span className="text-[#D71920]">OWN YOUR MOMENT</span>
               </p>
            </div>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar text-[10px] font-semibold uppercase tracking-[0.16em]">
               <button
                  type="button"
                  onClick={() => setSelectedCategory('shirts')}
                  className="px-2.5 py-1 border border-white/12 bg-[#1C1C1C] hover:bg-white hover:text-[#1C1C1C] text-white/80 transition-colors whitespace-nowrap"
               >
                  New Shirts
               </button>
               <button
                  type="button"
                  onClick={() => setSelectedCategory('jackets')}
                  className="px-2.5 py-1 border border-white/12 bg-[#1C1C1C] hover:bg-white hover:text-[#1C1C1C] text-white/80 transition-colors whitespace-nowrap"
               >
                  Varsity &amp; Outerwear
               </button>
               <button
                  type="button"
                  onClick={() => setSelectedCategory('premium polos')}
                  className="px-2.5 py-1 border border-white/12 bg-[#1C1C1C] hover:bg-white hover:text-[#1C1C1C] text-white/80 transition-colors whitespace-nowrap"
               >
                  Knit Polos
               </button>
               <Link
                  to="/#showroom"
                  className="px-2.5 py-1 border border-[#D71920]/60 text-[#D71920] hover:bg-[#D71920] hover:text-white transition-colors whitespace-nowrap inline-flex items-center gap-1"
               >
                  <Sparkles size={10} /> Flagship Tour
               </Link>
            </div>
         </Motion.section>

         {/* 2. EDGE-TO-EDGE COLLECTION SHOWROOM GRID */}
         <Motion.section
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45 }}
            className="w-full"
         >
            <div className="px-3 sm:px-5 py-3 border-b border-white/12 flex flex-wrap items-center justify-between gap-3">
               <div
                  role="tablist"
                  aria-label="Filter collection by category"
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
                        <option value="name-asc">Name: A – Z</option>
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
                     All Pieces <ArrowRight size={12} />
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
                     {showroomProducts.map((product, idx) => (
                        <Motion.div
                           key={product._id}
                           layout
                           initial={{ opacity: 0, y: 14 }}
                           whileInView={{ opacity: 1, y: 0 }}
                           viewport={{ once: true, amount: 0.05 }}
                           exit={{ opacity: 0 }}
                           transition={{ duration: 0.28, delay: Math.min(idx * 0.035, 0.24) }}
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
         </Motion.section>

         {/* 3. INTERACTIVE PHYSICAL SHOWROOM WALKTHROUGH */}
         <MotionReveal>
            <ShowroomSection products={allProducts} />
         </MotionReveal>

         {/* 4. EDGE-TO-EDGE SILHOUETTE INDEX */}
         <section className="w-full">
            <MotionReveal>
               <div className="px-3 sm:px-5 py-3 border-t border-b border-white/12 flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                     Silhouettes
                  </h2>
                  <Link
                     to="/products"
                     className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/55 hover:text-white inline-flex items-center gap-1 transition-colors"
                  >
                     Explore All <ArrowRight size={12} />
                  </Link>
               </div>

               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {COLLECTION_CARDS.map((col, idx) => {
                     const count = allProducts.filter((p) =>
                        p.categories?.some((c) => c?.slug === col.slug || c?.name?.toLowerCase() === col.title.toLowerCase()) ||
                        p.category?.slug === col.slug
                     ).length;
                     return (
                        <Motion.div
                           key={col.slug}
                           initial={{ opacity: 0, y: 14 }}
                           whileInView={{ opacity: 1, y: 0 }}
                           viewport={{ once: true, amount: 0.12 }}
                           transition={{ duration: 0.35, delay: idx * 0.06 }}
                        >
                           <Link
                              to={`/products?category=${col.slug}`}
                              className="group flex flex-col bg-[#1C1C1C] h-full"
                           >
                              <div className="relative aspect-[4/5] bg-[#161616] overflow-hidden">
                                 <img
                                    src={col.image}
                                    alt={col.title}
                                    loading="lazy"
                                    width="600"
                                    height="750"
                                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                                 />
                                 {count > 0 && (
                                    <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#161616]/85 border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-white/85">
                                       {count} Pieces
                                    </span>
                                 )}
                              </div>
                              <div className="px-3 py-2.5 border-t border-white/10 flex items-center justify-between gap-2 group-hover:bg-[#191919] transition-colors">
                                 <div className="min-w-0">
                                    <h3 className="text-xs sm:text-[13px] font-medium text-white truncate">{col.title}</h3>
                                    <p className="text-[11px] text-white/45 truncate">{col.subtitle}</p>
                                 </div>
                                 <ArrowRight
                                    size={13}
                                    className="text-white/40 group-hover:text-[#D71920] group-hover:translate-x-1 transition-all duration-200 shrink-0"
                                 />
                              </div>
                           </Link>
                        </Motion.div>
                     );
                  })}
               </div>
            </MotionReveal>
         </section>

         {/* 5. HIGHLIGHTED VISITOR NOTES */}
         <section className="w-full border-t border-white/15 border-b-2 border-b-[#D71920] bg-[#161616] mb-12 sm:mb-16">
            <MotionReveal>
               <div className="px-4 sm:px-6 py-5 border-b border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#191919]">
                  <div className="flex items-center gap-3">
                     <span className="w-8 h-8 border border-white/15 bg-[#161616] flex items-center justify-center text-[#D71920]">
                        <MessageSquareQuote size={16} strokeWidth={1.8} />
                     </span>
                     <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-white">
                        Visitor Notes
                     </h2>
                  </div>
                  <p className="text-xs font-medium text-white/75 flex items-center gap-1.5">
                     <Star size={12} className="text-[#D71920] fill-[#D71920]" />
                     <span>4.9 / 5 Average · Anuradhapura Flagship Showroom</span>
                  </p>
               </div>

               <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-0 divide-y md:divide-y-0 md:divide-x divide-white/15">
                  {testimonials.map((t, idx) => {
                     const isHighlighted = activeNoteIdx === idx;
                     return (
                        <Motion.blockquote
                           key={t.id}
                           onClick={() => setActiveNoteIdx(idx)}
                           initial={{ opacity: 0, y: 12 }}
                           whileInView={{ opacity: 1, y: 0 }}
                           viewport={{ once: true, amount: 0.15 }}
                           transition={{ duration: 0.35, delay: idx * 0.08 }}
                           className={cn(
                              "p-6 sm:p-8 flex flex-col justify-between gap-6 cursor-pointer transition-colors relative",
                              isHighlighted ? "bg-[#1D1D1D]" : "bg-[#161616] hover:bg-[#1B1B1B]"
                           )}
                        >
                           <div className="space-y-3">
                              <div className="flex items-center justify-between">
                                 <Quote size={16} className={isHighlighted ? "text-[#D71920]" : "text-[#D71920]/70"} />
                                 <div className="flex items-center gap-0.5 text-[#D71920]">
                                    {[1, 2, 3, 4, 5].map((s) => (
                                       <Star key={s} size={10} fill="currentColor" />
                                    ))}
                                 </div>
                              </div>
                              <p className="text-sm sm:text-base font-medium text-white/95 leading-relaxed">
                                 “{t.quote}”
                              </p>
                           </div>

                           <footer className="pt-4 border-t border-white/12 flex items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-white">
                                 {t.name} <span className="text-white/50 font-normal">· {t.location}</span>
                              </span>
                              <span className="text-white/65 font-medium truncate max-w-[170px]">
                                 {t.item}
                              </span>
                           </footer>
                        </Motion.blockquote>
                     );
                  })}
               </div>
            </MotionReveal>
         </section>
      </div>
   );
}
