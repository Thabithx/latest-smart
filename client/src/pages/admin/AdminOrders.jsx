import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
   Search,
   X,
   Plus,
   Download,
   Printer,
   Truck,
   CreditCard,
   CheckCircle2,
   RotateCcw,
   MessageSquare,
   CheckSquare,
   Square,
   PackageCheck,
   Trash2
} from 'lucide-react';
import { cn } from '../../utils/cn';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SRI_LANKA_LOCATIONS } from '../../constants/sl-locations';

const STATUS_BADGE = {
   draft: 'bg-slate-100 text-slate-700',
   pending: 'bg-amber-50 text-amber-800',
   paid: 'bg-emerald-50 text-emerald-700',
   processing: 'bg-sky-50 text-sky-700',
   packaged: 'bg-indigo-50 text-indigo-700',
   'out for delivery': 'bg-cyan-50 text-cyan-800',
   delivered: 'bg-emerald-50 text-emerald-700',
   completed: 'bg-emerald-100 text-emerald-800',
   cancelled: 'bg-rose-50 text-rose-700',
   returned: 'bg-rose-50 text-rose-700'
};

const CreateOrderModal = ({ isOpen, onClose, onCreated, defaultDraft = false }) => {
   const [products, setProducts] = useState([]);
   const [items, setItems] = useState([]);
   const [customer, setCustomer] = useState({
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      address: '',
      city: 'Colombo'
   });
   const [paymentMethod, setPaymentMethod] = useState('COD');
   const [discountCode, setDiscountCode] = useState('');
   const [discountAmount, setDiscountAmount] = useState(0);
   const [discountFeedback, setDiscountFeedback] = useState('');
   const [shippingPrice, setShippingPrice] = useState(450);
   const [isPaid, setIsPaid] = useState(false);
   const [isDraft, setIsDraft] = useState(defaultDraft);
   const [staffNote, setStaffNote] = useState('');
   const [submitting, setSubmitting] = useState(false);

   useEffect(() => {
      if (!isOpen) return;
      setIsDraft(defaultDraft);
      api.get('/products?limit=1000&status=all')
         .then((res) => setProducts(res.data?.data || []))
         .catch(() => {});
   }, [isOpen, defaultDraft]);

   if (!isOpen) return null;

   const addProductLine = (prodId) => {
      const p = products.find((item) => item._id === prodId);
      if (!p) return;
      const defaultSize = p.sizes?.[0] || 'M';
      const effectivePrice = p.salePrice > 0 ? p.salePrice : p.price;
      setItems((prev) => [
         ...prev,
         {
            product: p._id,
            name: p.name,
            image: p.images?.[0] || '/images/products/tee-black.jpg',
            price: effectivePrice,
            qty: 1,
            size: defaultSize,
            color: p.colors?.[0] || 'Obsidian',
            availableSizes: p.sizes?.length ? p.sizes : ['One Size']
         }
      ]);
   };

   const itemsSubtotal = items.reduce((sum, it) => sum + it.price * it.qty, 0);
   const total = Math.max(0, itemsSubtotal + Number(shippingPrice || 0) - Number(discountAmount || 0));

   const applyDiscount = async () => {
      if (!discountCode.trim()) return;
      try {
         const res = await api.post('/discounts/validate', {
            code: discountCode,
            subtotal: itemsSubtotal
         });
         if (res.data?.valid) {
            setDiscountAmount(res.data.discountAmount || 0);
            if (res.data.discount?.type === 'free_shipping') setShippingPrice(0);
            setDiscountFeedback(`Applied ${res.data.discount.code} (-LKR ${(res.data.discountAmount || 0).toLocaleString()})`);
         }
      } catch (err) {
         setDiscountAmount(0);
         setDiscountFeedback(err.response?.data?.message || 'Invalid discount code');
      }
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (!items.length) return alert('Add at least one product.');
      setSubmitting(true);
      try {
         await api.post('/orders/admin/create', {
            email: customer.email || 'walkin@latestsmart.lk',
            orderItems: items.map((it) => ({
               product: it.product,
               name: it.name,
               image: it.image,
               price: it.price,
               qty: it.qty,
               size: it.size,
               color: it.color
            })),
            shippingAddress: customer,
            paymentMethod,
            itemsPrice: itemsSubtotal,
            shippingPrice: Number(shippingPrice || 0),
            discountCode: discountAmount > 0 ? discountCode.toUpperCase() : '',
            discountAmount: Number(discountAmount || 0),
            totalPrice: total,
            isPaid: !isDraft && isPaid,
            isDraft,
            staffNote
         });
         setItems([]);
         setStaffNote('');
         onCreated();
         onClose();
      } catch (err) {
         alert('Failed to create order: ' + (err.response?.data?.message || err.message));
      } finally {
         setSubmitting(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[110] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-4">
         <div className="bg-white w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#DCDCDC] shadow-2xl">
            <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between sticky top-0 bg-white z-10">
               <h2 className="text-base font-semibold text-[#1A1A1A]">
                  {isDraft ? 'Create draft order' : 'Create order'}
               </h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6 text-xs">
               {/* Add Products */}
               <div className="space-y-3">
                  <div className="flex items-center justify-between">
                     <label className="font-semibold text-[#1A1A1A]">Products</label>
                     <select
                        defaultValue=""
                        onChange={(e) => {
                           if (e.target.value) addProductLine(e.target.value);
                           e.target.value = '';
                        }}
                        className="h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white text-xs font-medium text-[#303030]"
                     >
                        <option value="">+ Add product to order</option>
                        {products.map((p) => (
                           <option key={p._id} value={p._id}>
                              {p.name} — LKR {(p.salePrice > 0 ? p.salePrice : p.price).toLocaleString()}
                           </option>
                        ))}
                     </select>
                  </div>

                  {items.length > 0 ? (
                     <div className="border border-[#E3E3E3] rounded-lg divide-y divide-[#F1F1F1]">
                        {items.map((item, idx) => (
                           <div key={idx} className="p-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                 <img src={item.image} alt="" className="w-9 h-10 object-cover rounded border border-[#E3E3E3]" />
                                 <div>
                                    <p className="font-medium text-[#1A1A1A]">{item.name}</p>
                                    <p className="text-[#6D7175]">LKR {item.price.toLocaleString()}</p>
                                 </div>
                              </div>

                              <div className="flex items-center gap-2">
                                 <select
                                    value={item.size}
                                    onChange={(e) => {
                                       const next = [...items];
                                       next[idx].size = e.target.value;
                                       setItems(next);
                                    }}
                                    className="h-8 px-2 rounded border border-[#DCDCDC] bg-white text-xs"
                                 >
                                    {item.availableSizes.map((s) => (
                                       <option key={s} value={s}>{s}</option>
                                    ))}
                                 </select>

                                 <input
                                    type="number"
                                    min="1"
                                    value={item.qty}
                                    onChange={(e) => {
                                       const next = [...items];
                                       next[idx].qty = Math.max(1, Number(e.target.value));
                                       setItems(next);
                                    }}
                                    className="w-16 h-8 px-2 rounded border border-[#DCDCDC] text-center"
                                 />

                                 <button
                                    type="button"
                                    onClick={() => setItems(items.filter((_, i) => i !== idx))}
                                    className="p-1.5 text-[#8C9196] hover:text-rose-600"
                                 >
                                    <Trash2 size={14} />
                                 </button>
                              </div>
                           </div>
                        ))}
                     </div>
                  ) : (
                     <div className="p-6 border border-dashed border-[#DCDCDC] rounded-lg text-center text-[#6D7175]">
                        Select a product above to populate order lines.
                     </div>
                  )}
               </div>

               {/* Customer & Shipping */}
               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                     type="text"
                     required
                     placeholder="First name"
                     value={customer.firstName}
                     onChange={(e) => setCustomer({ ...customer, firstName: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <input
                     type="text"
                     placeholder="Last name"
                     value={customer.lastName}
                     onChange={(e) => setCustomer({ ...customer, lastName: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <input
                     type="email"
                     placeholder="Customer email"
                     value={customer.email}
                     onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <input
                     type="tel"
                     required
                     placeholder="Phone (e.g. 076 480 0541)"
                     value={customer.phone}
                     onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <input
                     type="text"
                     required
                     placeholder="Street address"
                     value={customer.address}
                     onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <select
                     value={customer.city}
                     onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                     className="h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white"
                  >
                     {SRI_LANKA_LOCATIONS.map((c) => (
                        <option key={c} value={c}>{c}</option>
                     ))}
                  </select>
               </div>

               {/* Payment, Discount & Totals */}
               <div className="bg-[#FAFAFA] border border-[#E3E3E3] rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                     <input
                        type="text"
                        placeholder="Discount code (e.g. WELCOME10)"
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
                        className="h-8 px-3 rounded border border-[#DCDCDC] bg-white uppercase"
                     />
                     <button
                        type="button"
                        onClick={applyDiscount}
                        className="h-8 px-3 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium"
                     >
                        Apply code
                     </button>
                     {discountFeedback && (
                        <span className="text-[11px] font-medium text-[#008060]">{discountFeedback}</span>
                     )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[#EFEFEF]">
                     <div>
                        <label className="block text-[11px] text-[#616161] mb-1">Payment method</label>
                        <select
                           value={paymentMethod}
                           onChange={(e) => setPaymentMethod(e.target.value)}
                           className="w-full h-8 px-2.5 rounded border border-[#DCDCDC] bg-white"
                        >
                           <option value="COD">Cash / COD</option>
                           <option value="PayHere">Card / PayHere</option>
                           <option value="Koko">Koko Pay</option>
                        </select>
                     </div>

                     <div>
                        <label className="block text-[11px] text-[#616161] mb-1">Shipping (LKR)</label>
                        <input
                           type="number"
                           min="0"
                           value={shippingPrice}
                           onChange={(e) => setShippingPrice(e.target.value)}
                           className="w-full h-8 px-2.5 rounded border border-[#DCDCDC] bg-white"
                        />
                     </div>

                     <div className="flex flex-col justify-end text-right">
                        <span className="text-[11px] text-[#616161]">Order Total</span>
                        <span className="text-base font-semibold text-[#1A1A1A]">
                           LKR {total.toLocaleString()}
                        </span>
                     </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-2">
                     <label className="flex items-center gap-2 cursor-pointer">
                        <input
                           type="checkbox"
                           checked={isDraft}
                           onChange={(e) => setIsDraft(e.target.checked)}
                           className="rounded accent-[#008060]"
                        />
                        <span>Save as Draft order</span>
                     </label>

                     {!isDraft && (
                        <label className="flex items-center gap-2 cursor-pointer">
                           <input
                              type="checkbox"
                              checked={isPaid}
                              onChange={(e) => setIsPaid(e.target.checked)}
                              className="rounded accent-[#008060]"
                           />
                           <span>Mark payment as collected (Paid)</span>
                        </label>
                     )}
                  </div>

                  <input
                     type="text"
                     placeholder="Internal staff note (optional)"
                     value={staffNote}
                     onChange={(e) => setStaffNote(e.target.value)}
                     className="w-full h-8 px-3 rounded border border-[#DCDCDC] bg-white"
                  />
               </div>

               <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EFEFEF]">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">
                     Cancel
                  </button>
                  <button
                     type="submit"
                     disabled={submitting}
                     className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold disabled:opacity-50"
                  >
                     {submitting ? 'Saving...' : isDraft ? 'Create draft order' : 'Create order'}
                  </button>
               </div>
            </form>
         </div>
      </div>
   );
};

export const OrderDetailDrawer = ({ order, onClose, onOrderUpdated }) => {
   const [trackingInput, setTrackingInput] = useState('');
   const [carrierInput, setCarrierInput] = useState('Fadar Express');
   const [noteInput, setNoteInput] = useState('');
   const [editingAddress, setEditingAddress] = useState(false);
   const [addressData, setAddressData] = useState({});
   const [busy, setBusy] = useState(false);

   useEffect(() => {
      if (order) {
         setTrackingInput(order.trackingNumber || '');
         setAddressData({
            firstName: order.shippingAddress?.firstName || '',
            lastName: order.shippingAddress?.lastName || '',
            address: order.shippingAddress?.address || '',
            city: order.shippingAddress?.city || '',
            phone: order.shippingAddress?.phone || ''
         });
      }
   }, [order]);

   if (!order) return null;

   const runAction = async (fn) => {
      setBusy(true);
      try {
         const res = await fn();
         if (res?.data?.data) onOrderUpdated(res.data.data);
      } catch (err) {
         alert(err.response?.data?.message || err.message);
      } finally {
         setBusy(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex justify-end" onClick={onClose}>
         <div
            className="w-full max-w-4xl h-full bg-[#F1F1F1] overflow-y-auto shadow-2xl border-l border-[#DCDCDC]"
            onClick={(e) => e.stopPropagation()}
         >
            {/* Top Order Header */}
            <div className="sticky top-0 z-20 bg-white border-b border-[#DCDCDC] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
               <div>
                  <div className="flex items-center gap-2.5">
                     <h2 className="text-lg font-semibold text-[#1A1A1A]">
                        {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}
                     </h2>
                     <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium capitalize", order.isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800')}>
                        {order.financialStatus || (order.isPaid ? 'Paid' : 'Payment pending')}
                     </span>
                     <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium capitalize", STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700')}>
                        {order.fulfillmentStatus || order.status}
                     </span>
                  </div>
                  <p className="text-xs text-[#616161] mt-0.5">
                     {new Date(order.createdAt).toLocaleString()} · {order.channel || 'Online Store'}
                  </p>
               </div>

               <div className="flex items-center gap-2">
                  <button
                     type="button"
                     onClick={() => window.print()}
                     className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                     <Printer size={14} /> Print slip
                  </button>
                  <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                     <X size={18} />
                  </button>
               </div>
            </div>

            <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
               {/* Left Main Column */}
               <div className="lg:col-span-2 space-y-5">
                  {/* Fulfillment Card */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <PackageCheck size={16} className={order.fulfillmentStatus === 'fulfilled' ? 'text-emerald-600' : 'text-amber-600'} />
                           <h3 className="text-sm font-semibold text-[#1A1A1A] capitalize">
                              {order.fulfillmentStatus === 'fulfilled' ? `Fulfilled (${order.orderItems?.length})` : `Unfulfilled (${order.orderItems?.length})`}
                           </h3>
                        </div>
                        {order.trackingNumber && (
                           <span className="text-xs font-mono bg-[#F6F6F7] px-2.5 py-1 rounded border border-[#E3E3E3]">
                              Tracking: {order.trackingNumber}
                           </span>
                        )}
                     </div>

                     <div className="divide-y divide-[#F1F1F1] border-y border-[#F1F1F1]">
                        {(order.orderItems || []).map((item, i) => (
                           <div key={i} className="py-3 flex items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-3 min-w-0">
                                 <img src={item.image || '/images/products/tee-black.jpg'} alt="" className="w-10 h-12 object-cover rounded border border-[#E3E3E3] shrink-0" />
                                 <div className="min-w-0">
                                    <p className="font-medium text-[#1A1A1A] truncate">{item.name}</p>
                                    <p className="text-[#6D7175]">Size {item.size || 'One Size'} · {item.color || 'Default'}</p>
                                 </div>
                              </div>
                              <div className="text-right shrink-0 tabular-nums">
                                 <p className="text-[#303030]">LKR {Number(item.price).toLocaleString()} × {item.qty}</p>
                                 <p className="font-semibold text-[#1A1A1A]">LKR {(item.price * item.qty).toLocaleString()}</p>
                              </div>
                           </div>
                        ))}
                     </div>

                     {/* Fulfill Action Controls */}
                     <div className="flex flex-wrap items-center gap-2 pt-1">
                        <input
                           type="text"
                           placeholder="Tracking / Waybill number..."
                           value={trackingInput}
                           onChange={(e) => setTrackingInput(e.target.value)}
                           className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-[#DCDCDC] text-xs"
                        />
                        <select
                           value={carrierInput}
                           onChange={(e) => setCarrierInput(e.target.value)}
                           className="h-9 px-2.5 rounded-lg border border-[#DCDCDC] bg-white text-xs"
                        >
                           <option value="Fadar Express">Fadar Express</option>
                           <option value="PromptX">PromptX</option>
                           <option value="Showroom Pickup">Showroom Pickup</option>
                        </select>
                        <button
                           type="button"
                           disabled={busy}
                           onClick={() => runAction(() => api.put(`/orders/${order._id}/fulfill`, { trackingNumber: trackingInput, carrier: carrierInput }))}
                           className="h-9 px-4 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                           <Truck size={14} /> Fulfill items
                        </button>
                     </div>
                  </div>

                  {/* Payment Summary Card */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                           <CreditCard size={16} className={order.isPaid ? 'text-emerald-600' : 'text-amber-600'} />
                           <h3 className="text-sm font-semibold text-[#1A1A1A]">
                              {order.isPaid ? 'Paid' : 'Payment pending'} · {order.paymentMethod}
                           </h3>
                        </div>
                        <div className="flex items-center gap-2">
                           {!order.isPaid && (
                              <button
                                 type="button"
                                 disabled={busy}
                                 onClick={() => runAction(() => api.put(`/orders/${order._id}/mark-paid`))}
                                 className="px-3 py-1.5 rounded-lg bg-[#1A1A1A] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1"
                              >
                                 <CheckCircle2 size={13} /> Mark as paid
                              </button>
                           )}
                           {order.isPaid && order.financialStatus !== 'refunded' && (
                              <button
                                 type="button"
                                 disabled={busy}
                                 onClick={() => {
                                    if (window.confirm('Issue a full refund for this order?')) {
                                       runAction(() => api.post(`/orders/${order._id}/refund`, { amount: order.totalPrice, reason: 'Merchant refund' }));
                                    }
                                 }}
                                 className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1"
                              >
                                 <RotateCcw size={13} /> Refund
                              </button>
                           )}
                        </div>
                     </div>

                     <div className="space-y-1.5 text-xs text-[#616161]">
                        <div className="flex justify-between">
                           <span>Subtotal</span>
                           <span>LKR {Number(order.itemsPrice || 0).toLocaleString()}</span>
                        </div>
                        {order.discountAmount > 0 && (
                           <div className="flex justify-between text-emerald-700">
                              <span>Discount ({order.discountCode})</span>
                              <span>-LKR {Number(order.discountAmount).toLocaleString()}</span>
                           </div>
                        )}
                        <div className="flex justify-between">
                           <span>Shipping</span>
                           <span>{order.shippingPrice > 0 ? `LKR ${Number(order.shippingPrice).toLocaleString()}` : 'Free'}</span>
                        </div>
                        {order.refundedAmount > 0 && (
                           <div className="flex justify-between text-rose-700">
                              <span>Refunded</span>
                              <span>-LKR {Number(order.refundedAmount).toLocaleString()}</span>
                           </div>
                        )}
                        <div className="flex justify-between pt-2 border-t border-[#EFEFEF] text-sm font-semibold text-[#1A1A1A]">
                           <span>Total</span>
                           <span>LKR {Number(order.totalPrice || 0).toLocaleString()}</span>
                        </div>
                     </div>
                  </div>

                  {/* Shopify Order Timeline */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <h3 className="text-sm font-semibold text-[#1A1A1A]">Timeline</h3>

                     <form
                        onSubmit={(e) => {
                           e.preventDefault();
                           if (!noteInput.trim()) return;
                           runAction(async () => {
                              const res = await api.post(`/orders/${order._id}/note`, { message: noteInput });
                              setNoteInput('');
                              return res;
                           });
                        }}
                        className="flex gap-2"
                     >
                        <input
                           type="text"
                           placeholder="Leave a comment or staff note..."
                           value={noteInput}
                           onChange={(e) => setNoteInput(e.target.value)}
                           className="flex-1 h-9 px-3 rounded-lg border border-[#DCDCDC] text-xs"
                        />
                        <button
                           type="submit"
                           disabled={busy || !noteInput.trim()}
                           className="px-4 h-9 rounded-lg border border-[#DCDCDC] bg-[#FAFAFA] hover:bg-[#EFEFEF] text-xs font-medium disabled:opacity-40"
                        >
                           Post
                        </button>
                     </form>

                     <div className="space-y-3 pl-3 border-l-2 border-[#E3E3E3]">
                        {(order.timeline || []).map((ev, idx) => (
                           <div key={idx} className="relative pl-3 text-xs">
                              <span className="w-2 h-2 rounded-full bg-[#8C9196] absolute -left-[17px] top-1.5" />
                              <p className="text-[#1A1A1A] font-medium">{ev.message}</p>
                              <p className="text-[11px] text-[#8C9196]">
                                 {ev.author} · {new Date(ev.createdAt).toLocaleString()}
                              </p>
                           </div>
                        ))}
                     </div>
                  </div>
               </div>

               {/* Right Sidebar */}
               <div className="space-y-5">
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3 text-xs">
                     <h3 className="text-sm font-semibold text-[#1A1A1A]">Order Status</h3>
                     <select
                        value={order.status}
                        onChange={(e) => runAction(() => api.put(`/orders/${order._id}/status`, { status: e.target.value }))}
                        className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white font-medium capitalize"
                     >
                        {['draft', 'pending', 'paid', 'processing', 'packaged', 'out for delivery', 'delivered', 'completed', 'cancelled', 'returned'].map((st) => (
                           <option key={st} value={st}>{st}</option>
                        ))}
                     </select>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3 text-xs">
                     <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Customer</h3>
                        <button
                           type="button"
                           onClick={() => setEditingAddress(!editingAddress)}
                           className="text-xs font-medium text-[#008060] hover:underline"
                        >
                           {editingAddress ? 'Cancel' : 'Edit'}
                        </button>
                     </div>

                     {editingAddress ? (
                        <div className="space-y-2">
                           <input
                              type="text"
                              value={addressData.firstName}
                              onChange={(e) => setAddressData({ ...addressData, firstName: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                              placeholder="First name"
                           />
                           <input
                              type="text"
                              value={addressData.lastName}
                              onChange={(e) => setAddressData({ ...addressData, lastName: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                              placeholder="Last name"
                           />
                           <input
                              type="text"
                              value={addressData.phone}
                              onChange={(e) => setAddressData({ ...addressData, phone: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                              placeholder="Phone"
                           />
                           <input
                              type="text"
                              value={addressData.address}
                              onChange={(e) => setAddressData({ ...addressData, address: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                              placeholder="Address"
                           />
                           <input
                              type="text"
                              value={addressData.city}
                              onChange={(e) => setAddressData({ ...addressData, city: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                              placeholder="City"
                           />
                           <button
                              type="button"
                              onClick={() => {
                                 runAction(() => api.put(`/orders/${order._id}/address`, addressData));
                                 setEditingAddress(false);
                              }}
                              className="w-full h-8 rounded bg-[#008060] text-white font-semibold"
                           >
                              Save address
                           </button>
                        </div>
                     ) : (
                        <div className="space-y-2 text-[#616161]">
                           <p className="font-semibold text-[#1A1A1A]">
                              {order.shippingAddress?.firstName} {order.shippingAddress?.lastName}
                           </p>
                           <p>{order.email}</p>
                           <p>{order.shippingAddress?.phone}</p>
                           <div className="pt-2 border-t border-[#F1F1F1]">
                              <p className="text-[11px] font-medium text-[#1A1A1A] mb-0.5">Shipping address</p>
                              <p>{order.shippingAddress?.address}</p>
                              <p>{order.shippingAddress?.city}</p>
                           </div>
                        </div>
                     )}
                  </div>

                  {order.staffNote && (
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-2 text-xs">
                        <h3 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                           <MessageSquare size={14} /> Notes
                        </h3>
                        <p className="text-[#616161]">{order.staffNote}</p>
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
};

const AdminOrders = () => {
   const [orders, setOrders] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [tab, setTab] = useState('all'); // 'all' | 'unfulfilled' | 'unpaid' | 'fulfilled' | 'cancelled'
   const [selectedOrder, setSelectedOrder] = useState(null);
   const [selectedIds, setSelectedIds] = useState([]);
   const [createOpen, setCreateOpen] = useState(false);
   const { token } = useAuth();

   const fetchOrders = async () => {
      setLoading(true);
      try {
         const res = await api.get('/orders?excludeStatus=draft&limit=200');
         setOrders(res.data?.data || []);
      } catch (err) {
         console.error('Error fetching orders:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      if (token) fetchOrders();
   }, [token]);

   const filteredOrders = useMemo(() => {
      return orders.filter((o) => {
         if (tab === 'unfulfilled' && (o.fulfillmentStatus === 'fulfilled' || o.isDelivered)) return false;
         if (tab === 'unpaid' && o.isPaid) return false;
         if (tab === 'fulfilled' && o.fulfillmentStatus !== 'fulfilled' && !o.isDelivered) return false;
         if (tab === 'cancelled' && o.status !== 'cancelled' && o.status !== 'returned') return false;

         const q = searchTerm.trim().toLowerCase();
         if (!q) return true;
         const name = `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase();
         return (
            (o.orderNumber || '').toLowerCase().includes(q) ||
            o._id.toLowerCase().includes(q) ||
            name.includes(q) ||
            (o.email || '').toLowerCase().includes(q) ||
            (o.shippingAddress?.city || '').toLowerCase().includes(q)
         );
      });
   }, [orders, tab, searchTerm]);

   const toggleSelectAll = () => {
      if (selectedIds.length === filteredOrders.length) {
         setSelectedIds([]);
      } else {
         setSelectedIds(filteredOrders.map((o) => o._id));
      }
   };

   const handleBulkStatus = async (status) => {
      if (!selectedIds.length) return;
      try {
         await api.put('/orders/batch-status', { ids: selectedIds, status });
         setSelectedIds([]);
         fetchOrders();
      } catch (err) {
         alert('Bulk update failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const exportCsv = () => {
      const rows = [
         ['Order', 'Date', 'Customer', 'Email', 'City', 'Payment', 'Fulfillment', 'Total LKR'],
         ...filteredOrders.map((o) => [
            o.orderNumber || o._id,
            new Date(o.createdAt).toLocaleDateString(),
            `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.trim(),
            o.email,
            o.shippingAddress?.city || '',
            o.isPaid ? 'Paid' : 'Pending',
            o.fulfillmentStatus || o.status,
            o.totalPrice
         ])
      ];
      const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'latest-smart-orders.csv';
      a.click();
      URL.revokeObjectURL(url);
   };

   return (
      <div className="space-y-5 pb-16">
         {/* Shopify Orders Header */}
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Orders</h1>
               <p className="text-xs text-[#616161] mt-0.5">Track fulfillment, capture payments, and review customer timelines.</p>
            </div>
            <div className="flex items-center gap-2">
               <button
                  type="button"
                  onClick={exportCsv}
                  className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1.5"
               >
                  <Download size={14} /> Export
               </button>
               <Link
                  to="/admin/orders/drafts"
                  className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium"
               >
                  Drafts
               </Link>
               <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Create order
               </button>
            </div>
         </div>

         {/* Main Table Card */}
         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            {/* Tabs & Search */}
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
               <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {[
                     { id: 'all', label: 'All' },
                     { id: 'unfulfilled', label: 'Unfulfilled' },
                     { id: 'unpaid', label: 'Unpaid' },
                     { id: 'fulfilled', label: 'Fulfilled' },
                     { id: 'cancelled', label: 'Cancelled' }
                  ].map((t) => (
                     <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={cn(
                           "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                           tab === t.id ? "bg-[#EBEBEB] text-[#1A1A1A] font-semibold" : "text-[#616161] hover:bg-[#F6F6F7]"
                        )}
                     >
                        {t.label}
                     </button>
                  ))}
               </div>

               <div className="relative w-full sm:w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Filter orders..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                  />
               </div>
            </div>

            {/* Bulk Toolbar */}
            {selectedIds.length > 0 && (
               <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#1A1A1A]">{selectedIds.length} selected</span>
                  <div className="flex items-center gap-2">
                     <button type="button" onClick={() => handleBulkStatus('paid')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Mark paid
                     </button>
                     <button type="button" onClick={() => handleBulkStatus('delivered')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Mark delivered
                     </button>
                     <button type="button" onClick={() => handleBulkStatus('cancelled')} className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-medium">
                        Cancel
                     </button>
                  </div>
               </div>
            )}

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[780px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="pl-4 py-3 w-8">
                           <button type="button" onClick={toggleSelectAll} aria-label="Select all orders" className="text-[#8C9196]">
                              {selectedIds.length > 0 && selectedIds.length === filteredOrders.length
                                 ? <CheckSquare size={15} className="text-[#008060]" />
                                 : <Square size={15} />}
                           </button>
                        </th>
                        <th className="px-3 py-3 font-medium">Order</th>
                        <th className="px-3 py-3 font-medium">Date</th>
                        <th className="px-3 py-3 font-medium">Customer</th>
                        <th className="px-3 py-3 font-medium">Channel</th>
                        <th className="px-3 py-3 font-medium">Payment</th>
                        <th className="px-3 py-3 font-medium">Fulfillment</th>
                        <th className="px-4 py-3 font-medium text-right">Total</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr>
                           <td colSpan="8" className="py-12 text-center text-[#6D7175]">Loading orders...</td>
                        </tr>
                     ) : filteredOrders.length === 0 ? (
                        <tr>
                           <td colSpan="8" className="py-12 text-center text-[#6D7175]">No matching orders found.</td>
                        </tr>
                     ) : (
                        filteredOrders.map((order) => {
                           const isChecked = selectedIds.includes(order._id);
                           return (
                              <tr
                                 key={order._id}
                                 onClick={() => setSelectedOrder(order)}
                                 className="hover:bg-[#FAFAFA] cursor-pointer transition-colors"
                              >
                                 <td
                                    className="pl-4 py-3"
                                    onClick={(e) => {
                                       e.stopPropagation();
                                       setSelectedIds((prev) =>
                                          prev.includes(order._id) ? prev.filter((id) => id !== order._id) : [...prev, order._id]
                                       );
                                    }}
                                 >
                                    {isChecked
                                       ? <CheckSquare size={15} className="text-[#008060]" />
                                       : <Square size={15} className="text-[#C4C4C4]" />}
                                 </td>
                                 <td className="px-3 py-3 font-semibold text-[#1A1A1A]">
                                    {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">
                                    {new Date(order.createdAt).toLocaleDateString()}
                                 </td>
                                 <td className="px-3 py-3 text-[#303030]">
                                    {order.shippingAddress?.firstName
                                       ? `${order.shippingAddress.firstName} ${order.shippingAddress.lastName || ''}`
                                       : order.email}
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">{order.channel || 'Online Store'}</td>
                                 <td className="px-3 py-3">
                                    <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium", order.isPaid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800')}>
                                       {order.isPaid ? 'Paid' : 'Pending'}
                                    </span>
                                 </td>
                                 <td className="px-3 py-3">
                                    <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium capitalize", STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700')}>
                                       {order.fulfillmentStatus || order.status}
                                    </span>
                                 </td>
                                 <td className="px-4 py-3 text-right font-semibold text-[#1A1A1A] tabular-nums">
                                    LKR {Number(order.totalPrice || 0).toLocaleString()}
                                 </td>
                              </tr>
                           );
                        })
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         <CreateOrderModal
            isOpen={createOpen}
            onClose={() => setCreateOpen(false)}
            onCreated={fetchOrders}
         />

         <OrderDetailDrawer
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
            onOrderUpdated={(updated) => {
               setSelectedOrder(updated);
               setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
            }}
         />
      </div>
   );
};

export { CreateOrderModal };
export default AdminOrders;
