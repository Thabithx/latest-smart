import React, { useState, useEffect, useRef } from 'react';
import { Bookmark, ShoppingBag, User, Search, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { BrandMark } from '../ui/BrandMark';
import { VipMark } from '../ui/VipMark';
import { PrivateOfferBar } from '../ui/PrivateOfferBar';
import { getProductFallbackImage } from '../../utils/colorSwatch';
import { toThumbnailImageSrc, handleImageError } from '../../utils/imageOptimizer';
import { advisorLink } from '../../utils/clientService';
import { useSavedPieces } from '../../utils/savedPieces';
import api from '../../services/api';
import { NAV_CATEGORIES, productMatchesCategory } from '../../utils/categories';


export function Navbar() {
   const [catalogue, setCatalogue] = useState([]);
   const [isSearchOpen, setIsSearchOpen] = useState(false);
   const [searchQuery, setSearchQuery] = useState('');
   const [allProducts, setAllProducts] = useState([]);
   const [loadingRecs, setLoadingRecs] = useState(false);

   const { cart, openCart, lastAddedItem } = useCart();
   const { user } = useAuth();
   const savedCount = useSavedPieces().length;
   const { isWhiteMode, toggleTheme } = useTheme();
   const navigate = useNavigate();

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
   const shopLinks = [
      { label: 'All pieces', to: '/products' },
      ...NAV_CATEGORIES
         .filter((c) => catalogue.some((p) => productMatchesCategory(p, c.slug)))
         .map((c) => ({ label: c.label, to: `/products?category=${c.slug}` }))
   ];

   return (
      <>
         <PrivateOfferBar />

         <header className="ls-keep-dark sticky top-0 z-[90] ls-wave-header lx-header border-b">
            <div className="lx-header-side">
               <button
                  ref={openBtnRef}
                  type="button"
                  onClick={openDrawer}
                  aria-label="Open navigation menu"
                  aria-expanded={drawerOpen}
                  aria-controls="latest-smart-nav-drawer"
               >
                  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true"><path d="M1 7h18M1 13h18" /></svg>
                  <span>Menu</span>
               </button>
               <button type="button" onClick={() => setIsSearchOpen(true)} aria-label="Search pieces">
                  <Search size={18} strokeWidth={1.2} />
                  <span>Search</span>
               </button>
            </div>

            <Link to="/" aria-label="Latest Smart Home" className="lx-lockup">
               <BrandMark className="lx-header-logo" />
               <VipMark className="lx-vip-header" />
            </Link>

            <div className="lx-header-side lx-header-end">
               <Link to={user?.role === 'admin' ? '/admin' : '/profile'} aria-label={user ? 'Account profile' : 'Sign in'} className="lx-header-account">
                  <User size={18} strokeWidth={1.2} />
                  <span>{user ? 'Account' : 'Sign in'}</span>
               </Link>
               <Link to="/saved" aria-label={`Saved pieces${savedCount > 0 ? `, ${savedCount}` : ''}`}>
                  <Bookmark size={18} strokeWidth={1.2} fill={savedCount > 0 ? 'currentColor' : 'none'} />
                  <span>Saved</span>
               </Link>
               <button
                  type="button"
                  onClick={openCart}
                  aria-label={`Open shopping bag${cartCount > 0 ? `, ${cartCount} items` : ''}`}
                  className={`transition-transform ${bagBump ? 'scale-110' : 'scale-100'}`}
               >
                  <span className="lx-bag-icon">
                     <ShoppingBag size={18} strokeWidth={1.2} />
                     {cartCount > 0 && <span className="lx-count">{cartCount > 99 ? '99+' : cartCount}</span>}
                  </span>
                  <span>Bag</span>
               </button>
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
                              <span className="lx-lit lx-bag-photo">
                                 <img src={toThumbnailImageSrc(product.images?.[0] || fallback)} alt="" decoding="async" onError={(e) => handleImageError(e, fallback)} />
                              </span>
                              {product.name}
                           </Link>
                        );
                     })}
                  </div>
               )}

               <nav aria-label="Browse">
                  {shopLinks.map((item) => (
                     <Link key={item.label} to={item.to} onClick={() => setIsSearchOpen(false)}>{item.label}</Link>
                  ))}
               </nav>
            </div>
         </dialog>

         {/* Menu, on every screen size */}
         <dialog
            ref={drawerRef}
            id="latest-smart-nav-drawer"
            aria-label="Navigation menu"
            onClick={(e) => {
               if (drawerSheetRef.current && !drawerSheetRef.current.contains(e.target)) {
                  closeDrawer();
               }
            }}
            className="latest-smart-drawer"
         >
            <nav ref={drawerSheetRef} aria-label="Menu" className="latest-smart-drawer-sheet lx-menu">
               <div className="lx-menu-top">
                  <Link to="/" onClick={closeDrawer} aria-label="Latest Smart Home"><BrandMark className="text-lg" /><VipMark /></Link>
                  <button type="button" autoFocus onClick={closeDrawer} aria-label="Close menu"><X size={24} strokeWidth={1.2} /></button>
               </div>

               <div className="lx-menu-main lx-serif">
                  {shopLinks.map((item) => (
                     <Link key={item.label} to={item.to} onClick={closeDrawer}>{item.label}</Link>
                  ))}
                  <Link to="/saved" onClick={closeDrawer}>Saved pieces</Link>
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
