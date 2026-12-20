import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ShoppingBag, User, Search, Menu, X, ArrowRight, Sun, Waves, Truck } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandMark } from '../ui/BrandMark';
import { SaleCountdown } from '../ui/SaleCountdown';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import api from '../../services/api';
import { canonicalCategoryKey, displayCategoryName } from '../../utils/categories';

export function Navbar() {
   const [isSearchOpen, setIsSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [allProducts, setAllProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loadingRecs, setLoadingRecs] = useState(false);

   const { cart, openCart, lastAddedItem } = useCart();
   const { user } = useAuth();
   const { isWhiteMode, toggleTheme } = useTheme();
   const navigate = useNavigate();
   const location = useLocation();

   const drawerRef = useRef(null);
   const drawerSheetRef = useRef(null);
   const openBtnRef = useRef(null);
   const searchDialogRef = useRef(null);
   const searchInputRef = useRef(null);
   const [drawerOpen, setDrawerOpen] = useState(false);
   const [bagBump, setBagBump] = useState(false);

   const cartCount = cart.filter((item) => item && item.product).reduce((acc, item) => acc + (item.quantity || 1), 0);

   useEffect(() => {
      if (lastAddedItem) {
         setBagBump(true);
         const t = setTimeout(() => setBagBump(false), 450);
         return () => clearTimeout(t);
      }
   }, [lastAddedItem]);

   useEffect(() => {
      const dialog = searchDialogRef.current;
      if (!dialog) return;
      if (isSearchOpen && !dialog.open) {
         try {
            if (typeof dialog.showModal === 'function') dialog.showModal();
            else dialog.setAttribute('open', '');
         } catch {
            dialog.setAttribute('open', '');
         }
         setTimeout(() => searchInputRef.current?.focus(), 40);
         if (allProducts.length === 0) fetchRecommendations();
      } else if (!isSearchOpen && dialog.open) {
         dialog.close();
      }
   }, [isSearchOpen, allProducts.length]);

   useEffect(() => {
      const dialog = searchDialogRef.current;
      if (!dialog) return;
      const onClose = () => setIsSearchOpen(false);
      dialog.addEventListener('close', onClose);
      return () => dialog.removeEventListener('close', onClose);
   }, []);

   const fetchRecommendations = async () => {
      setLoadingRecs(true);
      try {
         const [prodRes, catRes] = await Promise.all([
            api.get('/products?limit=100'),
            api.get('/categories')
         ]);
         setAllProducts(prodRes.data.data || []);
         setCategories(catRes.data.data || []);
      } catch (err) {
         console.error('Error fetching search recommendations:', err);
      } finally {
         setLoadingRecs(false);
      }
   };

   useEffect(() => {
      const drawer = drawerRef.current;
      if (!drawer) return;
      const onClose = () => setDrawerOpen(false);
      drawer.addEventListener('close', onClose);
      return () => drawer.removeEventListener('close', onClose);
   }, []);

   const openDrawer = () => {
      const drawer = drawerRef.current;
      if (!drawer) return;
      if (categories.length === 0) fetchRecommendations();
      try {
         if (typeof drawer.showModal === 'function' && !drawer.open) drawer.showModal();
         else drawer.setAttribute('open', '');
      } catch {
         drawer.setAttribute('open', '');
      }
      setDrawerOpen(true);
   };

   const closeDrawer = () => {
      const drawer = drawerRef.current;
      if (drawer) {
         try {
            if (drawer.open) drawer.close();
            else drawer.removeAttribute('open');
         } catch {
            drawer.removeAttribute('open');
         }
      }
      setDrawerOpen(false);
   };

   const handleSearchSubmit = (e) => {
      e.preventDefault();
      const q = searchQuery.trim();
      setIsSearchOpen(false);
      navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
   };

   const filteredProducts = searchQuery.trim()
      ? allProducts.filter((p) =>
           p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
           p.description?.toLowerCase().includes(searchQuery.toLowerCase())
        ).slice(0, 4)
      : allProducts.slice(0, 4);

   const searchCategories = useMemo(() => {
      const source = categories.length > 0
         ? categories.map((c) => c?.name).filter(Boolean)
         : ['T-Shirts', 'Shirts', 'Hoodies', 'Jackets', 'Denims', 'Trousers', 'Sale'];
      const seen = new Set();
      const out = [];
      source.forEach((name) => {
         const label = displayCategoryName(name);
         const key = canonicalCategoryKey(label);
         if (!label || seen.has(key)) return;
         seen.add(key);
         out.push(label);
      });
      return out;
   }, [categories]);

   const desktopLinks = [
      { label: 'Collection', to: '/products' },
      { label: 'T-Shirts', to: '/products?category=t-shirts' },
      { label: 'Shirts', to: '/products?category=shirts' },
      { label: 'Hoodies', to: '/products?category=hoodies' },
      { label: 'Jackets', to: '/products?category=jackets' }
   ];

   const isLinkActive = (to) => {
      return `${location.pathname}${location.search}` === to;
   };

   return (
      <>
         <SaleCountdown />
         {/* Top Announcement Bar: Free Shipping Above LKR 10,000 */}
         <div
            className={`w-full py-1.5 px-3 text-center border-b transition-colors duration-300 ${
               isWhiteMode
                  ? 'ls-keep-dark ls-keep-white bg-[#141414] text-white border-black/15'
                  : 'ls-keep-white bg-[#2D0001] text-white border-white/15'
            }`}
         >
            <p className="inline-flex items-center justify-center gap-2 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.16em]">
               <Truck size={12} className="text-[#E53935] shrink-0" />
               <span>Free Island-Wide Shipping Above LKR 10,000</span>
            </p>
         </div>

         <header className="sticky top-0 z-[90] ls-wave-header border-b transition-colors duration-300">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 relative flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-2 sm:gap-3">
               {/* Left: Mobile Menu + Compact Desktop Category Links */}
               <div className="flex items-center min-w-0 z-10">
                  <button
                     ref={openBtnRef}
                     type="button"
                     onClick={openDrawer}
                     aria-label="Open navigation menu"
                     aria-expanded={drawerOpen}
                     aria-controls="latest-smart-nav-drawer"
                     className="lg:hidden w-9 h-9 sm:w-11 sm:h-11 -ml-1 sm:-ml-2 border border-transparent hover:border-white/15 flex items-center justify-center text-white hover:bg-[#181818] transition-colors shrink-0"
                  >
                     <Menu size={21} />
                  </button>

                  <nav aria-label="Primary categories" className="hidden lg:flex items-center gap-4 xl:gap-5 min-w-0">
                     {desktopLinks.map((item) => {
                        const active = isLinkActive(item.to);
                        return (
                           <Link
                              key={item.label}
                              to={item.to}
                              className={`relative py-1 text-[11px] font-medium tracking-[0.11em] uppercase transition-colors whitespace-nowrap ${
                                 active ? 'text-white' : 'text-white/60 hover:text-white'
                              }`}
                           >
                              {item.label}
                              {active && (
                                 <span className="absolute inset-x-0 -bottom-0.5 h-[1.5px] bg-[#D71920]" aria-hidden="true" />
                              )}
                           </Link>
                        );
                     })}
                  </nav>
               </div>

               {/* Center: True Viewport-Centered Latest Smart BrandMark on Mobile & Desktop */}
               <div className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 flex justify-center shrink-0 pointer-events-auto">
                  <Link to="/" aria-label="Latest Smart Home" className="whitespace-nowrap px-1 sm:px-2">
                     <BrandMark className="text-[18px] sm:text-2xl" />
                  </Link>
               </div>

               {/* Right: Utility Tools (Theme Toggle + Search + Account + Shopping Bag) */}
               <div className="flex items-center justify-end gap-0 sm:gap-1.5 min-w-0 z-10">
                  <button
                     type="button"
                     onClick={toggleTheme}
                     aria-label={isWhiteMode ? 'Switch to Red Wave mode' : 'Switch to White mode'}
                     title={isWhiteMode ? 'Red Wave Mode' : 'White Mode'}
                     className="w-8 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors shrink-0"
                  >
                     {isWhiteMode ? <Waves size={16} strokeWidth={1.8} className="text-[#E53935]" /> : <Sun size={16} strokeWidth={1.8} />}
                  </button>

                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(true)}
                     aria-label="Search pieces"
                     className="w-8 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors shrink-0"
                  >
                     <Search size={17} strokeWidth={1.8} />
                  </button>

                  <Link
                     to={user?.role === 'admin' ? '/admin' : '/profile'}
                     aria-label={user ? 'Account profile' : 'Sign in'}
                     className="hidden sm:flex w-11 h-11 items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors shrink-0"
                  >
                     <User size={18} strokeWidth={1.8} />
                  </Link>

                  <button
                     type="button"
                     onClick={openCart}
                     aria-label={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                     className={`w-8 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-transform relative shrink-0 ${bagBump ? 'scale-110' : 'scale-100'}`}
                  >
                     <ShoppingBag size={17} strokeWidth={1.8} />
                     {cartCount > 0 && (
                        <span className="ls-keep-white absolute top-1 right-0.5 sm:top-1.5 sm:right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center bg-[#E53935] text-white tabular-nums leading-none shadow-sm">
                           {cartCount > 99 ? '99+' : cartCount}
                        </span>
                     )}
                  </button>
               </div>
            </div>
         </header>

         {/* INSTANT SEARCH MODAL (<dialog>) */}
         <dialog
            ref={searchDialogRef}
            aria-label="Search catalog"
            onClick={(e) => { if (e.target === searchDialogRef.current) setIsSearchOpen(false); }}
            className="fixed inset-x-0 top-0 bottom-auto m-0 w-full max-w-none bg-[#161616] text-white border-b border-white/20 p-0 shadow-2xl"
         >
            <div className="max-w-7xl mx-auto px-4 sm:px-8 py-5 space-y-6">
               <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border-b border-white/15 pb-3">
                  <Search size={20} className="text-[#D71920] shrink-0" />
                  <input
                     ref={searchInputRef}
                     type="search"
                     placeholder="Search tees, hoodies, jackets, chinos..."
                     className="flex-1 bg-transparent border-none text-base sm:text-lg font-medium text-white outline-none placeholder:text-white/35"
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                     <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-xs font-semibold text-white/50 hover:text-white px-2 py-1"
                     >
                        Clear
                     </button>
                  )}
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(false)}
                     aria-label="Close search"
                     className="w-10 h-10 border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:bg-[#1C1C1C]"
                  >
                     <X size={20} />
                  </button>
               </form>

               <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-4">
                  <div className="md:col-span-3 space-y-4">
                     <div className="flex items-center justify-between">
                        <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">
                           {searchQuery.trim() ? 'Matching Pieces' : 'Popular Pieces'}
                        </h2>
                        <Link
                           to={searchQuery.trim() ? `/products?search=${encodeURIComponent(searchQuery.trim())}` : '/products'}
                           onClick={() => setIsSearchOpen(false)}
                           className="text-xs font-bold text-white hover:text-[#D71920] flex items-center gap-1"
                        >
                           View All <ArrowRight size={13} />
                        </Link>
                     </div>

                     <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 border border-white/12 bg-[#1C1C1C] [&>*]:border-r [&>*]:border-b [&>*]:border-white/12 max-sm:[&>*:nth-child(2n)]:border-r-0 sm:[&>*:nth-child(4n)]:border-r-0 [&>*:nth-last-child(-n+2)]:border-b-0 sm:[&>*:nth-last-child(-n+4)]:border-b-0">
                        {loadingRecs ? (
                           [1, 2, 3, 4].map((i) => (
                              <div key={i} className="aspect-[3/4] bg-[#181818] animate-pulse" />
                           ))
                        ) : filteredProducts.length > 0 ? (
                           filteredProducts.map((product) => (
                              <Link
                                 key={product._id}
                                 to={`/products/${product._id}`}
                                 onClick={() => setIsSearchOpen(false)}
                                 className="group bg-[#1C1C1C]"
                              >
                                 <div className="aspect-[3/4] bg-[#141414] overflow-hidden">
                                    <img
                                       src={product.images?.[0] || getProductFallbackImage(product)}
                                       alt={product.name}
                                       onError={(e) => { e.currentTarget.src = getProductFallbackImage(product); }}
                                       className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                 </div>
                                 <div className="px-2.5 py-2 border-t border-white/10">
                                    <p className="text-xs font-medium text-white line-clamp-1">{product.name}</p>
                                 </div>
                              </Link>
                           ))
                        ) : (
                           <p className="col-span-full text-sm text-white/50 py-6">
                              No items match "{searchQuery}". Try searching another term or browse categories.
                           </p>
                        )}
                     </div>
                  </div>

                  <div className="space-y-3">
                     <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-white/50">Categories</h2>
                     <div className="flex flex-wrap md:flex-col gap-1.5">
                        {searchCategories.map((catName) => (
                           <Link
                              key={catName}
                              to={`/products?category=${encodeURIComponent(catName === 'T-Shirts' ? 't-shirts' : catName.toLowerCase())}`}
                              onClick={() => setIsSearchOpen(false)}
                              className="px-3 py-2 bg-[#1C1C1C] border border-white/10 text-xs font-semibold text-white/80 hover:text-white hover:border-[#D71920] flex items-center justify-between group"
                           >
                              <span>{catName}</span>
                              <ArrowRight size={12} className="hidden md:block opacity-0 group-hover:opacity-100 transition-opacity" />
                           </Link>
                        ))}
                     </div>
                  </div>
               </div>
            </div>
         </dialog>

         {/* MOBILE NAVIGATION DRAWER (<dialog>) */}
         <dialog
            ref={drawerRef}
            id="latest-smart-nav-drawer"
            aria-label="Mobile navigation menu"
            onClick={(e) => {
               if (drawerSheetRef.current && !drawerSheetRef.current.contains(e.target)) {
                  closeDrawer();
               }
            }}
            className="latest-smart-drawer"
         >
            <nav ref={drawerSheetRef} aria-label="Mobile menu" className="latest-smart-drawer-sheet">
               <div className="px-5 h-16 border-b border-white/15 flex items-center justify-between shrink-0 bg-[#1C1C1C]">
                  <Link to="/" onClick={closeDrawer} aria-label="Latest Smart Home">
                     <BrandMark className="text-base" />
                  </Link>
                  <button
                     type="button"
                     autoFocus
                     onClick={closeDrawer}
                     aria-label="Close menu"
                     className="w-10 h-10 border border-white/15 flex items-center justify-center text-white/70 hover:text-white hover:bg-[#161616]"
                  >
                     <X size={20} />
                  </button>
               </div>

               <div className="p-5 space-y-6 flex-1 overflow-y-auto">
                  {/* Profile / Account Quick Card in Mobile Menu */}
                  <div className="border border-white/15 bg-[#161616] p-3.5 space-y-2">
                     <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">
                        {user ? 'Signed In' : 'Customer Account'}
                     </p>
                     <Link
                        to={user ? '/profile' : '/login'}
                        onClick={closeDrawer}
                        className="flex items-center justify-between gap-3 py-1 text-sm font-bold text-white hover:text-[#E53935] transition-colors"
                     >
                        <span className="inline-flex items-center gap-2.5 min-w-0">
                           <span className="w-8 h-8 border border-white/15 bg-[#1C1C1C] flex items-center justify-center shrink-0">
                              <User size={15} className="text-[#E53935]" />
                           </span>
                           <span className="truncate">
                              {user ? (user.name || 'My Profile') : 'Sign In / Profile'}
                           </span>
                        </span>
                        <ArrowRight size={15} className="text-white/40 shrink-0" />
                     </Link>
                     {user?.role && user.role !== 'user' && (
                        <Link
                           to="/admin"
                           onClick={closeDrawer}
                           className="block pt-2 mt-1 border-t border-white/10 text-xs font-semibold uppercase tracking-[0.14em] text-[#E53935] hover:underline"
                        >
                           Open Admin Dashboard →
                        </Link>
                     )}
                  </div>

                  <div className="space-y-1">
                     <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Shop</p>
                     {desktopLinks.map((item) => (
                        <Link
                           key={item.label}
                           to={item.to}
                           onClick={closeDrawer}
                           className="flex items-center justify-between px-3 py-3 border border-transparent hover:border-white/15 text-sm font-bold text-white/90 hover:bg-[#1C1C1C] hover:text-white"
                        >
                           <span>{item.label}</span>
                           <ArrowRight size={15} className="text-white/35" />
                        </Link>
                     ))}
                  </div>

                  <div className="border-t border-white/15 pt-5 space-y-1">
                     <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Support &amp; Info</p>
                     {[
                        { name: 'My Profile & Orders', link: '/profile' },
                        { name: 'Visit Our Store', link: '/#showroom' },
                        { name: 'Contact Us', link: '/contact' },
                        { name: 'FAQ', link: '/faq' },
                        { name: 'Privacy Policy', link: '/privacy-policy' }
                     ].map((item) => (
                        <Link
                           key={item.name}
                           to={item.link}
                           onClick={closeDrawer}
                           className="flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-white/70 hover:bg-[#1C1C1C] hover:text-white"
                        >
                           <span>{item.name}</span>
                           <ArrowRight size={13} className="text-white/30" />
                        </Link>
                     ))}
                  </div>
               </div>

               <div className="p-5 border-t border-white/15 bg-[#1C1C1C] space-y-2.5">
                  <button
                     type="button"
                     onClick={toggleTheme}
                     className="btn-brand-outline w-full py-2.5"
                  >
                     {isWhiteMode ? <Waves size={14} className="text-[#E53935]" /> : <Sun size={14} />}
                     {isWhiteMode ? 'Switch to Red Wave Mode' : 'Switch to White Mode'}
                  </button>
                  <button
                     type="button"
                     onClick={() => {
                        closeDrawer();
                        openCart();
                     }}
                     className="btn-brand w-full"
                  >
                     <ShoppingBag size={15} />
                     Shopping Bag ({cartCount})
                  </button>
               </div>
            </nav>
         </dialog>
      </>
   );
}
