import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, User, Search, Menu, LogOut, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { NotificationBell } from '../NotificationBell';
import { BrandMark } from '../ui/BrandMark';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import api from '../../services/api';

export function Navbar() {
   const [isSearchOpen, setIsSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [allProducts, setAllProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loadingRecs, setLoadingRecs] = useState(false);

   const { cart, openCart, lastAddedItem } = useCart();
   const { user, logout } = useAuth();
   const navigate = useNavigate();
   const location = useLocation();

   const drawerRef = useRef(null);
   const drawerScrollerRef = useRef(null);
   const drawerSheetRef = useRef(null);
   const openBtnRef = useRef(null);
   const searchDialogRef = useRef(null);
   const searchInputRef = useRef(null);
   const [drawerOpen, setDrawerOpen] = useState(false);
   const [bagBump, setBagBump] = useState(false);

   const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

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
         dialog.showModal();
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
      const scroller = drawerScrollerRef.current;
      const sheet = drawerSheetRef.current;
      if (!drawer || !scroller || !sheet) return;

      const visibleThreshold = Math.max(0.01, 1 / (window.innerWidth || 375));
      const observer = new IntersectionObserver(
         (entries) => {
            const entry = entries[entries.length - 1];
            if (!entry) return;
            if (entry.intersectionRatio < visibleThreshold && drawer.open) {
               drawer.close();
               setDrawerOpen(false);
            } else if (entry.intersectionRatio >= 0.99) {
               setDrawerOpen(true);
            }
         },
         { root: drawer, threshold: [visibleThreshold, 1] }
      );
      observer.observe(sheet);

      let removeScrollFallback = null;
      if (!CSS.supports('animation-timeline: scroll()')) {
         const onScroll = () => {
            const width = sheet.offsetWidth || 300;
            const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
            drawer.style.setProperty('--drawer-backdrop', String(ratio));
         };
         scroller.addEventListener('scroll', onScroll, { passive: true });
         removeScrollFallback = () => scroller.removeEventListener('scroll', onScroll);
      }

      const onCancel = (e) => {
         if (e.cancelable) {
            e.preventDefault();
            closeDrawer();
         }
      };
      drawer.addEventListener('cancel', onCancel);

      return () => {
         observer.disconnect();
         removeScrollFallback?.();
         drawer.removeEventListener('cancel', onCancel);
      };
   }, []);

   const openDrawer = async () => {
      const drawer = drawerRef.current;
      const scroller = drawerScrollerRef.current;
      if (!drawer || !scroller) return;

      if (categories.length === 0) fetchRecommendations();
      drawer.showModal();
      setDrawerOpen(true);

      if (!CSS.supports('scroll-initial-target', 'nearest')) {
         scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' });
         await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      }
      scroller.scrollTo({ left: 0, behavior: 'auto' });
   };

   const closeDrawer = () => {
      const scroller = drawerScrollerRef.current;
      if (scroller) {
         scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
      } else {
         drawerRef.current?.close();
         setDrawerOpen(false);
      }
   };

   const handleLogout = () => {
      logout();
      closeDrawer();
      navigate('/login');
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

   const desktopLinks = [
      { label: 'Shop', to: '/products' },
      { label: 'T-Shirts', to: '/products?category=t-shirts' },
      { label: 'Shirts', to: '/products?category=shirts' },
      { label: 'Hoodies', to: '/products?category=hoodies' },
      { label: 'Jackets', to: '/products?category=jackets' },
      { label: 'Showroom', to: '/#showroom' }
   ];

   const isLinkActive = (to) => {
      if (to === '/#showroom') return location.hash === '#showroom';
      return `${location.pathname}${location.search}` === to;
   };

   return (
      <>
         <header className="sticky top-0 z-[90] bg-[#1C1C1C]/95 backdrop-blur-md border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
               {/* Left: Mobile Menu + Desktop Category Links */}
               <div className="flex-1 flex items-center min-w-0">
                  <button
                     ref={openBtnRef}
                     type="button"
                     onClick={openDrawer}
                     aria-label="Open navigation menu"
                     aria-expanded={drawerOpen}
                     aria-controls="latest-smart-nav-drawer"
                     className="lg:hidden w-11 h-11 -ml-2 border border-transparent hover:border-white/15 flex items-center justify-center text-white hover:bg-[#181818] transition-colors"
                  >
                     <Menu size={21} />
                  </button>

                  <nav aria-label="Primary categories" className="hidden lg:flex items-center gap-6">
                     {desktopLinks.map((item) => {
                        const active = isLinkActive(item.to);
                        return (
                           <Link
                              key={item.label}
                              to={item.to}
                              className={`relative py-1 text-xs font-medium tracking-[0.12em] uppercase transition-colors whitespace-nowrap ${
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

               {/* Center: Latest Smart BrandMark */}
               <div className="flex-none flex justify-center">
                  <Link to="/" aria-label="Latest Smart Home" className="whitespace-nowrap">
                     <BrandMark className="text-base sm:text-xl" />
                  </Link>
               </div>

               {/* Right: Utility Tools */}
               <div className="flex-1 flex items-center justify-end gap-1 sm:gap-2 min-w-0">
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(true)}
                     aria-label="Search products"
                     className="w-11 h-11 flex items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors"
                  >
                     <Search size={19} strokeWidth={1.8} />
                  </button>

                  <Link
                     to={user?.role === 'admin' ? '/admin' : '/profile'}
                     aria-label={user ? 'Account profile' : 'Sign in'}
                     className="hidden sm:flex w-11 h-11 items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors"
                  >
                     <User size={19} strokeWidth={1.8} />
                  </Link>

                  <NotificationBell />

                  <button
                     type="button"
                     onClick={openCart}
                     aria-label={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                     className={`w-11 h-11 flex items-center justify-center text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-transform relative ${bagBump ? 'scale-110' : 'scale-100'}`}
                  >
                     <ShoppingBag size={19} strokeWidth={1.8} />
                     {cartCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 text-[10px] font-extrabold flex items-center justify-center bg-[#D71920] text-white">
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
            closedby="any"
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

                     <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {loadingRecs ? (
                           [1, 2, 3, 4].map((i) => (
                              <div key={i} className="space-y-2 animate-pulse">
                                 <div className="aspect-[3/4] bg-[#1C1C1C] border border-white/10" />
                                 <div className="h-3 w-2/3 bg-[#1C1C1C]" />
                              </div>
                           ))
                        ) : filteredProducts.length > 0 ? (
                           filteredProducts.map((product) => (
                              <Link
                                 key={product._id}
                                 to={`/products/${product._id}`}
                                 onClick={() => setIsSearchOpen(false)}
                                 className="group space-y-2 border border-white/10 bg-[#1C1C1C] p-2 hover:border-white/30 transition-colors"
                              >
                                 <div className="aspect-[3/4] bg-[#141414] overflow-hidden">
                                    <img
                                       src={product.images?.[0] || getProductFallbackImage(product)}
                                       alt={product.name}
                                       onError={(e) => { e.currentTarget.src = getProductFallbackImage(product); }}
                                       className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                 </div>
                                 <div>
                                    <p className="text-xs font-bold text-white line-clamp-1">{product.name}</p>
                                    <p className="text-xs text-white/60">
                                       LKR {(product.salePrice > 0 ? product.salePrice : product.price).toLocaleString()}
                                    </p>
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
                        {(categories.length > 0
                           ? categories.map((c) => c.name)
                           : ['T-Shirts', 'Shirts', 'Hoodies', 'Jackets', 'Premium Polos', 'Premium Chinos', 'Sale']
                        ).map((catName) => (
                           <Link
                              key={catName}
                              to={`/products?category=${encodeURIComponent(catName.toLowerCase())}`}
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

         {/* MOBILE SWIPE NAVIGATION DRAWER (<dialog>) */}
         <dialog
            ref={drawerRef}
            id="latest-smart-nav-drawer"
            aria-label="Mobile navigation menu"
            onClick={(e) => {
               if (drawerSheetRef.current && !drawerSheetRef.current.contains(e.target)) {
                  closeDrawer();
               }
            }}
            className="luzzio-drawer"
         >
            <div ref={drawerScrollerRef} className="luzzio-drawer-scroller">
               <nav ref={drawerSheetRef} aria-label="Mobile menu" className="luzzio-drawer-sheet">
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
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Shop</p>
                        {desktopLinks.map((item) => (
                           <Link
                              key={item.label}
                              to={item.to}
                              onClick={closeDrawer}
                              className="flex items-center justify-between px-3 py-3 border border-transparent hover:border-white/15 text-sm font-bold text-white/90 hover:bg-[#1C1C1C] hover:text-white"
                           >
                              <span className={item.accent ? 'text-[#D71920]' : ''}>{item.label}</span>
                              <ArrowRight size={15} className="text-white/35" />
                           </Link>
                        ))}
                     </div>

                     <div className="border-t border-white/15 pt-5 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Client Care</p>
                        {[
                           { name: 'Track Order / Account', link: '/profile' },
                           { name: 'Physical Showroom', link: '/#showroom' },
                           { name: 'Contact Concierge', link: '/contact' },
                           { name: 'FAQ', link: '/faq' },
                           { name: 'Shipping Policy', link: '/shipping-policy' },
                           { name: 'Returns & Exchanges', link: '/return-policy' }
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

                  <div className="p-5 border-t border-white/15 bg-[#1C1C1C] space-y-3">
                     {user ? (
                        <button
                           type="button"
                           onClick={handleLogout}
                           className="w-full min-h-[44px] border border-white/20 text-xs font-bold uppercase tracking-wider text-white/80 hover:text-white hover:border-[#D71920] flex items-center justify-center gap-2"
                        >
                           <LogOut size={15} /> Sign Out
                        </button>
                     ) : (
                        <Link
                           to="/login"
                           onClick={closeDrawer}
                           className="btn-brand w-full"
                        >
                           Sign In / Register
                        </Link>
                     )}
                  </div>
               </nav>
            </div>
         </dialog>
      </>
   );
}
