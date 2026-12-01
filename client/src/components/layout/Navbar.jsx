import React, { useState, useEffect, useRef } from 'react';
import { ShoppingBag, User, Search, Menu, LogOut, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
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

   const drawerRef = useRef(null);
   const drawerScrollerRef = useRef(null);
   const drawerSheetRef = useRef(null);
   const searchDialogRef = useRef(null);
   const searchInputRef = useRef(null);
   const [drawerOpen, setDrawerOpen] = useState(false);
   const [bagBump, setBagBump] = useState(false);

   const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

   // Load categories once for live navigation links
   useEffect(() => {
      api.get('/categories')
         .then((res) => setCategories(res.data?.data || []))
         .catch(() => {});
   }, []);

   useEffect(() => {
      if (lastAddedItem) {
         setBagBump(true);
         const t = setTimeout(() => setBagBump(false), 400);
         return () => clearTimeout(t);
      }
   }, [lastAddedItem]);

   // Search dialog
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

   // Native <dialog> Swipe Navigation Drawer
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

   const topCategories = categories.slice(0, 4).map((c) => ({
      label: c.name,
      to: `/products?category=${encodeURIComponent(c.name.toLowerCase())}`,
      accent: c.name.toLowerCase() === 'sale'
   }));

   const navLinks = [
      { label: 'Shop All', to: '/products' },
      ...topCategories,
      { label: 'Showroom', to: '/#showroom' }
   ];

   return (
      <>
         <header className="sticky top-0 z-[90] bg-[#1C1C1C]/95 backdrop-blur-sm border-b border-white/15">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
               {/* Left: Mobile Menu + Desktop Links */}
               <div className="flex-1 flex items-center min-w-0">
                  <button
                     type="button"
                     onClick={openDrawer}
                     aria-label="Open menu"
                     aria-expanded={drawerOpen}
                     aria-controls="latest-smart-drawer"
                     className="lg:hidden min-h-[40px] px-2.5 -ml-2 border border-white/15 bg-[#161616] flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white hover:border-white/40 transition-colors"
                  >
                     <Menu size={17} />
                     <span className="hidden xs:inline">Menu</span>
                  </button>

                  <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-5">
                     {navLinks.map((item) => (
                        <Link
                           key={item.label}
                           to={item.to}
                           className={
                              item.accent
                                 ? 'text-xs font-bold uppercase tracking-[0.12em] text-[#E53935] hover:text-white transition-colors whitespace-nowrap'
                                 : 'text-xs font-semibold uppercase tracking-[0.12em] text-white/75 hover:text-white transition-colors whitespace-nowrap'
                           }
                        >
                           {item.label}
                        </Link>
                     ))}
                  </nav>
               </div>

               {/* Center: Brand Wordmark */}
               <div className="flex-none flex justify-center">
                  <Link to="/" className="text-base sm:text-lg md:text-xl whitespace-nowrap">
                     <BrandMark />
                  </Link>
               </div>

               {/* Right: Search, Account, Notifications, Bag */}
               <div className="flex-1 flex items-center justify-end gap-1.5 sm:gap-2 min-w-0">
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(true)}
                     aria-label="Search products"
                     className="min-h-[40px] px-2.5 sm:px-3 border border-white/15 bg-[#161616] flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white hover:border-white/35 transition-colors"
                  >
                     <Search size={15} />
                     <span className="hidden sm:inline">Search</span>
                  </button>

                  <Link
                     to={user?.role === 'admin' ? '/admin' : '/profile'}
                     aria-label={user ? 'Account' : 'Sign in'}
                     className="hidden sm:flex min-h-[40px] px-3 border border-white/15 bg-[#161616] items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white hover:border-white/35 transition-colors"
                  >
                     <User size={15} />
                     <span className="hidden md:inline">{user ? 'Account' : 'Sign In'}</span>
                  </Link>

                  <NotificationBell />

                  <button
                     type="button"
                     onClick={openCart}
                     aria-label={`Shopping bag, ${cartCount} items`}
                     className={`min-h-[40px] px-3 border border-white/15 bg-[#161616] hover:border-[#E53935] flex items-center gap-2 text-xs font-bold text-white transition-transform ${bagBump ? 'scale-105 border-[#E53935]' : 'scale-100'}`}
                  >
                     <ShoppingBag size={15} />
                     <span className="hidden sm:inline">Bag</span>
                     <span className="min-w-[20px] h-5 px-1 bg-[#E53935] text-white text-[11px] font-extrabold flex items-center justify-center tabular-nums">
                        {cartCount > 99 ? '99+' : cartCount}
                     </span>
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
            className="fixed inset-x-0 top-0 bottom-auto m-0 w-full max-w-none bg-[#161616] text-white border-b border-white/20 p-0 rounded-none"
         >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 space-y-6">
               <form onSubmit={handleSearchSubmit} className="flex items-center gap-3 border border-white/20 bg-[#1C1C1C] px-3.5 py-2.5">
                  <Search size={18} className="text-[#E53935] shrink-0" />
                  <input
                     ref={searchInputRef}
                     type="search"
                     placeholder="Search products..."
                     className="flex-1 bg-transparent border-none text-sm sm:text-base font-medium text-white outline-none placeholder:text-white/35"
                     value={searchQuery}
                     onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                     <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="text-xs font-semibold text-white/55 hover:text-white px-2"
                     >
                        Clear
                     </button>
                  )}
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(false)}
                     aria-label="Close search"
                     className="w-9 h-9 flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10"
                  >
                     <X size={18} />
                  </button>
               </form>

               <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-3">
                  <div className="md:col-span-3 space-y-4">
                     <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white/55">
                           {searchQuery.trim() ? 'Matching Products' : 'Featured Products'}
                        </h2>
                        <Link
                           to={searchQuery.trim() ? `/products?search=${encodeURIComponent(searchQuery.trim())}` : '/products'}
                           onClick={() => setIsSearchOpen(false)}
                           className="text-xs font-bold text-white hover:text-[#E53935] flex items-center gap-1"
                        >
                           View All <ArrowRight size={13} />
                        </Link>
                     </div>

                     <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {loadingRecs ? (
                           [1, 2, 3, 4].map((i) => (
                              <div key={i} className="space-y-2 animate-pulse">
                                 <div className="aspect-[3/4] bg-[#222222]" />
                                 <div className="h-3 w-2/3 bg-[#222222]" />
                              </div>
                           ))
                        ) : filteredProducts.length > 0 ? (
                           filteredProducts.map((product) => (
                              <Link
                                 key={product._id}
                                 to={`/products/${product._id}`}
                                 onClick={() => setIsSearchOpen(false)}
                                 className="group border border-white/10 bg-[#1C1C1C] hover:border-white/30 transition-colors"
                              >
                                 <div className="aspect-[3/4] bg-[#222222] overflow-hidden border-b border-white/10">
                                    <img
                                       src={product.images?.[0] || getProductFallbackImage(product)}
                                       alt={product.name}
                                       onError={(e) => { e.currentTarget.src = getProductFallbackImage(product); }}
                                       className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                 </div>
                                 <div className="p-2.5">
                                    <p className="text-xs font-bold text-white line-clamp-1">{product.name}</p>
                                    <p className="text-xs text-white/60 mt-0.5">
                                       LKR {(product.salePrice > 0 ? product.salePrice : product.price).toLocaleString()}
                                    </p>
                                 </div>
                              </Link>
                           ))
                        ) : (
                           <p className="col-span-full text-sm text-white/55 py-6">
                              No products matched "{searchQuery}".
                           </p>
                        )}
                     </div>
                  </div>

                  <div className="space-y-3">
                     <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-white/55 border-b border-white/10 pb-2">
                        Categories
                     </h2>
                     <div className="flex flex-wrap md:flex-col gap-2">
                        {categories.map((cat) => (
                           <Link
                              key={cat._id}
                              to={`/products?category=${encodeURIComponent(cat.name.toLowerCase())}`}
                              onClick={() => setIsSearchOpen(false)}
                              className="px-3 py-2 md:px-0 md:py-1.5 bg-[#1C1C1C] md:bg-transparent border border-white/10 md:border-0 text-xs font-semibold text-white/80 hover:text-[#E53935] flex items-center justify-between"
                           >
                              <span>{cat.name}</span>
                              <ArrowRight size={12} className="hidden md:block" />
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
            id="latest-smart-drawer"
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
                     <Link to="/" onClick={closeDrawer} className="text-base">
                        <BrandMark />
                     </Link>
                     <button
                        type="button"
                        autoFocus
                        onClick={closeDrawer}
                        aria-label="Close menu"
                        className="w-10 h-10 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10"
                     >
                        <X size={20} />
                     </button>
                  </div>

                  <div className="p-5 space-y-6 flex-1 overflow-y-auto">
                     <div className="space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45 pb-2">Shop</p>
                        {navLinks.map((item) => (
                           <Link
                              key={item.label}
                              to={item.to}
                              onClick={closeDrawer}
                              className="flex items-center justify-between px-3 py-3 border border-white/10 bg-[#1C1C1C] text-xs font-bold uppercase tracking-wider text-white hover:border-[#E53935]"
                           >
                              <span className={item.accent ? 'text-[#E53935]' : ''}>{item.label}</span>
                              <ArrowRight size={14} className="text-white/40" />
                           </Link>
                        ))}
                     </div>

                     <div className="border-t border-white/15 pt-5 space-y-1">
                        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/45 pb-2">Customer Care</p>
                        {[
                           { name: 'My Account & Orders', link: '/profile' },
                           { name: 'Contact Us', link: '/contact' },
                           { name: 'FAQ', link: '/faq' },
                           { name: 'Shipping Policy', link: '/shipping-policy' },
                           { name: 'Returns & Exchanges', link: '/return-policy' }
                        ].map((item) => (
                           <Link
                              key={item.name}
                              to={item.link}
                              onClick={closeDrawer}
                              className="flex items-center justify-between px-3 py-2.5 text-xs font-semibold text-white/75 hover:bg-white/5 hover:text-white"
                           >
                              <span>{item.name}</span>
                              <ArrowRight size={13} className="text-white/35" />
                           </Link>
                        ))}
                     </div>
                  </div>

                  <div className="p-5 border-t border-white/15 bg-[#1C1C1C]">
                     {user ? (
                        <button
                           type="button"
                           onClick={handleLogout}
                           className="w-full min-h-[44px] border border-white/20 text-xs font-bold uppercase tracking-wider text-white/85 hover:text-white hover:border-[#E53935] flex items-center justify-center gap-2"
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
