import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import Meta from '../components/ui/Meta';
import { SlidersHorizontal, Search, X, RefreshCw, ChevronDown, Sparkles } from 'lucide-react';
import api from '../services/api';
import { getColorHex } from '../utils/colorSwatch';
import { cn } from '../utils/cn';
import * as metaPixel from '../utils/metaPixel';

const canonicalCategoryKey = (val) => {
   const s = String(val || '').trim().toLowerCase().replace(/[-_]/g, ' ').replace(/\s+/g, ' ');
   if (s === 'denim' || s === 'denims' || s === 'jeans') return 'denim';
   if (s === 'trouser' || s === 'trousers' || s === 'chinos' || s === 'premium chinos') return 'trouser';
   if (s === 't shirt' || s === 't shirts' || s === 'tshirt' || s === 'tshirts' || s === 'tee' || s === 'tees') return 't-shirt';
   if (s === 'polo' || s === 'polos' || s === 'premium polos') return 'polo';
   if (s === 'hoodie' || s === 'hoodies') return 'hoodie';
   if (s === 'jacket' || s === 'jackets') return 'jacket';
   if (s === 'tank' || s === 'tanks') return 'tank';
   if (s === 'jersey' || s === 'jerseys') return 'jersey';
   if (s === 'formal shirt' || s === 'formal shirts') return 'formal shirt';
   if (s === 'casual shirt' || s === 'casual shirts') return 'casual shirt';
   if (s === 'shirt' || s === 'shirts') return 'shirt';
   if (s === 'tie' || s === 'ties') return 'tie';
   if (s === 'cap' || s === 'caps') return 'cap';
   if (s === 'sock' || s === 'socks') return 'sock';
   if (s === 'belt' || s === 'belts') return 'belt';
   if (s === 'perfume' || s === 'perfumes') return 'perfume';
   return s.replace(/s$/, '');
};

const productMatchesCategory = (product, catVal) => {
   const targetKey = canonicalCategoryKey(catVal);
   if (!targetKey || targetKey === 'all') return true;

   const fields = [
      ...(Array.isArray(product.categories)
         ? product.categories.flatMap((c) => [c?.name, c?.slug, typeof c === 'string' ? c : ''])
         : []),
      product.category?.name,
      product.category?.slug,
      typeof product.category === 'string' ? product.category : '',
      product.productType
   ].filter(Boolean);

   return fields.some((f) => canonicalCategoryKey(f) === targetKey);
};

