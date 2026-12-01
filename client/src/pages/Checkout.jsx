import React, { useState } from 'react';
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
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { getProductFallbackImage } from '../utils/colorSwatch';

export function Checkout() {
   const { cart, clearCart } = useCart();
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

   const validCart = cart.filter((item) => item && item.product);

   const subtotal = validCart.reduce((acc, item) => {
      const price = item.product.salePrice > 0 ? item.product.salePrice : item.product.price;
      return acc + price * item.quantity;
   }, 0);

   const shippingPrice = subtotal >= 10000 ? 0 : 390;
   const totalPrice = subtotal + shippingPrice;

   const handleInputChange = (e) => {
      setFormData({ ...formData, [e.target.name]: e.target.value });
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
         return;
      }

      setLoading(true);
      try {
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
            totalPrice
         });

         if (res.data.success) {
            const orderId = res.data.data._id;
            const preGeneratedParams = res.data.payhereParams;
            setGuestProfile(formData.email);

            if (paymentMethod === 'PayHere') {
               const startPayHere = (payment) => {
                  window.payhere.onCompleted = function onCompleted(completedOrderId) {
                     clearCart();
                     navigate(`/payment-success?orderId=${completedOrderId || orderId}`);
                  };
                  window.payhere.onDismissed = function onDismissed() {
                     setLoading(false);
                  };
                  window.payhere.onError = function onError(error) {
                     setLoading(false);
                     setErrorMsg('Payment failed or dismissed: ' + error);
                  };
                  window.payhere.startPayment(payment);
               };

               if (preGeneratedParams && window.payhere) {
                  startPayHere(preGeneratedParams);
               } else {
                  const payHereRes = await api.post('/payments/payhere/initiate', { orderId });
                  if (payHereRes.data.success && window.payhere) {
                     startPayHere(payHereRes.data.params);
                  } else {
                     setErrorMsg('Unable to initialize PayHere gateway.');
                     setLoading(false);
                  }
               }
            } else if (paymentMethod === 'Koko') {
               const kokoParams = res.data.kokoParams;
               if (kokoParams) {
                  const form = document.createElement('form');
                  form.method = 'POST';
                  form.action = kokoParams.kokoUrl;
                  Object.entries(kokoParams).forEach(([key, value]) => {
                     if (key !== 'kokoUrl') {
                        const input = document.createElement('input');
                        input.type = 'hidden';
                        input.name = key;
                        input.value = value;
                        form.appendChild(input);
                     }
                  });
                  document.body.appendChild(form);
                  form.submit();
               } else {
                  clearCart();
                  setLoading(false);
                  navigate(`/payment-success?orderId=${orderId}&method=koko`);
               }
            } else {
               clearCart();
               setLoading(false);
               navigate(`/payment-success?orderId=${orderId}`);
            }
         } else {
            setErrorMsg(res.data.message || 'Order creation failed');
            setLoading(false);
         }
      } catch (err) {
         setErrorMsg(err.response?.data?.message || err.message || 'Transaction failed');
         setLoading(false);
      }
   };

   if (validCart.length === 0) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 text-center space-y-5">
            <Meta title="Checkout | Latest Smart" />
            <h1 className="text-2xl font-bold">Your bag is empty</h1>
            <Link to="/products" className="btn-brand">Shop Collection</Link>
         </div>
      );
   }

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-8 sm:py-12 px-4 sm:px-6">
         <Meta title="Checkout | Latest Smart" description="Complete your purchase securely at Latest Smart." />

         <div className="max-w-7xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-8 border-b border-white/15">
               <Link to="/cart" className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/60 hover:text-white">
                  <ChevronLeft size={15} /> Back to Bag
               </Link>

               <div className="flex items-center gap-2 text-xs font-semibold text-white/75">
                  <Lock size={14} className="text-[#E53935]" />
                  <span>Secure Checkout</span>
               </div>
            </div>

            {/* Mobile Summary Toggle */}
            <div className="lg:hidden mb-6">
               <button
                  type="button"
                  onClick={() => setShowMobileSummary(!showMobileSummary)}
                  aria-expanded={showMobileSummary}
                  className="w-full p-4 bg-[#161616] border border-white/15 flex justify-between items-center"
               >
                  <span className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                     {showMobileSummary ? 'Hide Order Summary' : 'Show Order Summary'}
                     <ChevronDown size={15} className={cn('transition-transform', showMobileSummary && 'rotate-180')} />
                  </span>
                  <span className="text-sm font-extrabold text-white">LKR {totalPrice.toLocaleString()}</span>
               </button>

               {showMobileSummary && (
                  <div className="p-4 bg-[#161616] border border-t-0 border-white/15 space-y-4">
                     {validCart.map((item, idx) => (
                        <div key={idx} className="flex gap-3 items-center">
                           <img
                              src={item.product.images?.[0] || getProductFallbackImage(item.product)}
                              alt=""
                              className="w-12 h-16 object-cover border border-white/10"
                           />
                           <div className="flex-1 min-w-0 text-xs">
                              <p className="font-bold text-white truncate">{item.product.name} × {item.quantity}</p>
                              <p className="text-white/50">{item.size} / {item.color || 'Black'}</p>
                           </div>
                           <p className="text-xs font-bold text-white">
                              LKR {((item.product.salePrice > 0 ? item.product.salePrice : item.product.price) * item.quantity).toLocaleString()}
                           </p>
                        </div>
                     ))}
                  </div>
               )}
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8">
               <div className="lg:col-span-7 space-y-6">
                  {errorMsg && (
                     <div role="alert" className="p-4 bg-[#E53935]/15 border border-[#E53935] text-sm font-semibold text-white">
                        {errorMsg}
                     </div>
                  )}

                  {/* Step 1: Contact */}
                  <section className="bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                        <span className="w-6 h-6 bg-[#E53935] text-white text-xs font-extrabold flex items-center justify-center">1</span>
                        <h2 className="text-sm font-extrabold uppercase tracking-wider">Contact Details</h2>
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

                  {/* Step 2: Delivery */}
                  <section className="bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                        <span className="w-6 h-6 bg-[#E53935] text-white text-xs font-extrabold flex items-center justify-center">2</span>
                        <h2 className="text-sm font-extrabold uppercase tracking-wider">Delivery Address</h2>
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

                  {/* Step 3: Payment */}
                  <section className="bg-[#161616] border border-white/15 p-5 sm:p-6 space-y-5">
                     <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                        <span className="w-6 h-6 bg-[#E53935] text-white text-xs font-extrabold flex items-center justify-center">3</span>
                        <div>
                           <h2 className="text-sm font-extrabold uppercase tracking-wider">Payment Method</h2>
                        </div>
                     </div>

                     <div className="space-y-2.5">
                        {[
                           {
                              id: 'PayHere',
                              title: 'Card / Bank Account (PayHere)',
                              desc: 'Visa, Mastercard, American Express, and local bank apps.'
                           },
                           {
                              id: 'Koko',
                              title: 'Koko: 3 Interest-Free Installments',
                              desc: `Pay LKR ${(totalPrice / 3).toFixed(0).toLocaleString()} today and split the rest over 2 months.`
                           },
                           {
                              id: 'COD',
                              title: 'Cash on Delivery (COD)',
                              desc: 'Pay in cash when your order arrives at your doorstep.'
                           }
                        ].map((method) => {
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
                                       ? "border-[#E53935] bg-[#1C1C1C]"
                                       : "border-white/15 bg-[#1C1C1C] hover:border-white/35"
                                 )}
                              >
                                 <span className={cn(
                                    "w-4 h-4 border mt-0.5 flex items-center justify-center shrink-0",
                                    selected ? "border-[#E53935]" : "border-white/35"
                                 )}>
                                    {selected && <span className="w-2 h-2 bg-[#E53935]" />}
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
                     className="btn-brand w-full min-h-[54px] text-sm"
                  >
                     {loading ? 'Processing Order...' : `Complete Order · LKR ${totalPrice.toLocaleString()}`}
                  </button>
               </div>

               {/* RIGHT: SUMMARY */}
               <div className="lg:col-span-5">
                  <div className="bg-[#161616] border border-white/15 p-6 space-y-6 lg:sticky lg:top-24">
                     <h2 className="text-xs font-extrabold uppercase tracking-[0.16em] text-white border-b border-white/10 pb-3">
                        Order Summary
                     </h2>

                     <div className="space-y-4 max-h-[42vh] overflow-y-auto pr-1 divide-y divide-white/10">
                        {validCart.map((item, idx) => {
                           const unitPrice = item.product.salePrice > 0 ? item.product.salePrice : item.product.price;
                           return (
                              <div key={idx} className="pt-4 first:pt-0 flex gap-4 items-center">
                                 <div className="w-16 aspect-[3/4] bg-[#222222] border border-white/10 overflow-hidden shrink-0">
                                    <img
                                       src={item.product.images?.[0] || getProductFallbackImage(item.product)}
                                       alt={item.product.name}
                                       className="w-full h-full object-cover"
                                    />
                                 </div>
                                 <div className="flex-1 min-w-0">
                                    <p className="text-sm font-bold text-white truncate">{item.product.name}</p>
                                    <p className="text-xs text-white/55 mt-0.5">
                                       Size {item.size} · {item.color || 'Black'} · Qty {item.quantity}
                                    </p>
                                    <p className="text-sm font-bold text-white mt-1.5">
                                       LKR {(unitPrice * item.quantity).toLocaleString()}
                                    </p>
                                 </div>
                              </div>
                           );
                        })}
                     </div>

                     <div className="space-y-3 pt-4 border-t border-white/10 text-sm">
                        <div className="flex justify-between text-white/65">
                           <span>Subtotal</span>
                           <span className="font-semibold text-white">LKR {subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between text-white/65">
                           <span>Delivery</span>
                           <span className={shippingPrice === 0 ? 'text-emerald-400 font-bold' : 'font-semibold text-white'}>
                              {shippingPrice === 0 ? 'FREE' : `LKR ${shippingPrice.toLocaleString()}`}
                           </span>
                        </div>
                        <div className="border-t border-white/10 pt-4 flex justify-between items-baseline">
                           <span className="font-bold text-white">Total Due</span>
                           <span className="text-2xl font-extrabold text-white tabular-nums">LKR {totalPrice.toLocaleString()}</span>
                        </div>
                        <KokoWidget price={totalPrice} />
                     </div>

                     <div className="flex items-center gap-2 text-xs text-white/50 pt-2">
                        <ShieldCheck size={15} className="text-[#E53935] shrink-0" />
                        <span>7-day size exchange policy</span>
                     </div>
                  </div>
               </div>
            </form>
         </div>
      </div>
   );
}
