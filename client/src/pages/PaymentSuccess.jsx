import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import Meta from '../components/ui/Meta';
import * as metaPixel from '../utils/metaPixel';
import api from '../services/api';

export function PaymentSuccess() {
   const { clearCart } = useCart();
   const [searchParams] = useSearchParams();
   const [orderInfo, setOrderInfo] = useState(null);

   const handledRef = useRef(false);

   useEffect(() => {
      // Runs once per visit: the bag is emptied and the purchase is reported to Meta a single time
      if (handledRef.current) return;
      handledRef.current = true;
      clearCart();
      window.scrollTo(0, 0);

      const orderId = searchParams.get('orderId');
      if (orderId) {
         api.get(`/payments/status/${orderId}`)
            .then((res) => {
               if (res.data?.success && res.data.data) {
                  setOrderInfo(res.data.data);
                  metaPixel.purchase(res.data.data);
               }
            })
            .catch(() => {});
      }
   }, [clearCart, searchParams]);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 py-20 text-center">
         <Meta title="Order Confirmed" description="Your order has been successfully placed." noindex />

         <div className="max-w-md w-full bg-[#161616] border border-white/15 p-8 sm:p-10 space-y-8">
            <div className="w-16 h-16 mx-auto bg-[#D71920]/15 border border-[#D71920] flex items-center justify-center text-[#D71920]">
               <CheckCircle size={32} />
            </div>

            <div className="space-y-2">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">Order Confirmed</p>
               <h1 className="text-3xl font-black tracking-tight text-white">Thank you for your order.</h1>
               {orderInfo && (
                  <p className="text-xs font-bold uppercase tracking-widest text-white/80 pt-1">
                     {orderInfo.orderNumber} · {orderInfo.paymentMethod} · LKR {Number(orderInfo.totalPrice || 0).toLocaleString()}
                  </p>
               )}
               <p className="text-sm text-white/65 leading-relaxed pt-2">
                  Your order has been recorded and a confirmation email will be sent with tracking details.
               </p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15">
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
