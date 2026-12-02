import React, { useState, useEffect, useRef } from 'react';
import { Heart, ShoppingBag, User, Search, Menu, X, ArrowRight } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useFavorites } from '../../context/FavoritesContext';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../ui/BrandMark';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import api from '../../services/api';

export function Navbar() {
   const [isSearchOpen, setIsSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [allProducts, setAllProducts] = useState([]);
   const [categories, setCategories] = useState([]);
   const [loadingRecs, setLoadingRecs] = useState(false);

   const { favorites, openDrawer: openFavorites, lastFavorited } = useFavorites();
   const { cart, openCart, lastAddedItem } = useCart();
   const { user } = useAuth();
   const navigate = useNavigate();
   const location = useLocation();

   const drawerRef = useRef(null);
   const drawerScrollerRef = useRef(null);
   const drawerSheetRef = useRef(null);
   const openBtnRef = useRef(null);
   const searchDialogRef = useRef(null);
   const searchInputRef = useRef(null);
   const [drawerOpen, setDrawerOpen] = useState(false);
   const [favBump, setFavBump] = useState(false);
   const [bagBump, setBagBump] = useState(false);

   const favCount = favorites.filter((item) => item && item.product).length;
   const cartCount = cart.filter((item) => item && item.product).reduce((acc, item) => acc + (item.quantity || 1), 0);

   useEffect(() => {
      if (lastAddedItem) {
         setBagBump(true);
         const t = setTimeout(() => setBagBump(false), 450);
         return () => clearTimeout(t);
      }
   }, [lastAddedItem]);

   useEffect(() => {
      if (lastFavorited) {
         setFavBump(true);
         const t = setTimeout(() => setFavBump(false), 450);
         return () => clearTimeout(t);
      }
   }, [lastFavorited]);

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
         <header className="sticky top-0 z-[90] bg-[#1C1C1C]/95 backdrop-blur-md border-b border-white/10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
               {/* Left: Mobile Menu + Compact Desktop Category Links */}
               <div className="flex items-center min-w-0">
                  <button
                     ref={openBtnRef}
                     type="button"
                     onClick={openDrawer}
                     aria-label="Open navigation menu"
                     aria-expanded={drawerOpen}
                     aria-controls="latest-smart-nav-drawer"
                     className="lg:hidden w-11 h-11 -ml-2 border border-transparent hover:border-white/15 flex items-center justify-center text-white hover:bg-[#181818] transition-colors shrink-0"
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

               {/* Center: Latest Smart BrandMark */}
               <div className="flex justify-center shrink-0">
                  <Link to="/" aria-label="Latest Smart Home" className="whitespace-nowrap px-2">
                     <BrandMark className="text-base sm:text-xl" />
                  </Link>
               </div>

               {/* Right: Utility Tools (Search + Account + Heart + Shopping Bag) */}
               <div className="flex items-center justify-end gap-0.5 sm:gap-1.5 min-w-0">
                  <button
                     type="button"
                     onClick={() => setIsSearchOpen(true)}
                     aria-label="Search pieces"
                     className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-white/80 hover:text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-colors shrink-0"
                  >
                     <Search size={18} strokeWidth={1.8} />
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
                     onClick={openFavorites}
                     aria-label={`Open saved favourites${favCount > 0 ? `, ${favCount} pieces` : ''}`}
                     className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-transform shrink-0 ${favBump ? 'scale-110' : 'scale-100'}`}
                  >
                     <span className="relative inline-flex items-center justify-center w-6 h-6">
                        <Heart
                           size={22}
                           strokeWidth={1.7}
                           className={favCount > 0 ? 'text-[#D71920]' : 'text-white/85'}
                           fill={favCount > 0 ? 'currentColor' : 'none'}
                        />
                        {favCount > 0 && (
                           <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black leading-none text-white pb-[1px] pointer-events-none tabular-nums">
                              {favCount > 99 ? '99' : favCount}
                           </span>
                        )}
                     </span>
                  </button>

                  <button
                     type="button"
                     onClick={openCart}
                     aria-label={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                     className={`w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center text-white hover:bg-[#161616] border border-transparent hover:border-white/15 transition-transform relative shrink-0 ${bagBump ? 'scale-110' : 'scale-100'}`}
                  >
                     <ShoppingBag size={18} strokeWidth={1.8} />
                     {cartCount > 0 && (
                        <span className="absolute top-1.5 right-1 min-w-[16px] h-[16px] px-1 text-[9px] font-extrabold flex items-center justify-center bg-[#D71920] text-white tabular-nums">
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
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Showroom</p>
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
                        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40 px-2 pb-2">Atelier</p>
                        {[
                           { name: 'Physical Showroom', link: '/#showroom' },
                           { name: 'Contact Concierge', link: '/contact' },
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

                  <div className="p-5 border-t border-white/15 bg-[#1C1C1C]">
                     <button
                        type="button"
                        onClick={() => {
                           closeDrawer();
                           openFavorites();
                        }}
                        className="btn-brand w-full"
                     >
                        <Heart size={15} fill={favCount > 0 ? 'currentColor' : 'none'} />
                        Saved Favourites ({favCount})
                     </button>
                  </div>
               </nav>
            </div>
         </dialog>
      </>
   );
}
