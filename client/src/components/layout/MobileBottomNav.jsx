import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, User } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../utils/cn';

export function MobileBottomNav() {
   const location = useLocation();
   const { cart, openCart } = useCart();
   const { user } = useAuth();
   const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);

   if (location.pathname.startsWith('/checkout') || location.pathname.startsWith('/products/')) {
      return null;
   }

   const isHome = location.pathname === '/';
   const isShop = location.pathname === '/products';
   const isCart = location.pathname === '/cart';
   const isAccount = location.pathname === '/profile' || location.pathname === '/login' || location.pathname === '/register';

   return (
      <nav
         aria-label="Mobile quick navigation"
         className="md:hidden fixed bottom-0 inset-x-0 z-[85] bg-[#161616] border-t border-white/15 px-2 pb-[max(env(safe-area-inset-bottom),4px)] pt-1"
      >
         <div className="grid grid-cols-4 gap-1">
            <Link
               to="/"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-bold uppercase tracking-wider min-h-[48px]",
                  isHome ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <Home size={18} className={isHome ? "text-[#E53935]" : ""} />
               <span className="mt-1">Home</span>
            </Link>

            <Link
               to="/products"
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-bold uppercase tracking-wider min-h-[48px]",
                  isShop ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <LayoutGrid size={18} className={isShop ? "text-[#E53935]" : ""} />
               <span className="mt-1">Shop</span>
            </Link>

            <button
               type="button"
               onClick={openCart}
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-bold uppercase tracking-wider min-h-[48px] relative",
                  isCart ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <div className="relative">
                  <ShoppingBag size={18} className={isCart ? "text-[#E53935]" : ""} />
                  {cartCount > 0 && (
                     <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 text-[9px] font-extrabold flex items-center justify-center bg-[#E53935] text-white">
                        {cartCount}
                     </span>
                  )}
               </div>
               <span className="mt-1">Bag</span>
            </button>

            <Link
               to={user?.role === 'admin' ? '/admin' : '/profile'}
               className={cn(
                  "flex flex-col items-center justify-center py-1.5 text-[10px] font-bold uppercase tracking-wider min-h-[48px]",
                  isAccount ? "text-white" : "text-white/50 hover:text-white"
               )}
            >
               <User size={18} className={isAccount ? "text-[#E53935]" : ""} />
               <span className="mt-1">Account</span>
            </Link>
         </div>
      </nav>
   );
}