export function ProductList() {
   const [searchParams, setSearchParams] = useSearchParams();
   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);
   const [isFilterOpen, setIsFilterOpen] = useState(false);

   const [sortBy, setSortBy] = useState('newest');
   const [colorFilter, setColorFilter] = useState('all');
   const [sizeFilter, setSizeFilter] = useState('all');

   const activeCategory = searchParams.get('category') || 'all';
   const searchQuery = searchParams.get('search') || '';
   const [localSearch, setLocalSearch] = useState(searchQuery);

   useEffect(() => {
      setLocalSearch(searchQuery);
   }, [searchQuery]);

   const setActiveCategory = (cat) => {
      const newParams = new URLSearchParams(searchParams);
      if (cat === 'all') {
         newParams.delete('category');
      } else {
         newParams.set('category', cat);
      }
      setSearchParams(newParams);
   };

   const handleSearchChange = (val) => {
      setLocalSearch(val);
      const newParams = new URLSearchParams(searchParams);
      if (val.trim()) {
         newParams.set('search', val);
      } else {
         newParams.delete('search');
      }
      setSearchParams(newParams, { replace: true });
   };

   const fetchData = async () => {
      setLoading(true);
      setError(false);
      try {
         const [prodRes, catRes] = await Promise.all([
            api.get('/products?limit=1000'),
            api.get('/categories')
         ]);
         setProducts(prodRes.data.data || []);
         setCategories(catRes.data.data || []);
      } catch (err) {
         console.error('Error fetching collection:', err);
         setError(true);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchData();
      const onSwrUpdate = (ev) => {
         if (ev?.detail?.url === '/products?limit=1000' && Array.isArray(ev?.detail?.data?.data)) {
            setProducts(ev.detail.data.data);
         } else if (ev?.detail?.url === '/categories' && Array.isArray(ev?.detail?.data?.data)) {
            setCategories(ev.detail.data.data);
         }
      };
      window.addEventListener('ls:api-updated', onSwrUpdate);
      return () => window.removeEventListener('ls:api-updated', onSwrUpdate);
   }, []);

   const categoryFilterButtons = useMemo(() => {
      const seenKeys = new Map();
      const register = (name) => {
         const trimmed = String(name || '').trim();
         if (!trimmed || trimmed.toLowerCase() === 'sale' || trimmed.toLowerCase() === 'apparel') return;
         const key = canonicalCategoryKey(trimmed);
         if (!seenKeys.has(key)) {
            seenKeys.set(key, {
               key,
               label: trimmed,
               value: trimmed.toLowerCase(),
               count: products.filter((p) => productMatchesCategory(p, trimmed)).length
            });
         }
      };

      categories.forEach((cat) => register(cat.name));
      products.forEach((p) => {
         if (Array.isArray(p.categories)) p.categories.forEach((c) => register(c?.name));
         if (p.category?.name) register(p.category.name);
         if (p.productType) register(p.productType);
      });

      [
         'Denims',
         'Denim Shorts',
         'T-Shirts',
         'Tanks',
         'Jerseys',
         'Jackets',
         'Hoodies',
         'Casual Shirts',
         'Formal Shirts',
         'Trousers',
         'Shoes & Slides',
         'Caps',
         'Belts',
         'Socks',
         'Ties',
         'Perfumes'
      ].forEach(register);

      return Array.from(seenKeys.values());
   }, [categories, products]);

   const filteredProducts = useMemo(() => {
      return products.filter((p) => {
         const matchesCategory = activeCategory === 'all' || productMatchesCategory(p, activeCategory);

         const q = localSearch.trim().toLowerCase();
         let matchesSearch = q === '' || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
         if (!matchesSearch && q !== '') {
            matchesSearch = p.categories?.some((cat) => cat?.name?.toLowerCase().includes(q)) ||
               p.category?.name?.toLowerCase().includes(q) ||
               p.productType?.toLowerCase().includes(q);
         }

         let matchesColor = true;
         if (colorFilter !== 'all') {
            const inColorsArray = p.colors?.some((c) => c.toLowerCase().includes(colorFilter.toLowerCase()));
            if (inColorsArray) {
               matchesColor = true;
            } else {
               const colorKeywords = {
                  black: ['black', 'noir', 'obsidian', 'dark'],
                  white: ['white', 'bone', 'ivory', 'cream'],
                  charcoal: ['charcoal', 'gray', 'grey', 'slate', 'graphite'],
                  red: ['red', 'crimson', 'burgundy'],
                  brown: ['brown', 'espresso', 'sand', 'beige'],
                  blue: ['blue', 'navy'],
                  green: ['green', 'olive']
               };
               const keywords = colorKeywords[colorFilter.toLowerCase()] || [colorFilter.toLowerCase()];
               matchesColor = keywords.some(
                  (kw) => p.name.toLowerCase().includes(kw) || p.description?.toLowerCase().includes(kw)
               );
            }
         }

         let matchesSize = true;
         if (sizeFilter !== 'all') {
            matchesSize = p.sizes?.some((s) => s.toUpperCase() === sizeFilter.toUpperCase());
         }

         return matchesCategory && matchesSearch && matchesColor && matchesSize;
      });
   }, [products, activeCategory, localSearch, colorFilter, sizeFilter]);

   const sortedProducts = useMemo(() => {
      return [...filteredProducts].sort((a, b) => {
         switch (sortBy) {
            case 'featured':
               return (b.rating || 0) - (a.rating || 0);
            case 'name-asc':
               return (a.name || '').localeCompare(b.name || '');
            case 'newest':
            default:
               return new Date(b.createdAt) - new Date(a.createdAt);
         }
      });
   }, [filteredProducts, sortBy]);

   const activeFiltersCount =
      (colorFilter !== 'all' ? 1 : 0) +
      (sizeFilter !== 'all' ? 1 : 0);

   const affinityProfile = useMemo(() => metaPixel.getAffinityProfile(), []);
   const recommendedPicks = useMemo(
      () => metaPixel.rankRecommendedProducts(products, { limit: 4 }),
      [products]
   );

   useEffect(() => {
      if (!loading && activeCategory && activeCategory !== 'all') {
         metaPixel.viewCategory(activeCategory, sortedProducts.length);
      }
   }, [activeCategory, loading, sortedProducts.length]);

   useEffect(() => {
      const q = localSearch.trim();
      if (q.length < 2) return;
      const timer = window.setTimeout(() => {
         metaPixel.search(q, sortedProducts.length);
      }, 600);
      return () => clearTimeout(timer);
   }, [localSearch, sortedProducts.length]);

   const resetFilters = () => {
      setColorFilter('all');
      setSizeFilter('all');
      handleSearchChange('');
      setActiveCategory('all');
   };

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white pb-20">
         <Meta
            title={`${activeCategory === 'all' ? 'Collection' : activeCategory}`}
            description="Browse the Latest Smart showroom collection."
         />

         <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-10 pt-4 space-y-5">
            {/* Header, Search & Category Filter Glass Card */}
            <div className="ls-glass-section rounded-none px-4 sm:px-6 pt-5 pb-4 space-y-3">
               <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                     <h1 className="text-xl sm:text-2xl font-semibold tracking-tight capitalize text-white">
                        {activeCategory === 'all' ? 'All Pieces' : activeCategory.replace(/[+-]/g, ' ')}
                     </h1>
                     <span className="text-xs text-white/45">
                        {loading ? 'Loading...' : `${sortedProducts.length} ${sortedProducts.length === 1 ? 'piece' : 'pieces'}`}
                     </span>
                  </div>

                  <div className="relative w-full md:w-72">
                     <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                     <input
                        type="search"
                        aria-label="Filter collection by keyword"
                        placeholder="Search styles..."
                        value={localSearch}
                        onChange={(e) => handleSearchChange(e.target.value)}
                        className="w-full h-10 md:h-9 bg-[#181818] border border-white/12 pl-9 pr-8 text-base md:text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/40 transition-colors"
                     />
                     {localSearch && (
                        <button
                           type="button"
                           aria-label="Clear search"
                           onClick={() => handleSearchChange('')}
                           className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-white/45 hover:text-white"
                        >
                           <X size={14} />
                        </button>
                     )}
                  </div>
               </div>

               {/* Category Filter Buttons */}
               <div role="group" aria-label="Filter collection by category" className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                     type="button"
                     onClick={() => setActiveCategory('all')}
                     aria-pressed={activeCategory === 'all'}
                     className={cn(
                        'px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border whitespace-nowrap transition-colors inline-flex items-center gap-1.5',
                        activeCategory === 'all'
                           ? 'bg-[#D71920] border-[#D71920] text-white'
                           : 'bg-[#181818] border-white/15 text-white/75 hover:border-white/40 hover:text-white'
                     )}
                  >
                     <span>All</span>
                     <span className="text-[10px] opacity-75 tabular-nums">({products.length})</span>
                  </button>
                  {categoryFilterButtons.map((cat) => {
                     const isActive = canonicalCategoryKey(activeCategory) === cat.key && activeCategory !== 'all';
                     return (
                        <button
                           type="button"
                           key={cat.key}
                           onClick={() => setActiveCategory(cat.value)}
                           aria-pressed={isActive}
                           className={cn(
                              'px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] border whitespace-nowrap transition-colors inline-flex items-center gap-1.5',
                              isActive
                                 ? 'bg-[#D71920] border-[#D71920] text-white'
                                 : 'bg-[#181818] border-white/15 text-white/75 hover:border-white/40 hover:text-white'
                           )}
                        >
                           <span>{cat.label}</span>
                           {cat.count > 0 && (
                              <span className="text-[10px] opacity-75 tabular-nums">({cat.count})</span>
                           )}
                        </button>
                     );
                  })}
               </div>
            </div>

            {/* Sticky Filter & Sort Glass Toolbar */}
            <div className="sticky top-16 z-40 ls-glass-section rounded-none overflow-hidden">
            <div className="w-full px-3 sm:px-5 h-11 flex items-center justify-between gap-4">
               <button
                  type="button"
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  aria-expanded={isFilterOpen}
                  className={cn(
                     "inline-flex items-center gap-2 px-3 h-7 border text-[11px] font-medium tracking-wide transition-colors",
                     isFilterOpen || activeFiltersCount > 0
                        ? "bg-white text-[#1C1C1C] border-white"
                        : "bg-[#181818] text-white border-white/12 hover:border-white/30"
                  )}
               >
                  <SlidersHorizontal size={12} />
                  <span>Filters</span>
                  {activeFiltersCount > 0 && (
                     <span className="w-4 h-4 bg-[#D71920] text-white text-[10px] font-bold flex items-center justify-center">
                        {activeFiltersCount}
                     </span>
                  )}
               </button>

               <div className="relative">
                  <label htmlFor="catalog-sort" className="visually-hidden">Sort products</label>
                  <select
                     id="catalog-sort"
                     value={sortBy}
                     onChange={(e) => setSortBy(e.target.value)}
                     className="h-7 bg-[#181818] border border-white/12 hover:border-white/25 pl-2.5 pr-7 text-[11px] font-medium text-white appearance-none cursor-pointer focus:outline-none focus:border-white/40 transition-colors"
                  >
                     <option value="newest">Newest</option>
                     <option value="featured">Featured</option>
                     <option value="name-asc">Name: A – Z</option>
                  </select>
                  <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/45 pointer-events-none" />
               </div>
            </div>

            <AnimatePresence initial={false}>
               {isFilterOpen && (
                  <Motion.div
                     initial={{ opacity: 0, height: 0 }}
                     animate={{ opacity: 1, height: 'auto' }}
                     exit={{ opacity: 0, height: 0 }}
                     transition={{ duration: 0.22, ease: 'easeOut' }}
                     className="border-t border-white/12 bg-[#181818] overflow-hidden"
                  >
                     <div className="w-full px-3 sm:px-5 py-4 grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div className="space-y-2.5">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Color</p>
                           <div className="flex flex-wrap gap-2">
                              {['all', 'black', 'white', 'charcoal', 'red', 'brown', 'green'].map((c) => (
                                 <button
                                    type="button"
                                    key={c}
                                    onClick={() => setColorFilter(c)}
                                    className={cn(
                                       "px-3.5 min-h-[40px] text-xs font-medium capitalize border transition-colors inline-flex items-center gap-2 rounded-none",
                                       colorFilter === c
                                          ? "bg-white text-[#1C1C1C] border-white"
                                          : "bg-[#1C1C1C] text-white/75 border-white/10 hover:border-white/30"
                                    )}
                                 >
                                    {c !== 'all' && (
                                       <span
                                          className="w-3.5 h-3.5 rounded-none border border-black/25 shrink-0"
                                          style={{ backgroundColor: getColorHex(c) }}
                                       />
                                    )}
                                    <span>{c}</span>
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-2.5">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Size</p>
                           <div className="flex flex-wrap gap-2">
                              {['all', 'S', 'M', 'L', 'XL', '30', '32', '34'].map((s) => (
                                 <button
                                    type="button"
                                    key={s}
                                    onClick={() => setSizeFilter(s)}
                                    className={cn(
                                       "px-3.5 min-h-[40px] text-xs font-medium uppercase border transition-colors rounded-sm",
                                       sizeFilter === s
                                          ? "bg-white text-[#1C1C1C] border-white"
                                          : "bg-[#1C1C1C] text-white/75 border-white/10 hover:border-white/30"
                                    )}
                                 >
                                    {s}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="flex items-end justify-start sm:justify-end gap-2">
                           <button
                              type="button"
                              onClick={resetFilters}
                              className="px-3.5 py-1.5 border border-white/15 text-xs font-medium text-white/70 hover:text-white hover:border-white/35"
                           >
                              Reset
                           </button>
                           <button
                              type="button"
                              onClick={() => setIsFilterOpen(false)}
                              className="px-3.5 py-1.5 bg-white text-[#1C1C1C] text-xs font-semibold"
                           >
                              Apply
                           </button>
                        </div>
                     </div>
                  </Motion.div>
               )}
            </AnimatePresence>
         </div>

         {/* Personalized Picks Banner when browsing All without active search */}
         {!loading && activeCategory === 'all' && !localSearch.trim() && affinityProfile.hasSignal && recommendedPicks.length > 0 && (
            <div className="ls-glass-section rounded-none overflow-hidden w-full">
               <div className="px-4 sm:px-5 py-3 border-b border-white/12 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                     <Sparkles size={13} className="text-[#D71920] shrink-0" />
                     <span className="text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
                        Picked From Your Activity
                     </span>
                  </div>
                  {affinityProfile.topCategories.length > 0 && (
                     <span className="text-[11px] text-white/50 capitalize truncate">
                        {affinityProfile.topCategories.slice(0, 2).join(' · ')}
                     </span>
                  )}
               </div>
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {recommendedPicks.map((p) => (
                     <ProductCard key={`shop-rec-${p._id}`} product={p} />
                  ))}
               </div>
            </div>
         )}

         {/* Glass Product Grid */}
         <div className="ls-glass-section rounded-none overflow-hidden w-full">
            {loading ? (
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {Array(8).fill(0).map((_, i) => (
                     <div key={i} className="aspect-[3/4] bg-[#181818] animate-pulse" />
                  ))}
               </div>
            ) : error ? (
               <div className="p-10 text-center space-y-4">
                  <p className="text-sm font-medium text-white">Couldn't load the collection</p>
                  <button type="button" onClick={fetchData} className="btn-brand-outline">
                     <RefreshCw size={14} /> Try Again
                  </button>
               </div>
            ) : sortedProducts.length > 0 ? (
               <Motion.div
                  layout
                  className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0"
               >
                  <AnimatePresence mode="popLayout">
                     {sortedProducts.map((product) => (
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
               <div className="p-12 text-center space-y-4">
                  <p className="text-base font-medium text-white">No matching pieces found</p>
                  <p className="text-xs text-white/50 max-w-md mx-auto">
                     Try clearing one of your active filters or searching for another style.
                  </p>
                  <button type="button" onClick={resetFilters} className="btn-brand-outline">
                     Clear Filters
                  </button>
               </div>
            )}
         </div>
         </div>
      </div>
   );
}
