import React, { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import Meta from '../components/ui/Meta';
import * as metaPixel from '../utils/metaPixel';
import api from '../services/api';

export function PaymentSuccess() {
   const { clearCart } = useCart();
   const [searchParams] = useSearchParams();

   useEffect(() => {
      clearCart();
      window.scrollTo(0, 0);

      const orderId = searchParams.get('orderId');
      if (orderId) {
         api.get('/orders/myorders').then((res) => {
            if (res.data.success) {
               const order = res.data.data.find((o) => o._id === orderId);
               if (order) metaPixel.purchase(order);
            }
         }).catch(() => {});
      }
   }, [clearCart, searchParams]);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 py-20 text-center">
         <Meta title="Order Confirmed | Latest Smart" description="Your order has been successfully placed." />

         <div className="max-w-md w-full bg-[#161616] border border-white/15 p-8 sm:p-10 space-y-8">
            <div className="w-16 h-16 mx-auto bg-[#E53935]/15 border border-[#E53935] flex items-center justify-center text-[#E53935]">
               <CheckCircle size={30} />
            </div>

            <div className="space-y-2">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#E53935]">Order Confirmed</p>
               <h1 className="text-3xl font-extrabold tracking-tight text-white">Thank you for your order.</h1>
               <p className="text-sm text-white/65 leading-relaxed pt-2">
                  Your order has been recorded and a confirmation email has been dispatched.
               </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/10">
               <Link to="/profile" className="btn-brand w-full">
                  Track Order <ArrowRight size={15} />
               </Link>
               <Link to="/products" className="btn-brand-outline w-full">
                  Continue Shopping
               </Link>
            </div>
         </div>
      </div>
   );
}
