import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, RefreshCw, Star, ShieldCheck } from 'lucide-react';
import Meta from '../components/ui/Meta';
import { ProductCard } from '../components/ui/ProductCard';
import { ShowroomSection } from '../components/ShowroomSection';
import CountdownTimer from '../components/ui/CountdownTimer';
import heroDesktop from '../assets/hero_new.jpg';
import heroMobile from '../assets/hero_mobile.png';
import api from '../services/api';
import { cn } from '../utils/cn';

export function Home() {
   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [globalSettings, setGlobalSettings] = useState(null);
   const [selectedTab, setSelectedTab] = useState('all');
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);

   const loadStorefront = async () => {
      setLoading(true);
      setError(false);
      try {
         const [productsRes, categoriesRes, settingsRes] = await Promise.all([
            api.get('/products?limit=1000'),
            api.get('/categories'),
            api.get('/settings').catch(() => ({ data: { data: null } }))
         ]);

         setProducts(productsRes.data?.data || []);
         setCategories(categoriesRes.data?.data || []);
         setGlobalSettings(settingsRes.data?.data || null);
      } catch {
         setError(true);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      loadStorefront();
   }, []);

   const saleProducts = useMemo(
      () => products.filter((p) => p.salePrice > 0 && p.salePrice < p.price),
      [products]
   );

   const displayedProducts = useMemo(() => {
      if (selectedTab === 'all') return products.slice(0, 8);
      if (selectedTab === 'sale') return saleProducts.slice(0, 8);
      return products.filter((p) =>
         p.categories?.some((c) => c._id === selectedTab || c === selectedTab) ||
         p.category?._id === selectedTab ||
         p.category === selectedTab
      ).slice(0, 8);
   }, [products, saleProducts, selectedTab]);

   // Only render real reviews present in the database
   const verifiedReviews = useMemo(() => {
      return products
         .flatMap((p) =>
            (p.reviews || []).map((r) => ({
               id: r._id || `${p._id}-${r.name}-${r.createdAt}`,
               name: r.name,
               rating: r.rating,
               comment: r.comment,
               productId: p._id,
               productName: p.name
            }))
         )
         .slice(0, 3);
   }, [products]);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white">
         <Meta
            title="Latest Smart | Contemporary Clothing Store"
            description="Shop Latest Smart for contemporary menswear, footwear, and everyday essentials. Online delivery across Sri Lanka or visit our Anuradhapura showroom."
         />

         {/* 1. COMPACT BOXED HERO */}
         <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 border border-white/15 bg-[#161616]">
               <div className="lg:col-span-6 p-6 sm:p-10 lg:p-12 flex flex-col justify-between gap-8 border-b lg:border-b-0 lg:border-r border-white/15">
                  <div className="space-y-4">
                     <div className="inline-flex items-center gap-2 border border-white/15 bg-[#1C1C1C] px-3 py-1">
                        <span className="w-1.5 h-1.5 bg-[#E53935]" aria-hidden="true" />
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">
                           Online &amp; In-Store Collection
                        </span>
                     </div>

                     <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-[1.1]">
                        Minimal clothing, built for daily wear.
                     </h1>

                     <p className="text-sm text-white/65 leading-relaxed max-w-md">
                        Clean silhouettes, dependable fabrics, and direct checkout with PayHere, Koko installments, or Cash on Delivery.
                     </p>
                  </div>

                  <div className="space-y-5">
                     <div className="flex flex-col sm:flex-row gap-3">
                        <Link to="/products" className="btn-brand">
                           Shop All Products <ArrowRight size={15} />
                        </Link>
                        <a href="#showroom" className="btn-brand-outline">
                           Visit Showroom
                        </a>
                     </div>

                     {categories.length > 0 && (
                        <div className="pt-4 border-t border-white/10 flex flex-wrap gap-2">
                           {categories.slice(0, 6).map((cat) => (
                              <Link
                                 key={cat._id}
                                 to={`/products?category=${encodeURIComponent(cat.name.toLowerCase())}`}
                                 className="px-3 py-1.5 bg-[#1C1C1C] border border-white/10 hover:border-[#E53935] text-[11px] font-bold uppercase tracking-wider text-white/80 hover:text-white transition-colors"
                              >
                                 {cat.name}
                              </Link>
                           ))}
                        </div>
                     )}
                  </div>
               </div>

               <div className="lg:col-span-6 relative bg-[#222222] aspect-[4/3] lg:aspect-auto lg:min-h-[440px] overflow-hidden">
                  <picture>
                     <source srcSet={heroMobile} media="(max-width: 767px)" />
                     <img
                        src={heroDesktop}
                        alt="Latest Smart featured apparel collection"
                        fetchPriority="high"
                        className="w-full h-full object-cover object-center"
                     />
                  </picture>
               </div>
            </div>
         </section>

         {/* 2. PRODUCT DISCOVERY GRID WITH INLINE CATEGORY FILTERING */}
         <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
            <div className="border border-white/15 bg-[#161616]">
               {/* Top Boxed Header & Quick Filter Tabs */}
               <div className="p-4 sm:p-6 border-b border-white/15 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#1C1C1C]">
                  <div>
                     <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E53935]">Catalog</p>
                     <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-0.5">
                        Shop Collection
                     </h2>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 md:pb-0">
                     <button
                        type="button"
                        onClick={() => setSelectedTab('all')}
                        className={cn(
                           "px-3.5 py-2 text-xs font-bold uppercase tracking-wider border whitespace-nowrap transition-colors",
                           selectedTab === 'all'
                              ? "bg-[#E53935] text-white border-[#E53935]"
                              : "bg-[#161616] text-white/70 border-white/15 hover:text-white"
                        )}
                     >
                        All ({products.length})
                     </button>
                     {categories.map((cat) => (
                        <button
                           key={cat._id}
                           type="button"
                           onClick={() => setSelectedTab(cat._id)}
                           className={cn(
                              "px-3.5 py-2 text-xs font-bold uppercase tracking-wider border whitespace-nowrap transition-colors",
                              selectedTab === cat._id
                                 ? "bg-[#E53935] text-white border-[#E53935]"
                                 : "bg-[#161616] text-white/70 border-white/15 hover:text-white"
                           )}
                        >
                           {cat.name}
                        </button>
                     ))}
                     {saleProducts.length > 0 && (
                        <button
                           type="button"
                           onClick={() => setSelectedTab('sale')}
                           className={cn(
                              "px-3.5 py-2 text-xs font-bold uppercase tracking-wider border whitespace-nowrap transition-colors",
                              selectedTab === 'sale'
                                 ? "bg-[#E53935] text-white border-[#E53935]"
                                 : "bg-[#161616] text-[#E53935] border-white/15 hover:border-[#E53935]"
                           )}
                        >
                           Sale ({saleProducts.length})
                        </button>
                     )}
                  </div>
               </div>

               {/* Grid Body */}
               {error && !loading ? (
                  <div className="p-12 text-center space-y-4">
                     <p className="text-base font-bold text-white">Unable to load products</p>
                     <p className="text-xs text-white/60">Please check your connection and retry.</p>
                     <button type="button" onClick={loadStorefront} className="btn-brand">
                        <RefreshCw size={14} /> Retry
                     </button>
                  </div>
               ) : loading ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 sm:p-6">
                     {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="aspect-[3/4] bg-[#222222] animate-pulse border border-white/10" />
                     ))}
                  </div>
               ) : displayedProducts.length > 0 ? (
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-4 sm:p-6">
                     {displayedProducts.map((product) => (
                        <ProductCard key={product._id} product={product} />
                     ))}
                  </div>
               ) : (
                  <div className="p-12 text-center space-y-3">
                     <p className="text-sm text-white/60">No products in this selection.</p>
                     <button type="button" onClick={() => setSelectedTab('all')} className="btn-brand-outline">
                        Show All Products
                     </button>
                  </div>
               )}

               {/* View All Footer Bar */}
               <div className="px-4 sm:px-6 py-4 border-t border-white/15 bg-[#1C1C1C] flex items-center justify-between">
                  <span className="text-xs text-white/55">
                     Showing {displayedProducts.length} of {products.length} pieces
                  </span>
                  <Link
                     to="/products"
                     className="text-xs font-bold uppercase tracking-wider text-white hover:text-[#E53935] flex items-center gap-1.5 transition-colors"
                  >
                     Browse Full Catalog <ArrowRight size={14} />
                  </Link>
               </div>
            </div>
         </section>

         {/* 3. CONDITIONAL PROMOTIONAL / SALE BANNER */}
         {(saleProducts.length > 0 || globalSettings?.timerEnabled) && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16">
               <div className="border border-white/15 bg-[#161616] p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 max-w-xl">
                     <span className="inline-block px-2.5 py-1 bg-[#E53935] text-white text-[10px] font-bold uppercase tracking-widest">
                        Special Offers
                     </span>
                     <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                        Marked-down pieces available now.
                     </h2>
                     <p className="text-sm text-white/65">
                        Free delivery on orders over LKR 10,000, or split any order into 3 interest-free Koko payments.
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
                  <Link to="/products?category=sale" className="btn-brand shrink-0">
                     Shop Sale Items <ArrowRight size={15} />
                  </Link>
               </div>
            </section>
         )}

         {/* 4. VISIT OUR SHOWROOM (REAL STORE LOCATION) */}
         <ShowroomSection />

         {/* 5. REAL CLIENT REVIEWS (ONLY RENDERED IF REAL REVIEWS EXIST IN DB) */}
         {verifiedReviews.length > 0 && (
            <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
               <div className="border border-white/15 bg-[#161616]">
                  <div className="px-5 sm:px-8 py-5 border-b border-white/15 bg-[#1C1C1C] flex items-center justify-between">
                     <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#E53935]">Reviews</p>
                        <h2 className="text-xl font-extrabold tracking-tight text-white mt-0.5">Verified Customer Feedback</h2>
                     </div>
                     <ShieldCheck size={18} className="text-[#E53935]" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/10">
                     {verifiedReviews.map((rev) => (
                        <Link
                           key={rev.id}
                           to={`/products/${rev.productId}`}
                           className="p-6 hover:bg-white/[0.02] transition-colors flex flex-col justify-between gap-4"
                        >
                           <div className="space-y-3">
                              <div className="flex gap-1 text-[#E53935]">
                                 {[...Array(5)].map((_, i) => (
                                    <Star key={i} size={13} fill={i < rev.rating ? 'currentColor' : 'none'} />
                                 ))}
                              </div>
                              <p className="text-sm text-white/85 leading-relaxed">“{rev.comment}”</p>
                           </div>
                           <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs">
                              <span className="font-bold text-white">{rev.name}</span>
                              <span className="text-white/50 truncate max-w-[160px]">{rev.productName}</span>
                           </div>
                        </Link>
                     ))}
                  </div>
               </div>
            </section>
         )}
      </div>
   );
}
