import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, ArrowRight, Loader2, Clock } from 'lucide-react';
import { useCart } from '../context/CartContext';
import Meta from '../components/ui/Meta';
import * as metaPixel from '../utils/metaPixel';
import api from '../services/api';

const POLL_EVERY_MS = 2500;
const POLL_FOR_MS = 45000;

export function PaymentSuccess() {
   const { clearCart } = useCart();
   const [searchParams] = useSearchParams();
   const [orderInfo, setOrderInfo] = useState(null);
   // checking: waiting for PayHere to confirm · paid: confirmed · pending: not confirmed in time
   const [state, setState] = useState(() => (searchParams.get('orderId') ? 'checking' : 'pending'));

   const handledRef = useRef(false);

   useEffect(() => {
      window.scrollTo(0, 0);
      const orderId = searchParams.get('orderId');
      if (!orderId) return undefined;
      let stopped = false;
      let timer = null;
      const startedAt = Date.now();

      const check = async () => {
         try {
            const res = await api.get(`/payments/status/${orderId}`, { skipCache: true });
            const info = res.data?.data;
            if (stopped) return;
            if (info) setOrderInfo(info);
            if (info?.isPaid) {
               setState('paid');
               // The bag is emptied and the purchase reported to Meta once, only after the payment is confirmed
               if (!handledRef.current) {
                  handledRef.current = true;
                  clearCart();
                  metaPixel.purchase(info);
               }
               return;
            }
         } catch {
            // Try again on the next tick
         }
         if (stopped) return;
         if (Date.now() - startedAt >= POLL_FOR_MS) {
            setState('pending');
            return;
         }
         timer = setTimeout(check, POLL_EVERY_MS);
      };
      check();
      return () => {
         stopped = true;
         clearTimeout(timer);
      };
   }, [clearCart, searchParams]);

   const copy = {
      checking: {
         eyebrow: 'Confirming Payment',
         title: 'Just a moment…',
         body: 'We are confirming your payment with PayHere. This usually takes a few seconds. Please keep this page open.'
      },
      paid: {
         eyebrow: 'Order Confirmed',
         title: 'Thank you for your order.',
         body: 'Your payment is confirmed. A confirmation email is on its way, and we will email your tracking details as soon as your parcel is dispatched.'
      },
      pending: {
         eyebrow: 'Payment Not Confirmed Yet',
         title: 'We are still waiting for PayHere.',
         body: 'If your payment went through, your order is safe and you will get a confirmation email shortly. Your bag has been kept in case the payment did not complete. Need help? Message us on WhatsApp at 072 090 2629.'
      }
   }[state];

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 py-20 text-center">
         <Meta title={state === 'paid' ? 'Order Confirmed' : 'Confirming Payment'} description="Your Latest Smart order." noindex />

         <div className="max-w-md w-full bg-[#161616] border border-white/15 p-8 sm:p-10 space-y-8">
            <div className="w-16 h-16 mx-auto bg-[#D71920]/15 border border-[#D71920] flex items-center justify-center text-[#D71920]">
               {state === 'paid' ? <CheckCircle size={32} /> : state === 'checking' ? <Loader2 size={30} className="animate-spin" /> : <Clock size={30} />}
            </div>

            <div className="space-y-2" aria-live="polite">
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">{copy.eyebrow}</p>
               <h1 className="text-3xl font-black tracking-tight text-white">{copy.title}</h1>
               {orderInfo && (
                  <p className="text-xs font-bold uppercase tracking-widest text-white/80 pt-1">
                     {orderInfo.orderNumber} · LKR {Number(orderInfo.totalPrice || 0).toLocaleString()}
                  </p>
               )}
               <p className="text-sm text-white/65 leading-relaxed pt-2">{copy.body}</p>
            </div>

            <div className="space-y-3 pt-4 border-t border-white/15">
               {state === 'pending' ? (
                  <Link to="/cart" className="btn-brand w-full">
                     Back to My Bag <ArrowRight size={15} />
                  </Link>
               ) : (
                  <Link to="/profile" className="btn-brand w-full">
                     Track Order <ArrowRight size={15} />
                  </Link>
               )}
               <Link to="/products" className="btn-brand-outline w-full">
                  Continue Shopping
               </Link>
            </div>
         </div>
      </div>
   );
}
