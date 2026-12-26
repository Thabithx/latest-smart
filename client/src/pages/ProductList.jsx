import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion as Motion, AnimatePresence } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import Meta from '../components/ui/Meta';
import { RefreshCw } from 'lucide-react';
import api from '../services/api';
import { offSaleLast } from '../utils/saleState';
import { compareFeatured } from '../utils/productSort';
import { cn } from '../utils/cn';
import * as metaPixel from '../utils/metaPixel';
import { canonicalCategoryKey, displayCategoryName, productMatchesCategory } from '../utils/categories';

const SORTS = [{ value: 'newest', label: 'Newest' }, { value: 'featured', label: 'Featured' }, { value: 'name-asc', label: 'Name, A to Z' }];
const COLOURS = ['all', 'Black', 'White', 'Charcoal', 'Red', 'Brown', 'Blue', 'Green'].map((c) => ({ value: c.toLowerCase(), label: c === 'all' ? 'All' : c }));
const SIZE_ORDER = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

function FilterRow({ label, options, value, onChange }) {
   return (
      <div role="group" aria-label={label}>
         <p>{label}</p>
         {options.map((option) => (
            <button key={option.value} type="button" aria-pressed={value === option.value} onClick={() => onChange(option.value)}>{option.label}</button>
         ))}
      </div>
   );
}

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
   const setActiveCategory = (cat) => {
      const newParams = new URLSearchParams(searchParams);
      if (cat === 'all') {
         newParams.delete('category');
         newParams.delete('search');
      } else {
         newParams.set('category', cat);
      }
      setSearchParams(newParams);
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
      const formatLabel = (str) =>
         String(str || '')
            .trim()
            .replace(/\b[a-z]/g, (ch) => ch.toUpperCase());

      const register = (name) => {
         const trimmed = String(name || '').trim();
         if (!trimmed || trimmed.toLowerCase() === 'sale' || trimmed.toLowerCase() === 'apparel') return;
         const key = canonicalCategoryKey(trimmed);
         const label = { 't-shirt': 'T-Shirts', trouser: 'Trousers' }[key] || formatLabel(trimmed);
         if (!seenKeys.has(key)) {
            seenKeys.set(key, {
               key,
               label,
               value: { 't-shirt': 't-shirts', trouser: 'trousers' }[key] || trimmed.toLowerCase(),
               count: products.filter((p) => productMatchesCategory(p, trimmed)).length
            });
         } else {
            const existing = seenKeys.get(key);
            if (key !== 't-shirt' && key !== 'trouser' && /^[A-Z]/.test(trimmed) && !/^[A-Z]/.test(existing.label)) {
               existing.label = label;
            }
         }
      };

      categories.forEach((cat) => register(cat.name));
      products.forEach((p) => {
         if (Array.isArray(p.categories)) p.categories.forEach((c) => register(c?.name));
         if (p.category?.name) register(p.category.name);
         if (p.productType) register(p.productType);
      });

      return Array.from(seenKeys.values());
   }, [categories, products]);

   // Only sizes the shop really carries
   const sizeOptions = useMemo(() => {
      const rank = (s) => (SIZE_ORDER.includes(s) ? SIZE_ORDER.indexOf(s) : 100 + (parseInt(s, 10) || 0));
      const sizes = [...new Set(products.flatMap((p) => (p.sizes || []).map((s) => s.toUpperCase())))].sort((a, b) => rank(a) - rank(b));
      return [{ value: 'all', label: 'All' }, ...sizes.map((s) => ({ value: s, label: s }))];
   }, [products]);

   const filteredProducts = useMemo(() => {
      return products.filter((p) => {
         const matchesCategory = activeCategory === 'all' || productMatchesCategory(p, activeCategory);

         const q = searchQuery.trim().toLowerCase();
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
   }, [products, activeCategory, searchQuery, colorFilter, sizeFilter]);

   const sortedProducts = useMemo(() => {
      return offSaleLast([...filteredProducts].sort((a, b) => {
         switch (sortBy) {
            case 'featured':
               return compareFeatured(a, b);
            case 'name-asc':
               return (a.name || '').localeCompare(b.name || '');
            case 'newest':
            default:
               return new Date(b.createdAt) - new Date(a.createdAt);
         }
      }));
   }, [filteredProducts, sortBy]);

   const activeFiltersCount =
      (colorFilter !== 'all' ? 1 : 0) +
      (sizeFilter !== 'all' ? 1 : 0);

   useEffect(() => {
      if (!loading && activeCategory && activeCategory !== 'all') {
         metaPixel.viewCategory(activeCategory, sortedProducts.length);
      }
   }, [activeCategory, loading, sortedProducts.length]);

   useEffect(() => {
      const q = searchQuery.trim();
      if (q.length < 2) return;
      const timer = window.setTimeout(() => {
         metaPixel.search(q, sortedProducts.length);
      }, 600);
      return () => clearTimeout(timer);
   }, [searchQuery, sortedProducts.length]);

   // A category with nothing in it yet, as opposed to filters that hide everything
   const emptyCategory = activeCategory !== 'all' && !searchQuery && !products.some((p) => productMatchesCategory(p, activeCategory));

   const resetFilters = () => {
      setColorFilter('all');
      setSizeFilter('all');
      setActiveCategory('all');
   };

   return (
      <div className="lx-page pb-24">
         <Meta
            title={activeCategory === 'all' ? 'Collection' : displayCategoryName(activeCategory)}
            description="Browse the Latest Smart showroom collection."
         />

         <div className="lx-shop-top">
            <h1>{searchQuery ? `Results for “${searchQuery}”` : activeCategory === 'all' ? 'All pieces' : displayCategoryName(activeCategory)}</h1>

            <div role="group" aria-label="Filter collection by category" className="lx-shop-tabs">
               {[{ key: 'all', value: 'all', label: 'View all' }, ...categoryFilterButtons.filter((cat) => products.some((p) => productMatchesCategory(p, cat.value)))].map((cat) => {
                  const isActive = canonicalCategoryKey(activeCategory) === cat.key;
                  return (
                     <button
                        type="button"
                        key={cat.key}
                        onClick={() => setActiveCategory(cat.value)}
                        aria-pressed={isActive}
                        className={cn('lx-tab', isActive && 'lx-tab-on')}
                     >
                        {cat.label}
                     </button>
                  );
               })}
            </div>

            <p className="lx-shop-count">
               <span aria-live="polite">{loading ? 'Loading' : `${sortedProducts.length} ${sortedProducts.length === 1 ? 'product' : 'products'}`}</span>
               <button type="button" onClick={() => setIsFilterOpen(!isFilterOpen)} aria-expanded={isFilterOpen} aria-controls="lx-shop-filters">
                  Filter &amp; Sort{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
               </button>
            </p>
         </div>

         {isFilterOpen && (
            <div id="lx-shop-filters" className="lx-shop-filters">
               <FilterRow label="Sort by" options={SORTS} value={sortBy} onChange={setSortBy} />
               <FilterRow label="Colour" options={COLOURS} value={colorFilter} onChange={setColorFilter} />
               <FilterRow label="Size" options={sizeOptions} value={sizeFilter} onChange={setSizeFilter} />
               <div className="lx-shop-filter-end">
                  <button type="button" onClick={resetFilters}>Clear all</button>
                  <button type="button" onClick={() => setIsFilterOpen(false)}>Show {sortedProducts.length}</button>
               </div>
            </div>
         )}

         <div>
            {loading ? (
               <div className="lx-grid">
                  {Array(8).fill(0).map((_, i) => (
                     <div key={i} className="lx-card-frame" />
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
                  className="lx-grid"
               >
                  <AnimatePresence mode="popLayout">
                     {sortedProducts.map((product, idx) => (
                        <Motion.div
                           key={product._id}
                           layout
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           exit={{ opacity: 0 }}
                           transition={{ duration: 0.2 }}
                        >
                           <ProductCard product={product} priority={idx < 4} />
                        </Motion.div>
                     ))}
                  </AnimatePresence>
               </Motion.div>
            ) : (
               emptyCategory ? (
               <div className="p-12 text-center space-y-4">
                  <p className="text-base font-medium text-white">{displayCategoryName(activeCategory)} are arriving soon</p>
                  <p className="text-xs text-white/50 max-w-md mx-auto">
                     The first pieces are being chosen. Until then, the rest of the collection is open to you.
                  </p>
                  <button type="button" onClick={resetFilters} className="btn-brand-outline">
                     View all pieces
                  </button>
               </div>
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
               )
            )}
         </div>
      </div>
   );
}
