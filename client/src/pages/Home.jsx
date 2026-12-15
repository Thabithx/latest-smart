import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, ChevronDown, RefreshCw, MessageSquareQuote, Quote, Star } from 'lucide-react';
import Meta, { HOME_TITLE, HOME_DESCRIPTION } from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
import { ShowroomSection } from '../components/ShowroomSection';
import { MotionReveal } from '../components/ui/MotionReveal';
import { HeroEditorialShowcase } from '../components/hero/HeroEditorialShowcase';
import api from '../services/api';
import { cn } from '../utils/cn';
import { productMatchesCategory } from '../utils/categories';

const COLLECTION_CARDS = [
   {
      title: 'T-Shirts',
      subtitle: 'Textured Knit Polo Tees',
      slug: 't-shirts',
      image: '/images/categories/striped-polo.webp?v=4',
      imgW: 538,
      imgH: 660
   },
   {
      title: 'Shirts',
      subtitle: 'Tailored Pinstripes & Twill',
      slug: 'shirts',
      image: '/images/categories/pinstripe-shirt.webp?v=4',
      imgW: 527,
      imgH: 660
   },
   {
      title: 'Jackets',
      subtitle: 'Varsity & Bombers',
      slug: 'jackets',
      image: '/images/categories/varsity-jacket.webp?v=4',
      imgW: 599,
      imgH: 660
   },
   {
      title: 'Outerwear',
      subtitle: 'Hooded Shell Jackets',
      slug: 'hoodies',
      image: '/images/categories/hooded-jacket.webp?v=5',
      imgW: 640,
      imgH: 747
   },
   {
      title: 'Denims',
      subtitle: 'Wide-Cut Vintage Wash',
      slug: 'denims',
      image: '/images/categories/wide-denims.webp?v=4',
      imgW: 354,
      imgH: 660
   },
   {
      title: 'Trousers',
      subtitle: 'Relaxed Tailored Chinos',
      slug: 'trousers',
      image: '/images/categories/white-trousers.webp?v=4',
      imgW: 343,
      imgH: 660
   }
];

const SHOWROOM_FILTERS = [
   { id: 'all', label: 'All' },
   { id: 't-shirts', label: 'T-Shirts' },
   { id: 'shirts', label: 'Shirts' },
   { id: 'denims', label: 'Denims' },
   { id: 'hoodies', label: 'Hoodies' },
   { id: 'jackets', label: 'Jackets' },
   { id: 'trousers', label: 'Trousers' }
];

