import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Input } from '../components/ui/Input';
import { SRI_LANKA_LOCATIONS } from '../constants/sl-locations';
import { useCart } from '../context/CartContext';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import Meta from '../components/ui/Meta';
import { Lock, ChevronLeft, ChevronDown, ShieldCheck } from 'lucide-react';
import { cn } from '../utils/cn';
import { KokoWidget } from '../components/ui/KokoWidget';
import { KOKO_ENABLED } from '../config/payments';
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { getProductFallbackImage } from '../utils/colorSwatch';
import { toOptimizedImageSrc } from '../utils/imageOptimizer';
import * as metaPixel from '../utils/metaPixel';

function launchPayHereSdk(params, { onCompleted, onDismissed, onError }) {
   const ph = window.payhere;
   if (!ph) return false;
   ph.onCompleted = onCompleted;
   ph.onDismissed = onDismissed;
   ph.onError = onError;
   ph.startPayment(params);
   return true;
}

export function Checkout() {
   const { cart, clearCart, refreshCart } = useCart();
   const { token, user, setGuestProfile, updateUser } = useAuth();
   const navigate = useNavigate();

   const [formData, setFormData] = useState({
      email: '',
      firstName: '',
      lastName: '',
      address: '',
      city: '',
      phone: '',
      phone2: ''
   });

   React.useEffect(() => {
      if (user) {
         const nameParts = user.name?.split(' ') || [];
         setFormData((prev) => ({
            ...prev,
            email: user.email || '',
            firstName: nameParts[0] || '',
            lastName: nameParts.slice(1).join(' ') || '',
            address: user.shippingAddress?.address || '',
            city: user.shippingAddress?.city || '',
            phone: user.shippingAddress?.phone || '',
            phone2: user.shippingAddress?.phone2 || ''
         }));
      }
   }, [user]);

   const [loading, setLoading] = useState(false);
   const [errorMsg, setErrorMsg] = useState('');
   const [paymentMethod, setPaymentMethod] = useState('PayHere');
   const [showMobileSummary, setShowMobileSummary] = useState(false);
   const [shippingRules, setShippingRules] = useState([]);
   const [promoInput, setPromoInput] = useState('');
   const [appliedPromo, setAppliedPromo] = useState(null);
   const [promoMsg, setPromoMsg] = useState('');
   const [sandboxPrompt, setSandboxPrompt] = useState(null);

   const submitPostForm = (actionUrl, fields) => {
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = actionUrl;
      Object.entries(fields).forEach(([key, value]) => {
         if (value !== undefined && value !== null) {
            const input = document.createElement('input');
            input.type = 'hidden';
            input.name = key;
            input.value = String(value);
            form.appendChild(input);
         }
      });
      document.body.appendChild(form);
      form.submit();
   };

   const ensurePayHereSdk = () => {
      if (window.payhere) return Promise.resolve(true);
      return new Promise((resolve) => {
         const existing = document.querySelector('script[src*="payhere.js"]');
         const timer = setTimeout(() => resolve(Boolean(window.payhere)), 5000);
         const onDone = () => {
            clearTimeout(timer);
            resolve(Boolean(window.payhere));
         };
         if (existing) {
            existing.addEventListener('load', onDone, { once: true });
            existing.addEventListener('error', onDone, { once: true });
         } else {
            const s = document.createElement('script');
            s.src = 'https://www.payhere.lk/lib/payhere.js';
            s.async = true;
            s.onload = onDone;
            s.onerror = onDone;
            document.body.appendChild(s);
         }
      });
   };

   useEffect(() => {
      api.get('/enterprise/public/cms')
         .then((res) => {
            const rules = res.data?.data?.shippingRules || [];
            setShippingRules(rules);
         })
         .catch(() => {});
   }, []);

   const validCart = useMemo(() => cart.filter((item) => item && item.product), [cart]);

   const subtotal = useMemo(() => validCart.reduce((acc, item) => {
      const price = item.product.salePrice > 0 ? item.product.salePrice : item.product.price;
      return acc + price * item.quantity;
   }, 0), [validCart]);

   useEffect(() => {
      if (validCart.length > 0) {
         metaPixel.initiateCheckout(validCart, subtotal);
      }
   }, [validCart, subtotal]);

   const matchedRule = shippingRules.find((r) =>
      formData.city && String(r.zone || '').toLowerCase().includes(String(formData.city).toLowerCase())
   ) || shippingRules[0];

   const freeLimit = matchedRule?.freeThreshold > 0 ? Number(matchedRule.freeThreshold) : 10000;
   const baseRate = matchedRule?.rate > 0 ? Number(matchedRule.rate) : 390;
   const rawShipping = subtotal >= freeLimit ? 0 : baseRate;
   const shippingPrice = appliedPromo?.freeShipping ? 0 : rawShipping;
   const discountAmount = Number(appliedPromo?.discountAmount || 0);
   const totalPrice = Math.max(0, subtotal - discountAmount + shippingPrice);

   const applyPromoCode = async (codeOverride) => {
      const codeToTry = String(typeof codeOverride === 'string' ? codeOverride : promoInput).trim();
      if (!codeToTry) return;
      setPromoMsg('');
      try {
         const res = await api.post('/discounts/validate', {
            code: codeToTry,
            subtotal,
            items: validCart.map((it) => ({
               product: it.product._id,
               categories: it.product.categories || [],
               price: it.product.salePrice > 0 ? it.product.salePrice : it.product.price,
               qty: it.quantity
            }))
         });
         if (res.data?.valid) {
            setAppliedPromo({
               code: res.data.discount?.code || codeToTry.toUpperCase(),
               discountAmount: Number(res.data.discountAmount || 0),
               freeShipping: Boolean(res.data.freeShipping),
               subtotal
            });
            setPromoMsg('Discount applied');
         } else {
            setAppliedPromo(null);
            setPromoMsg(res.data?.message || 'Invalid code');
         }
      } catch (err) {
         setAppliedPromo(null);
         setPromoMsg(err.response?.data?.message || 'Invalid discount code');
      }
   };

   // The discount was worked out for the bag as it was; when the bag changes, check the code again
   useEffect(() => {
      if (appliedPromo && appliedPromo.subtotal !== subtotal) {
         applyPromoCode(appliedPromo.code);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [subtotal]);

   const handleInputChange = (e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      setErrorMsg('');

      if (validCart.length === 0) {
         setErrorMsg('Your bag is empty.');
         return;
      }

      if (!formData.city) {
         setErrorMsg('Please select your delivery city / area.');
         document.getElementById('checkout-city')?.focus();
         return;
      }

      setLoading(true);
      try {
         metaPixel.addPaymentInfo(validCart, totalPrice, paymentMethod);
         const orderItems = validCart.map((item) => ({
            name: item.product.name,
            qty: item.quantity,
            image: item.product.images?.[0] || getProductFallbackImage(item.product),
            price: item.product.salePrice > 0 ? item.product.salePrice : item.product.price,
            product: item.product._id,
            size: item.size,
            color: item.color
         }));

         if (token) {
            api.put('/auth/profile', {
               shippingAddress: {
                  address: formData.address,
                  city: formData.city
               }
            }).then((profileRes) => {
               if (profileRes.data.success) updateUser(profileRes.data);
            }).catch(() => {});
         }

         const res = await api.post('/orders', {
            orderItems,
            email: formData.email,
            shippingAddress: {
               address: formData.address,
               city: formData.city,
               firstName: formData.firstName,
               lastName: formData.lastName,
               phone: formData.phone,
               phone2: formData.phone2
            },
            paymentMethod,
            itemsPrice: subtotal,
            shippingPrice,
            discountCode: appliedPromo?.code || '',
            discountAmount,
            totalPrice
         });

         if (res.data.success) {
            const orderId = res.data.data._id;
            if (!token) setGuestProfile(formData.email, orderId);

            if (paymentMethod === 'PayHere') {
               let params = res.data.payhereParams;
               if (!params) {
                  const initRes = await api.post('/payments/payhere/initiate', { orderId });
                  params = initRes.data?.params;
               }

               if (!params) {
                  setErrorMsg('Unable to initialize PayHere gateway.');
                  setLoading(false);
                  return;
               }

               if (!params.configured) {
                  if (params.simulationAvailable) {
                     setSandboxPrompt({ orderId, provider: 'PayHere', amount: totalPrice });
                  } else {
                     setErrorMsg(params.reason || 'PayHere merchant credentials are missing on the server.');
                  }
                  setLoading(false);
                  return;
               }

               const sdkReady = await ensurePayHereSdk();
               const launched = sdkReady && launchPayHereSdk(params, {
                  onCompleted: (completedOrderId) => {
                     clearCart();
                     navigate(`/payment-success?orderId=${completedOrderId || orderId}&method=payhere`);
                  },
                  onDismissed: () => setLoading(false),
                  onError: (error) => {
                     setLoading(false);
                     setErrorMsg('PayHere error: ' + error);
                  }
               });
               if (!launched) {
                  if (params.checkoutUrl) {
                     // Fallback direct PayHere POST checkout if JS SDK script was blocked
                     const {
                        merchant_id, return_url, cancel_url, notify_url, order_id, items,
                        amount, currency, hash, first_name, last_name, email, phone, address, city, country
                     } = params;
                     submitPostForm(params.checkoutUrl, {
                        merchant_id, return_url, cancel_url, notify_url, order_id, items,
                        amount, currency, hash, first_name, last_name, email, phone, address, city, country
                     });
                  } else {
                     setErrorMsg('Unable to load PayHere gateway script.');
                     setLoading(false);
                  }
               }
            } else if (paymentMethod === 'Koko') {
               let kokoParams = res.data.kokoParams;
               if (!kokoParams) {
                  const initRes = await api.post('/payments/koko/initiate', { orderId });
                  kokoParams = initRes.data?.params;
               }

               if (!kokoParams) {
                  setErrorMsg('Unable to initialize Koko Pay.');
                  setLoading(false);
                  return;
               }

               if (!kokoParams.configured) {
                  if (kokoParams.simulationAvailable) {
                     setSandboxPrompt({ orderId, provider: 'Koko', amount: totalPrice });
                  } else {
                     setErrorMsg(kokoParams.reason || 'Koko merchant credentials are missing on the server.');
                  }
                  setLoading(false);
                  return;
               }

               const {
                  _mId, api_key, _returnUrl, _cancelUrl, _responseUrl, _amount, _currency,
                  _reference, _orderId, _pluginName, _pluginVersion, _description,
                  _firstName, _lastName, _email, _mobileNumber, dataString, signature
               } = kokoParams;

               submitPostForm(kokoParams.kokoUrl, {
                  _mId, api_key, _returnUrl, _cancelUrl, _responseUrl, _amount, _currency,
                  _reference, _orderId, _pluginName, _pluginVersion, _description,
                  _firstName, _lastName, _email, _mobileNumber, dataString, signature
               });
            }
         } else {
            setErrorMsg(res.data.message || 'Order creation failed');
            setLoading(false);
         }
      } catch (err) {
         if (err.response?.status === 409 || err.response?.status === 400) {
            // Prices, stock or availability changed since the item was added: load the live bag
            refreshCart?.();
         }
         if (err.response?.status === 409) {
            setErrorMsg('Prices in your bag were updated. Please check the new total and press Pay Now again.');
         } else {
            setErrorMsg(err.response?.data?.message || err.message || 'Transaction failed');
         }
         setLoading(false);
      }
   };

   if (validCart.length === 0) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 text-center space-y-5">
            <Meta title="Checkout" noindex />
            <h1 className="text-2xl font-bold">Your bag is empty</h1>
            <Link to="/products" className="btn-brand">Shop Collection</Link>
         </div>
      );
   }

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-8 sm:py-12 px-4 sm:px-8">
         <Meta title="Secure Checkout" description="Complete your purchase securely at Latest Smart." noindex />

         <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-8 border-b border-white/15">
               <Link to="/cart" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white">
                  <ChevronLeft size={15} /> Back to Bag
               </Link>

               <div className="flex items-center gap-2 text-xs font-semibold text-white/75">
                  <Lock size={14} className="text-[#D71920]" />
                  <span>Encrypted Checkout</span>
               </div>
            </div>

            {sandboxPrompt && (
               <div className="mb-6 p-5 bg-[#161616] border border-[#D71920] space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#D71920]">
                     Local Development Sandbox ({sandboxPrompt.provider})
                  </p>
                  <p className="text-sm text-white/85">
                     Merchant API keys for <strong>{sandboxPrompt.provider}</strong> are not configured in server <code className="px-1.5 py-0.5 bg-white/10">.env</code> yet. Confirm below to simulate an approved payment for LKR {Number(sandboxPrompt.amount || 0).toLocaleString()} and inspect order finalization.
                  </p>
                  <div className="flex flex-wrap gap-3">
                     <button
                        type="button"
                        onClick={async () => {
                           setLoading(true);
                           try {
                              await api.post('/payments/dev-complete', { orderId: sandboxPrompt.orderId, provider: sandboxPrompt.provider });
                              clearCart();
                              navigate(`/payment-success?orderId=${sandboxPrompt.orderId}&method=${sandboxPrompt.provider.toLowerCase()}&simulated=1`);
                           } catch (err) {
                              setErrorMsg(err.response?.data?.message || err.message);
                              setLoading(false);
                           }
                        }}
                        className="btn-brand"
                     >
                        Confirm Test Payment ({sandboxPrompt.provider})
                     </button>
                     <button
                        type="button"
                        onClick={() => setSandboxPrompt(null)}
                        className="btn-brand-outline"
                     >
                        Cancel
                     </button>
                  </div>
               </div>
            )}

            {/* Mobile Collapsible Summary */}
            <div className="lg:hidden mb-8">
               <button
                  type="button"
                  onClick={() => setShowMobileSummary(!showMobileSummary)}
                  aria-expanded={showMobileSummary}
                  className="w-full p-4 bg-[#161616] border border-white/20 flex justify-between items-center"
               >
                  <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                     {showMobileSummary ? 'Hide Order Summary' : 'Show Order Summary'}
                     <ChevronDown size={15} className={cn('transition-transform', showMobileSummary && 'rotate-180')} />
                  </span>
                  <span className="text-sm font-black text-white">LKR {totalPrice.toLocaleString()}</span>
               </button>

               {showMobileSummary && (
                  <div className="mt-3 p-4 bg-[#161616] border border-white/15 space-y-4">
                     {validCart.map((item, idx) => {
                        const fallbackImg = getProductFallbackImage(item.product);
                        const imgSrc = toOptimizedImageSrc(item.product.images?.[0] || fallbackImg);
                        return (
                           <div key={idx} className="flex gap-3.5 items-center">
                              <div className="ls-opaque-surface w-20 aspect-[4/5] bg-[#1C1C1C] border border-white/15 overflow-hidden shrink-0 transform-gpu">
                                 <img
                                    src={imgSrc}
                                    alt={item.product.name}
                                    width="320"
                                    height="400"
                                    decoding="sync"
                                    fetchPriority="high"
                                    onError={(e) => { e.currentTarget.src = fallbackImg; }}
                                    className="w-full h-full object-cover object-center transform-gpu"
                                 />
                              </div>
                              <div className="flex-1 min-w-0 text-xs">
                                 <p className="font-bold text-white truncate">{item.product.name} × {item.quantity}</p>
                                 <p className="text-white/50">{item.size} / {item.color || 'Obsidian'}</p>
                              </div>
                              <p className="text-xs font-bold text-white">
                                 LKR {((item.product.salePrice > 0 ? item.product.salePrice : item.product.price) * item.quantity).toLocaleString()}
                              </p>
                           </div>
                        );
                     })}
                  </div>
               )}
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
               <div className="lg:col-span-7 space-y-6">
                  {errorMsg && (
                     <div role="alert" className="p-4 bg-[#D71920]/15 border border-[#D71920] text-sm font-semibold text-white">
                        {errorMsg}
                     </div>
                  )}

                  <section className="bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-[#D71920] text-white text-xs font-extrabold flex items-center justify-center">1</span>
                        <h2 className="text-base font-extrabold tracking-tight">Contact Details</h2>
                     </div>
                     <Input
                        id="checkout-email"
                        label="Email for Order Updates"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={formData.email}
                        onChange={handleInputChange}
                        required
                     />
                  </section>

                  <section className="relative z-20 bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-[#D71920] text-white text-xs font-extrabold flex items-center justify-center">2</span>
                        <h2 className="text-base font-extrabold tracking-tight">Delivery Address</h2>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input
                           id="checkout-firstName"
                           label="First Name"
                           name="firstName"
                           autoComplete="given-name"
                           placeholder="First Name"
                           value={formData.firstName}
                           onChange={handleInputChange}
                           required
                        />
                        <Input
                           id="checkout-lastName"
                           label="Last Name"
                           name="lastName"
                           autoComplete="family-name"
                           placeholder="Last Name"
                           value={formData.lastName}
                           onChange={handleInputChange}
                           required
                        />
                        <div className="sm:col-span-2">
                           <Input
                              id="checkout-address"
                              label="Street Address"
                              name="address"
                              autoComplete="street-address"
                              placeholder="House no, street, landmark"
                              value={formData.address}
                              onChange={handleInputChange}
                              required
                           />
                        </div>
                        <div className="sm:col-span-2 space-y-2">
                           <label htmlFor="checkout-city" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
                              City / Area
                           </label>
                           <SearchableSelect
                              id="checkout-city"
                              name="city"
                              placeholder="Select City / Area"
                              options={SRI_LANKA_LOCATIONS}
                              value={formData.city}
                              onChange={handleInputChange}
                              required
                           />
                        </div>
                        <Input
                           id="checkout-phone"
                           label="Mobile Number"
                           name="phone"
                           type="tel"
                           autoComplete="tel"
                           placeholder="07X XXX XXXX"
                           value={formData.phone}
                           onChange={handleInputChange}
                           required
                        />
                        <Input
                           id="checkout-phone2"
                           label="Secondary Phone (Optional)"
                           name="phone2"
                           type="tel"
                           placeholder="Alternative contact"
                           value={formData.phone2}
                           onChange={handleInputChange}
                        />
                     </div>
                  </section>

                  <section className="bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3">
                        <span className="w-6 h-6 bg-[#D71920] text-white text-xs font-extrabold flex items-center justify-center">3</span>
                        <div>
                           <h2 className="text-base font-extrabold tracking-tight">Payment Method</h2>
                           <p className="text-xs text-white/55">All online transactions are SSL-encrypted.</p>
                        </div>
                     </div>

                     <div className="space-y-3">
                        {[
                           {
                              id: 'PayHere',
                              title: 'Card / Bank Account / LankaQR (PayHere)',
                              desc: 'Visa, Mastercard, American Express, Frimi & Sri Lankan bank accounts.'
                           },
                           KOKO_ENABLED && {
                              id: 'Koko',
                              title: 'Koko: 3 Interest-Free Installments',
                              desc: `Pay LKR ${Math.round(totalPrice / 3).toLocaleString()} today and split the rest over 2 months.`
                           }
                        ].filter(Boolean).map((method) => {
                           const selected = paymentMethod === method.id;
                           return (
                              <button
                                 type="button"
                                 key={method.id}
                                 onClick={() => setPaymentMethod(method.id)}
                                 aria-pressed={selected}
                                 className={cn(
                                    "w-full text-left p-4 border transition-colors flex items-start gap-3.5",
                                    selected
                                       ? "border-[#D71920] bg-[#1C1C1C]"
                                       : "border-white/15 bg-[#121212] hover:border-white/35"
                                 )}
                              >
                                 <span className={cn(
                                    "w-4 h-4 border mt-0.5 flex items-center justify-center shrink-0",
                                    selected ? "border-[#D71920]" : "border-white/30"
                                 )}>
                                    {selected && <span className="w-2 h-2 bg-[#D71920]" />}
                                 </span>
                                 <span className="space-y-1">
                                    <span className="block text-sm font-bold text-white">{method.title}</span>
                                    <span className="block text-xs text-white/55">{method.desc}</span>
                                 </span>
                              </button>
                           );
                        })}
                     </div>
                  </section>

                  <button
                     type="submit"
                     disabled={loading}
                     className="btn-brand w-full min-h-[56px] text-sm"
                  >
                     {loading ? 'Processing Order...' : `Pay Now · LKR ${totalPrice.toLocaleString()}`}
                  </button>
               </div>

               <div className="lg:col-span-5">
                  <div className="bg-[#161616] border border-white/15 p-6 space-y-6 lg:sticky lg:top-24">
                     <h2 className="text-sm font-extrabold uppercase tracking-[0.16em] text-white">Order Summary</h2>

                     <div className="space-y-4 max-h-[42vh] overflow-y-auto pr-1 divide-y divide-white/10">
                        {validCart.map((item, idx) => {
                           const unitPrice = item.product.salePrice > 0 ? item.product.salePrice : item.product.price;
                           const fallbackImg = getProductFallbackImage(item.product);
                           const imgSrc = toOptimizedImageSrc(item.product.images?.[0] || fallbackImg);
                           return (
                              <div key={idx} className="pt-4 first:pt-0 flex gap-4 items-center">
                                 <div className="ls-opaque-surface w-20 sm:w-24 aspect-[4/5] bg-[#1C1C1C] border border-white/15 overflow-hidden shrink-0 transform-gpu">
                                    <img
                                       src={imgSrc}
                                       alt={item.product.name}
                                       width="320"
                                       height="400"
                                       decoding="sync"
                                       fetchPriority="high"
                                       onError={(e) => { e.currentTarget.src = fallbackImg; }}
                                       className="w-full h-full object-cover object-center transform-gpu"
                                    />
                                 </div>
                                 <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{item.product.name}</p>
                                    <p className="text-xs text-white/55 mt-0.5">
                                       Size {item.size} · {item.color || 'Obsidian'} · Qty {item.quantity}
                                    </p>
                                    <p className="text-sm font-bold text-white mt-1.5">
                                       LKR {(unitPrice * item.quantity).toLocaleString()}
                                    </p>
                                 </div>
                              </div>
                           );
                        })}
                     </div>

                     <div className="pt-4 border-t border-white/15 space-y-2">
                        <div className="flex gap-2">
                           <input
                              type="text"
                              value={promoInput}
                              onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                              placeholder="Promo / Gift code"
                              className="flex-1 h-10 px-3 bg-[#1C1C1C] border border-white/15 text-xs text-white placeholder:text-white/40 outline-none focus:border-[#D71920]"
                           />
                           <button type="button" onClick={applyPromoCode} className="px-4 h-10 border border-white/25 text-xs font-bold uppercase tracking-wider text-white hover:bg-white hover:text-black transition-colors">
                              Apply
                           </button>
                        </div>
                        {promoMsg && <p className={`text-[11px] font-medium ${appliedPromo ? 'text-emerald-400' : 'text-rose-400'}`}>{promoMsg}</p>}
                     </div>

                     <div className="space-y-3 pt-4 border-t border-white/15 text-sm">
                        <div className="flex justify-between text-white/65">
                           <span>Subtotal</span>
                           <span className="font-semibold text-white">LKR {subtotal.toLocaleString()}</span>
                        </div>
                        {discountAmount > 0 && (
                           <div className="flex justify-between text-emerald-400">
                              <span>Discount ({appliedPromo?.code})</span>
                              <span className="font-semibold">- LKR {discountAmount.toLocaleString()}</span>
                           </div>
                        )}
                        <div className="flex justify-between text-white/65">
                           <span>Delivery</span>
                           <span className={shippingPrice === 0 ? 'text-emerald-400 font-bold' : 'font-semibold text-white'}>
                              {shippingPrice === 0 ? 'FREE' : `LKR ${shippingPrice.toLocaleString()}`}
                           </span>
                        </div>
                        <div className="border-t border-white/15 pt-4 flex justify-between items-baseline">
                           <span className="font-bold text-white">Total Due</span>
                           <span className="text-2xl font-black text-white tabular-nums">LKR {totalPrice.toLocaleString()}</span>
                        </div>
                        <KokoWidget price={totalPrice} />
                     </div>

                     <div className="flex items-center gap-2 text-xs text-white/50 pt-2">
                        <ShieldCheck size={15} className="text-[#D71920] shrink-0" />
                        <span>7-day hassle-free size exchange guarantee</span>
                     </div>
                  </div>
               </div>
            </form>
         </div>
      </div>
   );
}
