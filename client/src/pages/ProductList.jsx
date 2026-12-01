import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import Meta from '../components/ui/Meta';
import { SlidersHorizontal, Search, X, RefreshCw, ChevronDown } from 'lucide-react';
import api from '../services/api';
import { cn } from '../utils/cn';

export function ProductList() {
   const [searchParams, setSearchParams] = useSearchParams();
   const [products, setProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loading, setLoading] = useState(true);
   const [error, setError] = useState(false);
   const [isFilterOpen, setIsFilterOpen] = useState(false);

   const [sortBy, setSortBy] = useState('newest');
   const [priceFilter, setPriceFilter] = useState('all');
   const [colorFilter, setColorFilter] = useState('all');
   const [sizeFilter, setSizeFilter] = useState('all');
   const [inStockOnly, setInStockOnly] = useState(false);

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
   }, []);

   const getPriceRange = (filter) => {
      switch (filter) {
         case 'under10k': return { min: 0, max: 10000 };
         case '10k-25k': return { min: 10000, max: 25000 };
         case '25k-50k': return { min: 25000, max: 50000 };
         case '50k+': return { min: 50000, max: Infinity };
         default: return null;
      }
   };

   const filteredProducts = useMemo(() => {
      return products.filter((p) => {
         let matchesCategory = activeCategory === 'all';

         if (!matchesCategory) {
            if (activeCategory === 'sale') {
               matchesCategory = p.salePrice > 0 || p.categories?.some((c) => c?.name?.toLowerCase() === 'sale');
            } else if (p.categories && Array.isArray(p.categories) && p.categories.length > 0) {
               matchesCategory = p.categories.some(
                  (cat) =>
                     cat?.name?.toLowerCase() === activeCategory.toLowerCase() ||
                     cat?.slug?.toLowerCase() === activeCategory.toLowerCase() ||
                     cat?._id === activeCategory ||
                     cat === activeCategory
               );
            } else if (p.category) {
               matchesCategory =
                  p.category?.name?.toLowerCase() === activeCategory.toLowerCase() ||
                  p.category?.slug?.toLowerCase() === activeCategory.toLowerCase() ||
                  p.category?._id === activeCategory ||
                  p.category === activeCategory;
            }
         }

         const q = localSearch.trim().toLowerCase();
         let matchesSearch = q === '' || p.name.toLowerCase().includes(q) || p.description?.toLowerCase().includes(q);
         if (!matchesSearch && q !== '') {
            matchesSearch = p.categories?.some((cat) => cat?.name?.toLowerCase().includes(q)) ||
               p.category?.name?.toLowerCase().includes(q);
         }

         const effectivePrice = p.salePrice > 0 ? p.salePrice : p.price;
         let matchesPrice = true;
         if (priceFilter !== 'all') {
            const range = getPriceRange(priceFilter);
            matchesPrice = effectivePrice >= range.min && effectivePrice <= range.max;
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

         let matchesStock = true;
         if (inStockOnly) {
            if (p.variants?.length > 0) {
               matchesStock = p.variants.some((v) => v.stock > 0);
            } else {
               matchesStock = (p.stock ?? 1) > 0;
            }
         }

         return matchesCategory && matchesSearch && matchesPrice && matchesColor && matchesSize && matchesStock;
      });
   }, [products, activeCategory, localSearch, priceFilter, colorFilter, sizeFilter, inStockOnly]);

   const sortedProducts = useMemo(() => {
      return [...filteredProducts].sort((a, b) => {
         const priceA = a.salePrice > 0 ? a.salePrice : a.price;
         const priceB = b.salePrice > 0 ? b.salePrice : b.price;
         switch (sortBy) {
            case 'price-low': return priceA - priceB;
            case 'price-high': return priceB - priceA;
            case 'sale': return (b.salePrice > 0 ? 1 : 0) - (a.salePrice > 0 ? 1 : 0);
            case 'newest':
            default:
               return new Date(b.createdAt) - new Date(a.createdAt);
         }
      });
   }, [filteredProducts, sortBy]);

   const activeFiltersCount =
      (priceFilter !== 'all' ? 1 : 0) +
      (colorFilter !== 'all' ? 1 : 0) +
      (sizeFilter !== 'all' ? 1 : 0) +
      (inStockOnly ? 1 : 0);

   const resetFilters = () => {
      setPriceFilter('all');
      setColorFilter('all');
      setSizeFilter('all');
      setInStockOnly(false);
      handleSearchChange('');
      setActiveCategory('all');
   };

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white pb-20">
         <Meta
            title={`${activeCategory === 'all' ? 'Collection' : activeCategory}`}
            description="Browse the Latest Smart contemporary men's collection."
         />

         {/* Header & Search */}
         <div className="w-full px-3 sm:px-5 pt-4 pb-3 border-b border-white/12 space-y-3">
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
                     className="w-full h-9 bg-[#181818] border border-white/12 pl-9 pr-8 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/40 transition-colors"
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

            {/* Minimal Underline Category Tabs */}
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
               <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={cn(
                     "relative px-3 py-2 text-xs font-medium tracking-wide whitespace-nowrap transition-colors",
                     activeCategory === 'all' ? "text-white" : "text-white/45 hover:text-white/85"
                  )}
               >
                  All Pieces
                  {activeCategory === 'all' && (
                     <Motion.span
                        layoutId="catalogCategoryUnderline"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#D71920]"
                     />
                  )}
               </button>
               {categories.map((cat) => {
                  const isActive =
                     activeCategory.toLowerCase() === cat.name.toLowerCase() ||
                     activeCategory.toLowerCase() === cat.slug?.toLowerCase();
                  return (
                     <button
                        type="button"
                        key={cat._id}
                        onClick={() => setActiveCategory(cat.name.toLowerCase())}
                        className={cn(
                           "relative px-3 py-2 text-xs font-medium tracking-wide whitespace-nowrap transition-colors",
                           isActive ? "text-white" : "text-white/45 hover:text-white/85"
                        )}
                     >
                        {cat.name}
                        {isActive && (
                           <Motion.span
                              layoutId="catalogCategoryUnderline"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                              className="absolute inset-x-3 bottom-0 h-[1.5px] bg-[#D71920]"
                           />
                        )}
                     </button>
                  );
               })}
            </div>
         </div>

         {/* Sticky Filter & Sort Toolbar */}
         <div className="sticky top-16 z-40 bg-[#1C1C1C]/95 backdrop-blur-md border-b border-white/12">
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
                     <option value="price-low">Price: Low to High</option>
                     <option value="price-high">Price: High to Low</option>
                     <option value="sale">On Sale</option>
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
                     <div className="w-full px-3 sm:px-5 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div className="space-y-2">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Price</p>
                           <div className="flex flex-wrap gap-1">
                              {[
                                 { id: 'all', label: 'All' },
                                 { id: 'under10k', label: 'Under 10k' },
                                 { id: '10k-25k', label: '10k – 25k' },
                                 { id: '25k-50k', label: '25k – 50k' },
                                 { id: '50k+', label: '50k+' }
                              ].map((opt) => (
                                 <button
                                    type="button"
                                    key={opt.id}
                                    onClick={() => setPriceFilter(opt.id)}
                                    className={cn(
                                       "px-2.5 py-1 text-xs font-medium border transition-colors",
                                       priceFilter === opt.id
                                          ? "bg-white text-[#1C1C1C] border-white"
                                          : "bg-[#1C1C1C] text-white/70 border-white/10 hover:border-white/30"
                                    )}
                                 >
                                    {opt.label}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-2">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Color</p>
                           <div className="flex flex-wrap gap-1">
                              {['all', 'black', 'white', 'charcoal', 'red', 'brown', 'green'].map((c) => (
                                 <button
                                    type="button"
                                    key={c}
                                    onClick={() => setColorFilter(c)}
                                    className={cn(
                                       "px-2.5 py-1 text-xs font-medium capitalize border transition-colors",
                                       colorFilter === c
                                          ? "bg-white text-[#1C1C1C] border-white"
                                          : "bg-[#1C1C1C] text-white/70 border-white/10 hover:border-white/30"
                                    )}
                                 >
                                    {c}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="space-y-2">
                           <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/45">Size</p>
                           <div className="flex flex-wrap gap-1">
                              {['all', 'S', 'M', 'L', 'XL', '30', '32', '34'].map((s) => (
                                 <button
                                    type="button"
                                    key={s}
                                    onClick={() => setSizeFilter(s)}
                                    className={cn(
                                       "px-2.5 py-1 text-xs font-medium uppercase border transition-colors",
                                       sizeFilter === s
                                          ? "bg-white text-[#1C1C1C] border-white"
                                          : "bg-[#1C1C1C] text-white/70 border-white/10 hover:border-white/30"
                                    )}
                                 >
                                    {s}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div className="flex flex-col justify-between gap-3">
                           <label className="flex items-center gap-2.5 cursor-pointer">
                              <input
                                 type="checkbox"
                                 checked={inStockOnly}
                                 onChange={(e) => setInStockOnly(e.target.checked)}
                                 className="w-4 h-4 accent-[#D71920]"
                              />
                              <span className="text-xs font-medium text-white/85">In-stock pieces only</span>
                           </label>

                           <div className="flex items-center gap-2">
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
                     </div>
                  </Motion.div>
               )}
            </AnimatePresence>
         </div>

         {/* Edge-to-Edge Zero-Gap Product Grid */}
         <div className="w-full">
            {loading ? (
               <div className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0">
                  {Array(8).fill(0).map((_, i) => (
                     <div key={i} className="aspect-[3/4] bg-[#181818] animate-pulse" />
                  ))}
               </div>
            ) : error ? (
               <div className="p-10 border-b border-white/12 text-center space-y-4">
                  <p className="text-sm font-medium text-white">Couldn't load the catalog</p>
                  <button type="button" onClick={fetchData} className="btn-brand-outline">
                     <RefreshCw size={14} /> Try Again
                  </button>
               </div>
            ) : sortedProducts.length > 0 ? (
               <Motion.div
                  layout
                  className="w-full grid grid-cols-2 lg:grid-cols-4 gap-0 bg-[#1C1C1C] [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-lg:[&>*:nth-child(2n)]:border-r-0 lg:[&>*:nth-child(4n)]:border-r-0"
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
               <div className="p-12 border-b border-white/12 text-center space-y-4">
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
   );
}
