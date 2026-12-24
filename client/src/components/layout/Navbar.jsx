import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, User, Search, Menu, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandMark } from '../ui/BrandMark';
import { VipMark } from '../ui/VipMark';
import { PrivateOfferBar } from '../ui/PrivateOfferBar';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError } from '../../utils/imageOptimizer';
import { productStage } from '../../utils/productStage';
import { advisorLink } from '../../utils/clientService';
import api from '../../services/api';
import { productMatchesCategory } from '../../utils/categories';

const NAV_CATEGORIES = [
   { label: 'T-Shirts', slug: 't-shirts' },
   { label: 'Shirts', slug: 'shirts' },
   { label: 'Trousers', slug: 'trousers' },
   { label: 'Denims', slug: 'denims' },
   { label: 'Hoodies', slug: 'hoodies' },
   { label: 'Jackets', slug: 'jackets' }
];

export function Navbar() {
   const [catalogue, setCatalogue] = useState([]);
   const [isSearchOpen, setIsSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [allProducts, setAllProducts] = useState([]);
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
   const [atTop, setAtTop] = useState(true);
   const isHome = location.pathname === '/';
   const overHero = isHome && atTop;

   useEffect(() => {
      const onScroll = () => setAtTop(window.scrollY < 90);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
      return () => window.removeEventListener('scroll', onScroll);
   }, [location.pathname]);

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

   useEffect(() => {
      let active = true;
      api.get('/products?limit=1000')
         .then((res) => { if (active) setCatalogue(res.data?.data || []); })
         .catch(() => {});
      return () => { active = false; };
   }, []);

   const fetchRecommendations = async () => {
      setLoadingRecs(true);
      try {
         const prodRes = await api.get('/products?limit=100');
         setAllProducts(prodRes.data.data || []);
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

   // Only link to categories that have something in them
   const desktopLinks = [
      { label: 'Collection', to: '/products' },
      ...NAV_CATEGORIES
         .filter((c) => catalogue.some((p) => productMatchesCategory(p, c.slug)))
         .slice(0, 4)
         .map((c) => ({ label: c.label, to: `/products?category=${c.slug}` }))
   ];

   const isLinkActive = (to) => {
      return `${location.pathname}${location.search}` === to;
   };

   return (
      <>
         <PrivateOfferBar />

         <header className={`ls-keep-dark sticky top-0 z-[90] ls-wave-header border-b ${isHome ? 'lx-header-home' : ''} ${overHero ? 'lx-over ls-keep-white' : ''}`}>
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
                     className="lg:hidden w-9 h-9 sm:w-11 sm:h-11 -ml-1 sm:-ml-2 flex items-center justify-center text-white hover:bg-[#181818] transition-colors shrink-0"
                  >
                     <Menu size={21} strokeWidth={1.4} />
                  </button>

                  <nav aria-label="Primary categories" className="hidden lg:flex items-center gap-4 xl:gap-5 min-w-0">
                     {desktopLinks.map((item) => {
                        const active = isLinkActive(item.to);
                        return (
                           <Link
                              key={item.label}
                              to={item.to}
                              className={`relative py-1 text-[13px] transition-colors whitespace-nowrap ${
                                 active ? 'text-white' : 'text-white/60 hover:text-white'
                              }`}
                           >
                              {item.label}
                              {active && (
                                 <span className="absolute inset-x-0 -bottom-0.5 h-px bg-current" aria-hidden="true" />
                              )}
                           </Link>
                        );
                     })}
                  </nav>
               </div>

               {/* Center: True Viewport-Centered Latest Smart BrandMark on Mobile & Desktop */}
               <div className="absolute left-1/2 -translate-x-1/2 lg:static lg:translate-x-0 flex justify-center shrink-0 pointer-events-auto">
                  <Link to="/" aria-label="Latest Smart Home" className="whitespace-nowrap px-1 sm:px-2">
                     <span className="lx-lockup">
                        <BrandMark bare={overHero} className="text-[18px] sm:text-2xl" />
                        <VipMark className="lx-vip-header" />
                     </span>
                  </Link>
               </div>

               {/* Right: Utility Tools (Theme Toggle + Search + Account + Shopping Bag) */}
               <div className="flex items-center justify-end gap-0 sm:gap-1.5 min-w-0 z-10">
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(true)}
                     aria-label="Search pieces"
                     className="w-8 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] transition-colors shrink-0"
                  >
                     <Search size={17} strokeWidth={1.4} />
                  </button>

                  <Link
                     to={user?.role === 'admin' ? '/admin' : '/profile'}
                     aria-label={user ? 'Account profile' : 'Sign in'}
                     className="hidden sm:flex w-11 h-11 items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] transition-colors shrink-0"
                  >
                     <User size={18} strokeWidth={1.4} />
                  </Link>

                  <button
                     type="button"
                     onClick={openCart}
                     aria-label={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                     className={`w-8 h-9 sm:w-11 sm:h-11 flex items-center justify-center text-white hover:bg-[#161616] transition-transform relative shrink-0 ${bagBump ? 'scale-110' : 'scale-100'}`}
                  >
                     <span className="lx-bag-icon">
                        <ShoppingBag size={18} strokeWidth={1.4} />
                        {cartCount > 0 && <span className="lx-count">{cartCount > 99 ? '99+' : cartCount}</span>}
                     </span>
                  </button>
               </div>
            </div>
         </header>

         <dialog
            ref={searchDialogRef}
            aria-label="Search the collection"
            onClick={(e) => { if (e.target === searchDialogRef.current) setIsSearchOpen(false); }}
            className="lx-search fixed inset-x-0 top-0 bottom-auto m-0 w-full max-w-none p-0"
         >
            <div className="lx-search-inner">
               <form onSubmit={handleSearchSubmit}>
                  <input
                     ref={searchInputRef}
                     type="search"
                     aria-label="Search"
                     placeholder="What are you looking for?"
                     className="lx-serif"
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <button type="button" onClick={() => setIsSearchOpen(false)} aria-label="Close search"><X size={26} strokeWidth={1.2} /></button>
               </form>

               {!loadingRecs && filteredProducts.length === 0 ? (
                  <p>Nothing matches “{searchQuery}”. <a href={advisorLink(`Hello Latest Smart, I am looking for ${searchQuery}.`)} target="_blank" rel="noopener noreferrer" className="lx-inline">Ask your advisor to find it</a></p>
               ) : (
                  <div className="lx-search-pieces">
                     {filteredProducts.map((product) => {
                        const fallback = getProductFallbackImage(product);
                        return (
                           <Link key={product._id} to={`/products/${product._id}`} onClick={() => setIsSearchOpen(false)}>
                              <span className="lx-lit lx-bag-photo" style={productStage(product)}>
                                 <img src={toThumbnailImageSrc(product.images?.[0] || fallback)} alt="" decoding="async" onError={(e) => handleImageError(e, fallback)} />
                              </span>
                              {product.name}
                           </Link>
                        );
                     })}
                  </div>
               )}

               <nav aria-label="Browse">
                  {desktopLinks.map((item) => (
                     <Link key={item.label} to={item.to} onClick={() => setIsSearchOpen(false)}>{item.label}</Link>
                  ))}
               </nav>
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
            <nav ref={drawerSheetRef} aria-label="Mobile menu" className="latest-smart-drawer-sheet lx-menu">
               <div className="lx-menu-top">
                  <Link to="/" onClick={closeDrawer} aria-label="Latest Smart Home"><BrandMark bare className="text-lg" /><VipMark /></Link>
                  <button type="button" autoFocus onClick={closeDrawer} aria-label="Close menu"><X size={24} strokeWidth={1.2} /></button>
               </div>

               <div className="lx-menu-main lx-serif">
                  {desktopLinks.map((item) => (
                     <Link key={item.label} to={item.to} onClick={closeDrawer}>{item.label}</Link>
                  ))}
                  <Link to={user ? '/profile' : '/login'} onClick={closeDrawer}>{user ? 'My account' : 'Sign in'}</Link>
               </div>

               <div className="lx-menu-foot">
                  {user?.role && user.role !== 'user' && <Link to="/admin" onClick={closeDrawer}>Admin dashboard</Link>}
                  <a href={advisorLink()} target="_blank" rel="noopener noreferrer">Speak with your advisor</a>
                  <Link to="/#showroom" onClick={closeDrawer}>Visit us</Link>
                  <Link to="/faq" onClick={closeDrawer}>Questions</Link>
                  <button type="button" onClick={toggleTheme}>{isWhiteMode ? 'Dark red view' : 'Light view'}</button>
               </div>
            </nav>
         </dialog>
      </>
   );
}
