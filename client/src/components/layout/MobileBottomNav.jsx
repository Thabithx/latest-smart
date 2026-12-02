import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, MapPin } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { cn } from '../../utils/cn';

export function MobileBottomNav() {
   const location = useLocation();
   const { cart, openCart } = useCart();

   const cartCount = cart.filter((item) => item && item.product).reduce((acc, item) => acc + (item.quantity || 1), 0);

   if (location.pathname.startsWith('/products/')) {
      return null;
   }

   const isHome = location.pathname === '/' && location.hash !== '#showroom';
   const isCollection = location.pathname === '/products';
   const isShowroom = location.hash === '#showroom';

   return (
      <nav
         aria-label="Mobile quick navigation"
         className="md:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616]/95 backdrop-blur-md border-t border-white/12 px-1 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5"
      >
         <div className="grid grid-cols-4 gap-1">
            <Link
               to="/"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isHome ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <Home size={17} className={isHome ? "text-[#D71920]" : ""} />
               <span className="mt-1">Home</span>
            </Link>

            <Link
               to="/products"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isCollection ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <LayoutGrid size={17} className={isCollection ? "text-[#D71920]" : ""} />
               <span className="mt-1">Shop</span>
            </Link>

            <button
               type="button"
               onClick={openCart}
               className="flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px] text-white/50 hover:text-white relative"
            >
               <span className="relative inline-flex items-center justify-center">
                  <ShoppingBag size={17} className={cartCount > 0 ? "text-white" : ""} />
                  {cartCount > 0 && (
                     <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#D71920] text-white text-[9px] font-bold flex items-center justify-center tabular-nums leading-none">
                        {cartCount > 99 ? '99+' : cartCount}
                     </span>
                  )}
               </span>
               <span className="mt-1">Bag</span>
            </button>

            <Link
               to="/#showroom"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-medium tracking-wider min-h-[48px]",
                  isShowroom ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <MapPin size={17} className={isShowroom ? "text-[#D71920]" : ""} />
               <span className="mt-1">Store</span>
            </Link>
         </div>
      </nav>
   );
}
