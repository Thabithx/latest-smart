import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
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

   const availableColors = useMemo(() => {
      const set = new Set();
      products.forEach((p) => (p.colors || []).forEach((c) => set.add(c)));
      return Array.from(set);
   }, [products]);

   const availableSizes = useMemo(() => {
      const set = new Set();
      products.forEach((p) => (p.sizes || []).forEach((s) => set.add(s)));
      return Array.from(set);
   }, [products]);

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
            matchesColor = p.colors?.some((c) => c.toLowerCase() === colorFilter.toLowerCase());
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
            title={`${activeCategory === 'all' ? 'Collection' : activeCategory} | Latest Smart`}
            description="Browse the Latest Smart clothing catalog."
         />

         {/* Header & Search */}
         <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 pb-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#E53935] mb-1">
                     Catalog
                  </p>
                  <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight capitalize text-white">
                     {activeCategory === 'all' ? 'All Products' : activeCategory.replace(/[+-]/g, ' ')}
                  </h1>
               </div>

               <div className="relative w-full md:w-80">
                  <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" />
                  <input
                     type="search"
                     aria-label="Filter collection by keyword"
                     placeholder="Search products..."
                     value={localSearch}
                     onChange={(e) => handleSearchChange(e.target.value)}
                     className="w-full min-h-[44px] bg-[#161616] border border-white/15 pl-10 pr-9 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#E53935]"
                  />
                  {localSearch && (
                     <button
                        type="button"
                        aria-label="Clear search"
                        onClick={() => handleSearchChange('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/45 hover:text-white"
                     >
                        <X size={15} />
                     </button>
                  )}
               </div>
            </div>

            {/* Category Box Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
               <button
                  type="button"
                  onClick={() => setActiveCategory('all')}
                  className={cn(
                     "px-4 min-h-[38px] text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors border",
                     activeCategory === 'all'
                        ? "bg-[#E53935] text-white border-[#E53935]"
                        : "bg-[#161616] text-white/70 border-white/15 hover:text-white"
                  )}
               >
                  All
               </button>
               {categories.map((cat) => {
                  const isActive = activeCategory.toLowerCase() === cat.name.toLowerCase() || activeCategory.toLowerCase() === cat.slug?.toLowerCase();
                  return (
                     <button
                        type="button"
                        key={cat._id}
                        onClick={() => setActiveCategory(cat.name.toLowerCase())}
                        className={cn(
                           "px-4 min-h-[38px] text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-colors border",
                           isActive
                              ? "bg-[#E53935] text-white border-[#E53935]"
                              : "bg-[#161616] text-white/70 border-white/15 hover:text-white"
                        )}
                     >
                        {cat.name}
                     </button>
                  );
               })}
            </div>
         </div>

         {/* Sticky Filter & Sort Toolbar */}
         <div className="sticky top-16 z-40 bg-[#1C1C1C] border-y border-white/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
               <div className="flex items-center gap-3">
                  <button
                     type="button"
                     onClick={() => setIsFilterOpen(!isFilterOpen)}
                     aria-expanded={isFilterOpen}
                     className={cn(
                        "inline-flex items-center gap-2 px-3.5 min-h-[38px] border text-xs font-bold uppercase tracking-wider transition-colors",
                        isFilterOpen || activeFiltersCount > 0
                           ? "bg-white text-[#1C1C1C] border-white"
                           : "bg-[#161616] text-white border-white/15 hover:border-white/40"
                     )}
                  >
                     <SlidersHorizontal size={14} />
                     <span>Filter</span>
                     {activeFiltersCount > 0 && (
                        <span className="w-5 h-5 bg-[#E53935] text-white text-[10px] flex items-center justify-center">
                           {activeFiltersCount}
                        </span>
                     )}
                  </button>

                  <span className="text-xs text-white/55 font-medium">
                     {loading ? 'Loading...' : `${sortedProducts.length} ${sortedProducts.length === 1 ? 'product' : 'products'}`}
                  </span>
               </div>

               <div className="relative">
                  <label htmlFor="catalog-sort" className="visually-hidden">Sort products</label>
                  <select
                     id="catalog-sort"
                     value={sortBy}
                     onChange={(e) => setSortBy(e.target.value)}
                     className="min-h-[38px] bg-[#161616] border border-white/15 pl-3 pr-8 text-xs font-bold uppercase tracking-wider text-white appearance-none cursor-pointer focus:outline-none focus:border-[#E53935]"
                  >
                     <option value="newest">Sort: Newest</option>
                     <option value="price-low">Price: Low to High</option>
                     <option value="price-high">Price: High to Low</option>
                     <option value="sale">On Sale</option>
                  </select>
                  <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/50 pointer-events-none" />
               </div>
            </div>

            {isFilterOpen && (
               <div className="border-t border-white/15 bg-[#161616]">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                     {/* Price */}
                     <div className="space-y-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Price</p>
                        <div className="flex flex-wrap gap-1.5">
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
                                    "px-3 py-1.5 text-xs font-semibold border transition-colors",
                                    priceFilter === opt.id
                                       ? "bg-[#E53935] text-white border-[#E53935]"
                                       : "bg-[#1C1C1C] text-white/75 border-white/15 hover:border-white/40"
                                 )}
                              >
                                 {opt.label}
                              </button>
                           ))}
                        </div>
                     </div>

                     {/* Color */}
                     <div className="space-y-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Color</p>
                        <div className="flex flex-wrap gap-1.5">
                           <button
                              type="button"
                              onClick={() => setColorFilter('all')}
                              className={cn(
                                 "px-3 py-1.5 text-xs font-semibold border transition-colors",
                                 colorFilter === 'all'
                                    ? "bg-[#E53935] text-white border-[#E53935]"
                                    : "bg-[#1C1C1C] text-white/75 border-white/15 hover:border-white/40"
                              )}
                           >
                              All
                           </button>
                           {availableColors.map((c) => (
                              <button
                                 type="button"
                                 key={c}
                                 onClick={() => setColorFilter(c)}
                                 className={cn(
                                    "px-3 py-1.5 text-xs font-semibold capitalize border transition-colors",
                                    colorFilter.toLowerCase() === c.toLowerCase()
                                       ? "bg-[#E53935] text-white border-[#E53935]"
                                       : "bg-[#1C1C1C] text-white/75 border-white/15 hover:border-white/40"
                                 )}
                              >
                                 {c}
                              </button>
                           ))}
                        </div>
                     </div>

                     {/* Size */}
                     <div className="space-y-2.5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-white/50">Size</p>
                        <div className="flex flex-wrap gap-1.5">
                           <button
                              type="button"
                              onClick={() => setSizeFilter('all')}
                              className={cn(
                                 "px-3 py-1.5 text-xs font-semibold border transition-colors",
                                 sizeFilter === 'all'
                                    ? "bg-[#E53935] text-white border-[#E53935]"
                                    : "bg-[#1C1C1C] text-white/75 border-white/15 hover:border-white/40"
                              )}
                           >
                              All
                           </button>
                           {availableSizes.map((s) => (
                              <button
                                 type="button"
                                 key={s}
                                 onClick={() => setSizeFilter(s)}
                                 className={cn(
                                    "px-3 py-1.5 text-xs font-semibold uppercase border transition-colors",
                                    sizeFilter.toUpperCase() === s.toUpperCase()
                                       ? "bg-[#E53935] text-white border-[#E53935]"
                                       : "bg-[#1C1C1C] text-white/75 border-white/15 hover:border-white/40"
                                 )}
                              >
                                 {s}
                              </button>
                           ))}
                        </div>
                     </div>

                     {/* Stock & Reset */}
                     <div className="flex flex-col justify-between gap-4">
                        <label className="flex items-center gap-3 cursor-pointer">
                           <input
                              type="checkbox"
                              checked={inStockOnly}
                              onChange={(e) => setInStockOnly(e.target.checked)}
                              className="w-4 h-4 accent-[#E53935]"
                           />
                           <span className="text-xs font-semibold text-white">In-stock only</span>
                        </label>

                        <div className="flex items-center gap-2">
                           <button
                              type="button"
                              onClick={resetFilters}
                              className="px-4 py-2 border border-white/20 text-xs font-bold text-white/75 hover:text-white"
                           >
                              Reset
                           </button>
                           <button
                              type="button"
                              onClick={() => setIsFilterOpen(false)}
                              className="px-4 py-2 bg-white text-[#1C1C1C] text-xs font-bold"
                           >
                              Done
                           </button>
                        </div>
                     </div>
                  </div>
               </div>
            )}
         </div>

         {/* Product Grid */}
         <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
            {loading ? (
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {Array(8).fill(0).map((_, i) => (
                     <div key={i} className="aspect-[3/4] bg-[#161616] animate-pulse border border-white/10" />
                  ))}
               </div>
            ) : error ? (
               <div className="bg-[#161616] border border-white/15 p-10 text-center space-y-4">
                  <p className="text-base font-bold text-white">Couldn't load the catalog</p>
                  <button type="button" onClick={fetchData} className="btn-brand">
                     <RefreshCw size={14} /> Try Again
                  </button>
               </div>
            ) : sortedProducts.length > 0 ? (
               <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {sortedProducts.map((product) => (
                     <ProductCard key={product._id} product={product} />
                  ))}
               </div>
            ) : (
               <div className="bg-[#161616] border border-white/15 p-12 text-center space-y-4">
                  <p className="text-base font-bold text-white">No matching products found</p>
                  <p className="text-xs text-white/55">Try clearing filters or searching another keyword.</p>
                  <button type="button" onClick={resetFilters} className="btn-brand">
                     Reset All Filters
                  </button>
               </div>
            )}
         </div>
      </div>
   );
}
