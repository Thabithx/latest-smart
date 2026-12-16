import { Link } from 'react-router-dom';
import { Trash2, Minus, Plus, ArrowRight, Truck, ShoppingBag } from 'lucide-react';
import { useCart, maxQtyFor } from '../context/CartContext';
import StockNote from '../components/ui/StockNote';
import Meta from '../components/ui/Meta';
import { KokoWidget } from '../components/ui/KokoWidget';
import { getProductFallbackImage } from '../utils/colorSwatch';
import * as metaPixel from '../utils/metaPixel';
import { useShippingRules, computeShipping, SHIPPING_LABEL, SHIPPING_ETA } from '../utils/shipping';

export function Cart() {
   const { cart, removeFromCart, updateQuantity, loading } = useCart();

   const validItems = cart.filter((item) => item && item.product);

   const subtotal = validItems.reduce((acc, item) => {
      const price = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
      return acc + price * item.quantity;
   }, 0);

   const shippingRules = useShippingRules();
   const { fee: shippingPrice, freeFrom: freeThreshold } = computeShipping(shippingRules, '', subtotal);
   const totalPrice = subtotal + shippingPrice;
   const remaining = Math.max(0, freeThreshold - subtotal);

   if (loading) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex items-center justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/50 animate-pulse">Syncing your bag...</p>
         </div>
      );
   }

   if (validItems.length === 0) {
      return (
         <div className="min-h-screen bg-[#1C1C1C] text-white flex flex-col items-center justify-center px-6 py-24 text-center space-y-6">
            <Meta title="Shopping Bag" noindex />
            <div className="w-16 h-16 bg-[#161616] border border-white/15 flex items-center justify-center text-white/35">
               <ShoppingBag size={28} />
            </div>
            <div className="space-y-2">
               <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Your bag is empty</h1>
               <p className="text-sm text-white/55 max-w-sm">Explore our collection to find your next essential piece.</p>
            </div>
            <Link to="/products" className="btn-brand">
               Explore Collection <ArrowRight size={15} />
            </Link>
         </div>
      );
   }

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-10 sm:py-16 px-4 sm:px-8">
         <Meta title="Shopping Bag" noindex />

         <div className="max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-6 mb-8 border-b border-white/15">
               <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920] mb-1">Review Selection</p>
                  <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Shopping Bag</h1>
               </div>
               <p className="text-xs font-semibold text-white/55">
                  {validItems.reduce((a, i) => a + i.quantity, 0)} {validItems.length === 1 ? 'item' : 'items'}
               </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
               <div className="lg:col-span-8 space-y-4">
                  {validItems.map((item, index) => {
                     const unitPrice = item.product?.salePrice > 0 ? item.product.salePrice : item.product?.price || 0;
                     const imgSrc = item.product?.images?.[0] || getProductFallbackImage(item.product);
                     return (
                        <div
                           key={`${item.product?._id || index}-${item.size}-${item.color}-${index}`}
                           className="bg-[#161616] border border-white/15 p-4 sm:p-5 flex gap-4 sm:gap-6"
                        >
                           <Link
                              to={`/products/${item.product?._id}`}
                              className="w-24 sm:w-28 aspect-[3/4] bg-[#1C1C1C] border border-white/15 shrink-0 overflow-hidden"
                           >
                              <img
                                 src={imgSrc}
                                 alt={item.product?.name}
                                 onError={(e) => { e.currentTarget.src = getProductFallbackImage(item.product); }}
                                 className="w-full h-full object-cover"
                              />
                           </Link>

                           <div className="flex-1 min-w-0 flex flex-col justify-between">
                              <div className="flex justify-between items-start gap-3">
                                 <div className="min-w-0 space-y-1">
                                    <Link to={`/products/${item.product?._id}`}>
                                       <h2 className="text-sm sm:text-base font-bold text-white hover:underline line-clamp-2">
                                          {item.product?.name}
                                       </h2>
                                    </Link>
                                    <p className="text-xs text-white/55">
                                       Size: <span className="text-white font-semibold">{item.size}</span>{item.color ? <> · Color: <span className="text-white font-semibold capitalize">{item.color}</span></> : null}
                                    </p>
                                 </div>
                                 <button
                                    type="button"
                                    aria-label={`Remove ${item.product?.name}`}
                                    onClick={() => removeFromCart(item.product?._id, item.size, item.color)}
                                    className="p-2 text-white/40 hover:text-[#D71920] hover:bg-white/5 transition-colors shrink-0"
                                 >
                                    <Trash2 size={17} />
                                 </button>
                              </div>

                              <div className="flex items-center justify-between gap-4 pt-4">
                                 <div className="inline-flex items-center border border-white/20 bg-[#1C1C1C]">
                                    <button
                                       type="button"
                                       aria-label="Decrease quantity"
                                       onClick={() => updateQuantity(item.product?._id, item.size, item.color, Math.max(1, item.quantity - 1))}
                                       className="w-10 h-10 flex items-center justify-center text-white/75 hover:text-white border-r border-white/15"
                                    >
                                       <Minus size={13} />
                                    </button>
                                    <span className="w-9 text-center text-xs font-bold tabular-nums">{item.quantity}</span>
                                    <button
                                       type="button"
                                       aria-label="Increase quantity"
                                       disabled={item.quantity >= maxQtyFor(item.product, item.size)}
                                       onClick={() => updateQuantity(item.product?._id, item.size, item.color, item.quantity + 1)}
                                       className="w-10 h-10 flex items-center justify-center text-white/75 hover:text-white border-l border-white/15 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-white/75"
                                    >
                                       <Plus size={13} />
                                    </button>
                                 </div>
                                 <StockNote item={item} />

                                 <div className="text-right">
                                    <p className="text-sm sm:text-base font-extrabold text-white tabular-nums">
                                       LKR {(unitPrice * item.quantity).toLocaleString()}
                                    </p>
                                    {item.product?.salePrice > 0 && (
                                       <p className="text-xs text-white/40 line-through tabular-nums">
                                          LKR {(item.product.price * item.quantity).toLocaleString()}
                                       </p>
                                    )}
                                 </div>
                              </div>
                           </div>
                        </div>
                     );
                  })}
               </div>

               <div className="lg:col-span-4">
                  <div className="bg-[#161616] border border-white/15 p-6 space-y-6 lg:sticky lg:top-24">
                     <h2 className="text-sm font-extrabold uppercase tracking-[0.16em] text-white">Order Summary</h2>

                     <div className="p-3.5 bg-[#1C1C1C] border border-white/15 space-y-2">
                        <div className="flex items-center gap-2 text-xs text-white/80">
                           <Truck size={15} className="text-[#D71920] shrink-0" />
                           <span>
                              {remaining === 0
                                 ? 'You unlocked complimentary islandwide delivery!'
                                 : `Add LKR ${remaining.toLocaleString()} more for free delivery`}
                           </span>
                        </div>
                        <div className="h-1.5 w-full bg-white/10 overflow-hidden">
                           <div
                              className="h-full bg-[#D71920] transition-all duration-300"
                              style={{ width: `${Math.min(100, (subtotal / freeThreshold) * 100)}%` }}
                           />
                        </div>
                     </div>

                     <div className="space-y-3 text-sm">
                        <div className="flex justify-between text-white/65">
                           <span>Subtotal</span>
                           <span className="font-semibold text-white">LKR {subtotal.toLocaleString()}</span>
                        </div>
                        <div className="flex justify-between items-start text-white/65">
                           <span className="flex flex-col">
                              <span>{SHIPPING_LABEL}</span>
                              <span className="text-[11px] text-white/45">{SHIPPING_ETA}</span>
                           </span>
                           <span className={shippingPrice === 0 ? 'text-emerald-400 font-bold' : 'font-semibold text-white'}>
                              {shippingPrice === 0 ? 'FREE' : `LKR ${shippingPrice.toLocaleString()}`}
                           </span>
                        </div>
                        <div className="border-t border-white/15 pt-4 flex justify-between items-baseline">
                           <span className="text-sm font-bold text-white">Total</span>
                           <span className="text-2xl font-black text-white tabular-nums">LKR {totalPrice.toLocaleString()}</span>
                        </div>
                        <KokoWidget price={totalPrice} className="pt-1" />
                     </div>

                     <div className="space-y-3">
                        <Link
                           to="/checkout"
                           onClick={() => metaPixel.initiateCheckout(validItems, subtotal)}
                           className="btn-brand w-full min-h-[52px]"
                        >
                           Proceed to Checkout <ArrowRight size={15} />
                        </Link>
                        <Link to="/products" className="btn-brand-outline w-full min-h-[46px]">
                           Continue Shopping
                        </Link>
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