const DEFAULT_TESTIMONIALS = [
   {
      id: 't1',
      name: 'Kavindu R.',
      location: 'Anuradhapura',
      item: 'Monaco Stripe Polo',
      quote: 'Bro the quality on this polo is honestly supiri. Heavy fabric, clean drape, and the collar sits proper sharp, instant drip without trying too hard.'
   },
   {
      id: 't2',
      name: 'Shenal M.',
      location: 'Anuradhapura',
      item: 'LA Varsity Bomber',
      quote: 'Straight fire machan. Ordered online and got it next day itself, the boxy cut and embroidery look way cleaner in real life than in the pics.'
   },
   {
      id: 't3',
      name: 'Tharindu D.',
      location: 'Anuradhapura',
      item: 'Tailored Pinstripe Shirt',
      quote: 'Walked into the shop near New Bus Stand just to browse and ended up copping two full fits. Proper drip and supiri vibe for the price.'
   }
];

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
      const onSwrUpdate = (ev) => {
         if (ev?.detail?.url === '/products?limit=1000' && Array.isArray(ev?.detail?.data?.data)) {
            setAllProducts(ev.detail.data.data);
         }
      };
      window.addEventListener('ls:api-updated', onSwrUpdate);
      return () => window.removeEventListener('ls:api-updated', onSwrUpdate);
   }, []);

   const showroomProducts = useMemo(() => {
      const filtered = selectedCategory === 'all'
         ? allProducts
         : allProducts.filter((product) => productMatchesCategory(product, selectedCategory));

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

   const categoryCounts = useMemo(() => {
      const counts = {};
      COLLECTION_CARDS.forEach((col) => {
         counts[col.slug] = allProducts.filter((p) => productMatchesCategory(p, col.slug)).length;
      });
      return counts;
   }, [allProducts]);

   const testimonials = useMemo(() => {
      const liveReviews = allProducts
         .flatMap((p) =>
            (p.reviews || []).map((r) => ({
               id: r._id || `${p._id}-${r.name}`,
               name: r.name || 'Verified Buyer',
               location: 'Verified Customer',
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
      <div className="min-h-screen text-[var(--ls-ink)]">
         <Meta
            title={HOME_TITLE}
            description={HOME_DESCRIPTION}
         />

         {/* 1. INTERACTIVE EDITORIAL CLOTHING HERO */}
         <HeroEditorialShowcase products={allProducts} />

         {/* GLASS-SEPARATED STOREFRONT SECTIONS */}
         <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 pt-6 pb-12 sm:py-10 space-y-8 sm:space-y-12">
            {/* 2. LATEST COLLECTION GRID */}
         <Motion.section
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.45 }}
            className="ls-glass-section rounded-none overflow-hidden"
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
                        <option value="name-asc">Name: A to Z</option>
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
                     <div key={i} className="aspect-[4/5] bg-[#181818] animate-pulse" />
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
                           <ProductCard product={product} priority={idx < 4} />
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

            {/* 3. PHYSICAL STORE WALKTHROUGH */}
            <MotionReveal>
               <ShowroomSection products={allProducts} />
            </MotionReveal>

            {/* 4. SHOP BY CATEGORY GRID */}
            <section className="ls-glass-section rounded-none overflow-hidden">
               <MotionReveal>
                  <div className="px-4 sm:px-6 py-4 border-b border-white/12 flex items-center justify-between">
                     <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-white/85">
                        Categories
                     </h2>
                     <Link
                        to="/products"
                        className="text-[11px] font-medium uppercase tracking-[0.16em] text-white/60 hover:text-white inline-flex items-center gap-1 transition-colors"
                     >
                        Shop All <ArrowRight size={12} />
                     </Link>
                  </div>

                  <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                     {COLLECTION_CARDS.map((col, idx) => {
                        const count = categoryCounts[col.slug] || 0;
                        return (
                           <Motion.div
                              key={col.slug}
                              initial={{ opacity: 0, y: 14 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              viewport={{ once: true, amount: 0.12 }}
                              transition={{ duration: 0.35, delay: idx * 0.05 }}
                           >
                              <Link
                                 to={count > 0 ? `/products?category=${col.slug}` : '/products'}
                                 className="group flex flex-col bg-transparent h-full"
                              >
                                 <div className="relative aspect-[4/5] bg-transparent overflow-hidden p-4 sm:p-6 flex items-center justify-center">
                                    <img
                                       src={col.image}
                                       alt={`${col.title}, ${col.subtitle} at Latest Smart`}
                                       loading="lazy"
                                       decoding="async"
                                       width={col.imgW}
                                       height={col.imgH}
                                       draggable={false}
                                       className="w-full h-full object-contain object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
                                    />
                                    {count > 0 && (
                                       <span data-on-photo="true" className="ls-keep-dark ls-keep-white absolute top-2.5 left-2.5 px-2 py-0.5 bg-[#141414]/85 border border-white/20 text-[10px] font-semibold uppercase tracking-wider text-white">
                                          {count} Items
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

                     {/* Wide archive card balances the 6-category grid (2 + 2 + 2 on mobile, 4 + 2 on desktop) */}
                     <Motion.div
                        key="all-collection"
                        initial={{ opacity: 0, y: 14 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.12 }}
                        transition={{ duration: 0.35, delay: 0.3 }}
                        className="col-span-2 !border-r-0"
                     >
                        <Link
                           to="/products"
                           className="group flex flex-col bg-[#1C1C1C] h-full"
                        >
                           <div className="relative aspect-[16/9] lg:aspect-auto lg:flex-1 bg-[#161616] overflow-hidden p-5 sm:p-7 flex flex-col justify-between">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">
                                 Full Archive
                              </span>
                              <div className="space-y-2">
                                 <p
                                    className="text-3xl sm:text-4xl lg:text-5xl font-normal uppercase tracking-[-0.02em] leading-[0.9] text-white"
                                    style={{ fontFamily: "'Anton', 'Impact', sans-serif" }}
                                 >
                                    EVERY
                                    <br />
                                    PIECE.
                                 </p>
                                 <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#D71920] group-hover:translate-x-1 transition-transform">
                                    Explore All
                                    <ArrowRight size={13} />
                                 </span>
                              </div>
                              {allProducts.length > 0 && (
                                 <span className="self-start px-2 py-0.5 border border-white/15 text-[10px] font-semibold uppercase tracking-wider text-white/75">
                                    {allProducts.length} Items
                                 </span>
                              )}
                           </div>
                           <div className="px-3 py-2.5 border-t border-white/10 flex items-center justify-between gap-2 group-hover:bg-[#191919] transition-colors">
                              <div className="min-w-0">
                                 <h3 className="text-xs sm:text-[13px] font-medium text-white truncate">View All</h3>
                                 <p className="text-[11px] text-white/45 truncate">Complete Storefront</p>
                              </div>
                              <ArrowRight
                                 size={13}
                                 className="text-white/40 group-hover:text-[#D71920] group-hover:translate-x-1 transition-all duration-200 shrink-0"
                              />
                           </div>
                        </Link>
                     </Motion.div>
                  </div>
               </MotionReveal>
            </section>

            {/* 5. CUSTOMER REVIEWS */}
            <section className="ls-glass-section rounded-none overflow-hidden border-b-2 border-b-[#E53935]">
               <MotionReveal>
                  <div className="px-4 sm:px-6 py-5 border-b border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#191919]/40 backdrop-blur-[2px]">
                     <div className="flex items-center gap-3">
                        <span className="w-8 h-8 border border-white/15 bg-[#161616] flex items-center justify-center text-[#D71920]">
                           <MessageSquareQuote size={16} strokeWidth={1.8} />
                        </span>
                        <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.2em] text-white">
                           Customer Reviews
                        </h2>
                     </div>
                     <p className="text-xs font-medium text-white/75 flex items-center gap-1.5">
                        <Star size={12} className="text-[#D71920] fill-[#D71920]" />
                        <span>4.9 / 5 Average · Anuradhapura Store</span>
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

            {/* 6. ABOUT THE STORE (also what search engines read to understand who we are) */}
            <section className="ls-glass-section rounded-none overflow-hidden" aria-labelledby="ls-about-heading">
               <MotionReveal>
                  <div className="px-5 sm:px-10 py-10 sm:py-14 max-w-4xl">
                     <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D71920]">
                        Latest Smart · Anuradhapura
                     </p>
                     <h2 id="ls-about-heading" className="mt-3 text-xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
                        Men&apos;s Clothing in Anuradhapura, Sri Lanka
                     </h2>
                     <p className="mt-4 text-sm sm:text-base leading-relaxed text-white/70">
                        Latest Smart is a menswear and fashion store in Anuradhapura, curating smart shirts, T-shirts,
                        denims, trousers and jackets for the modern Sri Lankan man. Visit our two-floor showroom at the
                        New Bus Stand, or shop our clothing online with island-wide delivery to Colombo, Kandy,
                        Kurunegala, Jaffna, Galle and every town in Sri Lanka.
                     </p>
                  </div>
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-white/12 divide-y sm:divide-y-0 sm:divide-x divide-white/12">
                     {[
                        { t: 'The Showroom', d: 'New Bus Stand, near BOC Bank, Anuradhapura. Open Monday to Saturday, 9:30 AM to 7:30 PM.' },
                        { t: 'Island-wide Delivery', d: 'Delivered in 1 to 3 business days. Free on orders above LKR 10,000.' },
                        { t: 'Easy Exchanges', d: 'Need another size? Exchange within 7 days of delivery.' },
                        { t: 'Secure Checkout', d: 'Pay securely by card, bank account or LankaQR with PayHere.' }
                     ].map((f) => (
                        <div key={f.t} className="px-5 sm:px-8 py-6 bg-[#161616]/60">
                           <dt className="text-[11px] font-bold uppercase tracking-[0.2em] text-white">{f.t}</dt>
                           <dd className="mt-2 text-xs sm:text-[13px] leading-relaxed text-white/60">{f.d}</dd>
                        </div>
                     ))}
                  </dl>
               </MotionReveal>
            </section>
         </div>
      </div>
   );
}
