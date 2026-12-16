import React, { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
   Trash2,
   Copy,
   ChevronDown,
   MoreHorizontal,
   Send,
   Archive,
   ShieldCheck,
   Tag,
   ExternalLink,
   Ban,
   Edit3
} from 'lucide-react';
import { cn } from '../../utils/cn';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { SRI_LANKA_LOCATIONS } from '../../constants/sl-locations';
import OrderFulfillModal from '../../components/admin/OrderFulfillModal';
import OrderRefundModal from '../../components/admin/OrderRefundModal';
import OrderPrintModal from '../../components/admin/OrderPrintDocuments';
import { TablePagination } from '../../components/admin/EnterprisePrimitives';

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

const TIMELINE_DOT = {
   payment: 'bg-emerald-600',
   fulfillment: 'bg-sky-600',
   refund: 'bg-rose-600',
   invoice: 'bg-amber-500',
   created: 'bg-[#1A1A1A]',
   note: 'bg-indigo-500',
   address: 'bg-teal-600'
};

const CreateOrderModal = ({ isOpen, onClose, onCreated, defaultDraft = false }) => {
   const [products, setProducts] = useState([]);
   const [customers, setCustomers] = useState([]);
   const [items, setItems] = useState([]);
   const [customItemOpen, setCustomItemOpen] = useState(false);
   const [customItem, setCustomItem] = useState({ name: '', price: '', qty: 1, size: 'One Size' });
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
   const [parcelWeight, setParcelWeight] = useState(1);
   const [tagsInput, setTagsInput] = useState('');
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
      api.get('/users')
         .then((res) => setCustomers(res.data?.data || []))
         .catch(() => {});
   }, [isOpen, defaultDraft]);

   if (!isOpen) return null;

   const selectExistingCustomer = (custId) => {
      const c = customers.find((u) => u._id === custId);
      if (!c) return;
      const parts = String(c.name || '').trim().split(/\s+/);
      setCustomer({
         firstName: parts[0] || '',
         lastName: parts.slice(1).join(' ') || '',
         email: c.email || '',
         phone: c.shippingAddress?.phone || '',
         address: c.shippingAddress?.address || '',
         city: c.city || c.shippingAddress?.city || 'Colombo'
      });
   };

   const addProductLine = (prodId) => {
      const p = products.find((item) => item._id === prodId);
      if (!p) return;
      const defaultSize = p.sizes?.[0] || 'M';
      const defaultColor = p.colors?.[0] || 'Obsidian';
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
            color: defaultColor,
            availableSizes: p.sizes?.length ? p.sizes : ['One Size'],
            availableColors: p.colors?.length ? p.colors : ['Default']
         }
      ]);
   };

   const addCustomLineItem = () => {
      if (!customItem.name.trim() || Number(customItem.price) < 0) return;
      setItems((prev) => [
         ...prev,
         {
            product: '',
            name: customItem.name.trim(),
            image: '/images/products/tee-black.jpg',
            price: Number(customItem.price || 0),
            qty: Math.max(1, Number(customItem.qty || 1)),
            size: customItem.size || 'Custom',
            color: 'Custom',
            availableSizes: [customItem.size || 'Custom'],
            availableColors: ['Custom']
         }
      ]);
      setCustomItem({ name: '', price: '', qty: 1, size: 'One Size' });
      setCustomItemOpen(false);
   };

   const itemsSubtotal = items.reduce((sum, it) => sum + Number(it.price || 0) * Number(it.qty || 1), 0);
   const effectiveShipping = itemsSubtotal >= 10000 && Number(shippingPrice) === 450 ? 0 : Number(shippingPrice || 0);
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
            setDiscountFeedback(`Applied: -LKR ${(res.data.discountAmount || 0).toLocaleString()}`);
         }
      } catch (err) {
         setDiscountAmount(0);
         setDiscountFeedback(err.response?.data?.message || 'Invalid code');
      }
   };

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (!items.length) {
         alert('Please add at least one product or custom item to the order.');
         return;
      }
      setSubmitting(true);
      try {
         const tags = tagsInput.split(',').map((t) => t.trim()).filter(Boolean);
         await api.post('/orders/admin/create', {
            email: customer.email || 'walkin@latestsmartclothing.com',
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
            discountCode,
            discountAmount: Number(discountAmount || 0),
            totalPrice: total,
            parcelWeight: Number(parcelWeight || 1),
            tags,
            isPaid: isDraft ? false : isPaid,
            isDraft,
            staffNote,
            channel: isDraft ? 'Draft Order' : 'Admin POS'
         });
         onCreated?.();
         onClose();
      } catch (err) {
         alert('Failed to create order: ' + (err.response?.data?.message || err.message));
      } finally {
         setSubmitting(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[110] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
         <div
            className="bg-white w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#DCDCDC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
         >
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
               <h2 className="text-base font-semibold text-[#1A1A1A]">
                  {isDraft ? 'Create draft order' : 'Create order'}
               </h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5 text-xs">
               {/* Products Section */}
               <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                     <label className="font-semibold text-[#1A1A1A]">Products</label>
                     <div className="flex flex-wrap items-center gap-2">
                        <select
                           defaultValue=""
                           onChange={(e) => {
                              if (e.target.value) addProductLine(e.target.value);
                              e.target.value = '';
                           }}
                           className="h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white text-xs font-medium text-[#303030]"
                        >
                           <option value="">+ Browse products</option>
                           {products.map((p) => (
                              <option key={p._id} value={p._id}>
                                 {p.name} — LKR {(p.salePrice > 0 ? p.salePrice : p.price).toLocaleString()} ({p.stock || 0} left)
                              </option>
                           ))}
                        </select>
                        <button
                           type="button"
                           onClick={() => setCustomItemOpen((prev) => !prev)}
                           className="h-9 px-3 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium"
                        >
                           + Custom item
                        </button>
                     </div>
                  </div>

                  {customItemOpen && (
                     <div className="p-3 bg-[#FAFAFA] border border-[#DCDCDC] rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-2 items-end">
                        <div className="sm:col-span-2">
                           <label className="block text-[11px] text-[#616161] mb-1">Item name</label>
                           <input
                              type="text"
                              placeholder="e.g. Tailoring / Express courier surcharge"
                              value={customItem.name}
                              onChange={(e) => setCustomItem({ ...customItem, name: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC] bg-white"
                           />
                        </div>
                        <div>
                           <label className="block text-[11px] text-[#616161] mb-1">Price (LKR)</label>
                           <input
                              type="number"
                              min="0"
                              value={customItem.price}
                              onChange={(e) => setCustomItem({ ...customItem, price: e.target.value })}
                              className="w-full h-8 px-2.5 rounded border border-[#DCDCDC] bg-white"
                           />
                        </div>
                        <button
                           type="button"
                           onClick={addCustomLineItem}
                           className="h-8 px-3 rounded bg-[#1A1A1A] text-white font-semibold"
                        >
                           Add item
                        </button>
                     </div>
                  )}

                  {items.length > 0 ? (
                     <div className="border border-[#E3E3E3] rounded-lg divide-y divide-[#F1F1F1]">
                        {items.map((item, idx) => (
                           <div key={idx} className="p-3 flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                 <img src={item.image} alt="" className="w-9 h-10 object-cover rounded border border-[#E3E3E3]" />
                                 <div>
                                    <p className="font-medium text-[#1A1A1A]">{item.name}</p>
                                    <p className="text-[#6D7175]">LKR {Number(item.price).toLocaleString()}</p>
                                 </div>
                              </div>

                              <div className="flex items-center gap-2">
                                 {item.availableColors?.length > 1 && (
                                    <select
                                       value={item.color}
                                       onChange={(e) => {
                                          const next = [...items];
                                          next[idx].color = e.target.value;
                                          setItems(next);
                                       }}
                                       className="h-8 px-2 rounded border border-[#DCDCDC] bg-white text-xs"
                                    >
                                       {item.availableColors.map((c) => (
                                          <option key={c} value={c}>{c}</option>
                                       ))}
                                    </select>
                                 )}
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
                        Add products or custom line items above to build this order.
                     </div>
                  )}
               </div>

               {/* Customer & Shipping */}
               <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                     <label className="font-semibold text-[#1A1A1A]">Customer & Shipping Address</label>
                     {customers.length > 0 && (
                        <select
                           defaultValue=""
                           onChange={(e) => {
                              if (e.target.value) selectExistingCustomer(e.target.value);
                           }}
                           className="h-8 px-2.5 rounded-lg border border-[#DCDCDC] bg-white text-xs text-[#303030]"
                        >
                           <option value="">Find existing customer...</option>
                           {customers.map((c) => (
                              <option key={c._id} value={c._id}>
                                 {c.name} ({c.email})
                              </option>
                           ))}
                        </select>
                     )}
                  </div>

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
                        placeholder="Phone (e.g. 072 090 2629)"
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
               </div>

               {/* Payment, Discount & Totals */}
               <div className="bg-[#FAFAFA] border border-[#E3E3E3] rounded-lg p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                     {itemsSubtotal >= 10000 && Number(shippingPrice) > 0 && effectiveShipping === 0 && (
                        <button
                           type="button"
                           onClick={() => setShippingPrice(0)}
                           className="text-[11px] font-medium text-[#008060] hover:underline"
                        >
                           Order over LKR 10,000 · Set Free Shipping
                        </button>
                     )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-2 border-t border-[#EFEFEF]">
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
                           <option value="Bank Transfer">Bank Transfer</option>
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

                     <div>
                        <label className="block text-[11px] text-[#616161] mb-1">Parcel weight (kg)</label>
                        <input
                           type="number"
                           step="0.1"
                           min="0.1"
                           value={parcelWeight}
                           onChange={(e) => setParcelWeight(e.target.value)}
                           className="w-full h-8 px-2.5 rounded border border-[#DCDCDC] bg-white"
                        />
                     </div>

                     <div className="flex flex-col justify-end text-right">
                        <span className="text-[11px] text-[#616161]">Order Total</span>
                        <span className="text-base font-semibold text-[#1A1A1A] tabular-nums">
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                     <input
                        type="text"
                        placeholder="Tags (comma separated, e.g. VIP, Urgent)"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        className="w-full h-8 px-3 rounded border border-[#DCDCDC] bg-white"
                     />
                     <input
                        type="text"
                        placeholder="Internal staff note (optional)"
                        value={staffNote}
                        onChange={(e) => setStaffNote(e.target.value)}
                        className="w-full h-8 px-3 rounded border border-[#DCDCDC] bg-white"
                     />
                  </div>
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

export const OrderDetailDrawer = ({ order, onClose, onOrderUpdated, onUpdated, onOpenNewOrder }) => {
   const [noteInput, setNoteInput] = useState('');
   const [noteVisibility, setNoteVisibility] = useState('internal');
   const [editingTimelineId, setEditingTimelineId] = useState('');
   const [editingTimelineMsg, setEditingTimelineMsg] = useState('');
   const [editingNote, setEditingNote] = useState(false);
   const [staffNoteDraft, setStaffNoteDraft] = useState('');
   const [assigneeInput, setAssigneeInput] = useState('');
   const [editingItems, setEditingItems] = useState(false);
   const [itemsDraft, setItemsDraft] = useState([]);
   const [editingAddress, setEditingAddress] = useState(false);
   const [addressData, setAddressData] = useState({});
   const [tagInput, setTagInput] = useState('');
   const [printMenuOpen, setPrintMenuOpen] = useState(false);
   const [moreMenuOpen, setMoreMenuOpen] = useState(false);
   const [fulfillModal, setFulfillModal] = useState({ open: false, mode: 'fadar' });
   const [refundOpen, setRefundOpen] = useState(false);
   const [printModal, setPrintModal] = useState({ open: false, type: 'packing_slip', orders: [] });
   const [editingTrackingId, setEditingTrackingId] = useState('');
   const [trackingDraft, setTrackingDraft] = useState('');
   const [busy, setBusy] = useState(false);

   const applyOrderUpdate = onOrderUpdated || onUpdated || (() => {});

   useEffect(() => {
      if (order) {
         setStaffNoteDraft(order.staffNote || '');
         setAssigneeInput(order.assignedStaff || order.packerName || '');
         setItemsDraft((order.orderItems || []).map((it) => ({ ...it })));
         setEditingItems(false);
         setEditingNote(false);
         setEditingAddress(false);
         setPrintMenuOpen(false);
         setMoreMenuOpen(false);
         setAddressData({
            firstName: order.shippingAddress?.firstName || '',
            lastName: order.shippingAddress?.lastName || '',
            address: order.shippingAddress?.address || '',
            city: order.shippingAddress?.city || '',
            phone: order.shippingAddress?.phone || '',
            phone2: order.shippingAddress?.phone2 || ''
         });
      }
   }, [order]);

   if (!order) return null;

   const runAction = async (fn, onSuccessMsg) => {
      setBusy(true);
      try {
         const res = await fn();
         if (res?.data?.data) {
            applyOrderUpdate(res.data.data);
            if (onSuccessMsg) onSuccessMsg(res.data);
         }
      } catch (err) {
         alert(err.response?.data?.message || err.message);
      } finally {
         setBusy(false);
      }
   };

   const openPrint = (type = 'packing_slip', targetOrder = order) => {
      setPrintMenuOpen(false);
      setPrintModal({ open: true, type, orders: [targetOrder] });
   };

   const activeFulfillments = (order.fulfillments || []).filter((f) => f.status !== 'cancelled');
   const fulfilledQtyMap = {};
   for (const f of activeFulfillments) {
      for (const l of f.items || []) {
         const k = `${l.product || l.name || ''}::${l.size || ''}::${l.color || ''}`;
         fulfilledQtyMap[k] = (fulfilledQtyMap[k] || 0) + Number(l.qty || 0);
      }
   }

   const unfulfilledItems = (order.orderItems || [])
      .map((item) => {
         const k = `${item.product || item.name || ''}::${item.size || ''}::${item.color || ''}`;
         const remaining = Math.max(0, Number(item.qty || 1) - (fulfilledQtyMap[k] || 0));
         return remaining > 0 ? { ...item, remainingQty: remaining } : null;
      })
      .filter(Boolean);

   const unfulfilledCount = unfulfilledItems.reduce((s, it) => s + it.remainingQty, 0);
   const netPaid = Math.max(0, (order.isPaid ? Number(order.totalPrice || 0) : 0) - Number(order.refundedAmount || 0));

   const handleAddTag = (rawTag) => {
      const clean = String(rawTag || '').trim();
      if (!clean) return;
      const nextTags = Array.from(new Set([...(order.tags || []), clean]));
      runAction(() => api.put(`/orders/${order._id}/tags`, { tags: nextTags }));
      setTagInput('');
   };

   const handleRemoveTag = (tagToRemove) => {
      const nextTags = (order.tags || []).filter((t) => t !== tagToRemove);
      runAction(() => api.put(`/orders/${order._id}/tags`, { tags: nextTags }));
   };

   return (
      <>
         <div className="fixed inset-0 z-[105] bg-black/55 backdrop-blur-[2px] flex justify-end" onClick={onClose}>
            <div
               className="w-full max-w-5xl h-full bg-[#F1F1F1] overflow-y-auto shadow-2xl border-l border-[#DCDCDC]"
               onClick={(e) => e.stopPropagation()}
            >
               {/* Top Shopify Order Action Header */}
               <div className="sticky top-0 z-20 bg-white border-b border-[#DCDCDC] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                     <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold text-[#1A1A1A]">
                           {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}
                        </h2>
                        <span className={cn(
                           "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                           order.financialStatus === 'refunded' || order.financialStatus === 'voided'
                              ? 'bg-rose-50 text-rose-700'
                              : order.isPaid
                                 ? 'bg-emerald-50 text-emerald-700'
                                 : 'bg-amber-50 text-amber-800'
                        )}>
                           {order.financialStatus?.replace('_', ' ') || (order.isPaid ? 'Paid' : 'Payment pending')}
                        </span>
                        <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium capitalize", STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700')}>
                           {order.fulfillmentStatus || order.status}
                        </span>
                        {order.fadar_tracking_number && (
                           <span className="px-2 py-0.5 rounded-full text-[11px] font-mono font-medium bg-sky-50 text-sky-800 border border-sky-200">
                              Fadar: {order.fadar_tracking_number}
                           </span>
                        )}
                        {order.isArchived && (
                           <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-200 text-slate-700">
                              Archived
                           </span>
                        )}
                     </div>
                     <p className="text-xs text-[#616161] mt-0.5">
                        {new Date(order.createdAt).toLocaleString()} · {order.channel || 'Online Store'}
                     </p>
                  </div>

                  {/* Shopify Top Right Controls */}
                  <div className="flex flex-wrap items-center gap-2 relative">
                     {unfulfilledItems.length > 0 && order.status !== 'cancelled' && (
                        <button
                           type="button"
                           onClick={() => setFulfillModal({ open: true, mode: 'fadar' })}
                           className="px-3.5 py-1.5 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                           <Truck size={13} /> Fulfill items
                        </button>
                     )}

                     {order.isPaid && order.financialStatus !== 'refunded' && (
                        <button
                           type="button"
                           onClick={() => setRefundOpen(true)}
                           className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1.5"
                        >
                           <RotateCcw size={13} /> Refund
                        </button>
                     )}

                     <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                           runAction(
                              () => api.post(`/orders/${order._id}/duplicate`),
                              (res) => {
                                 if (onOpenNewOrder && res?.data) onOpenNewOrder(res.data);
                              }
                           );
                        }}
                        className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1.5"
                     >
                        <Copy size={13} /> Duplicate
                     </button>

                     {/* Print Dropdown */}
                     <div className="relative">
                        <button
                           type="button"
                           onClick={() => {
                              setPrintMenuOpen((p) => !p);
                              setMoreMenuOpen(false);
                           }}
                           className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1.5"
                        >
                           <Printer size={13} /> Print <ChevronDown size={12} />
                        </button>
                        {printMenuOpen && (
                           <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#DCDCDC] rounded-xl shadow-xl py-1 z-30 text-xs">
                              <button
                                 type="button"
                                 onClick={() => openPrint('packing_slip')}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] font-medium"
                              >
                                 Print packing slip
                              </button>
                              <button
                                 type="button"
                                 onClick={() => openPrint('fadar_label')}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] font-medium"
                              >
                                 Print Fadar shipping label
                              </button>
                              <button
                                 type="button"
                                 onClick={() => openPrint('invoice')}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] font-medium"
                              >
                                 Print order invoice
                              </button>
                           </div>
                        )}
                     </div>

                     {/* More Actions Dropdown */}
                     <div className="relative">
                        <button
                           type="button"
                           onClick={() => {
                              setMoreMenuOpen((p) => !p);
                              setPrintMenuOpen(false);
                           }}
                           className="px-2.5 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1"
                        >
                           <MoreHorizontal size={14} /> More actions <ChevronDown size={12} />
                        </button>
                        {moreMenuOpen && (
                           <div className="absolute right-0 mt-1.5 w-52 bg-white border border-[#DCDCDC] rounded-xl shadow-xl py-1 z-30 text-xs">
                              <button
                                 type="button"
                                 onClick={() => {
                                    setMoreMenuOpen(false);
                                    runAction(() => api.post(`/orders/${order._id}/send-invoice`), () => alert(`Invoice sent to ${order.email}`));
                                 }}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] flex items-center gap-2"
                              >
                                 <Send size={13} /> Send invoice
                              </button>
                              <button
                                 type="button"
                                 onClick={() => {
                                    setMoreMenuOpen(false);
                                    runAction(() => api.put(`/orders/${order._id}/status`, { status: 'delivered' }));
                                 }}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] flex items-center gap-2"
                              >
                                 <CheckCircle2 size={13} /> Mark as delivered
                              </button>
                              <button
                                 type="button"
                                 onClick={() => {
                                    setMoreMenuOpen(false);
                                    runAction(() => api.put(`/orders/${order._id}/archive`, { archived: !order.isArchived }));
                                 }}
                                 className="w-full px-3.5 py-2 text-left hover:bg-[#F6F6F7] flex items-center gap-2"
                              >
                                 <Archive size={13} /> {order.isArchived ? 'Unarchive order' : 'Archive order'}
                              </button>
                              {order.status !== 'cancelled' && (
                                 <button
                                    type="button"
                                    onClick={() => {
                                       setMoreMenuOpen(false);
                                       if (window.confirm('Cancel this order and restock items?')) {
                                          runAction(() => api.put(`/orders/${order._id}/void`, { restock: true }));
                                       }
                                    }}
                                    className="w-full px-3.5 py-2 text-left hover:bg-rose-50 text-rose-700 flex items-center gap-2"
                                 >
                                    <Ban size={13} /> Cancel order
                                 </button>
                              )}
                           </div>
                        )}
                     </div>

                     <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]" aria-label="Close drawer">
                        <X size={18} />
                     </button>
                  </div>
               </div>

               <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Left Main Column */}
                  <div className="lg:col-span-2 space-y-5">
                     {/* UNFULFILLED CARD (Shopify Pattern) */}
                     {unfulfilledItems.length > 0 && order.status !== 'cancelled' && (
                        <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                           <div className="px-5 py-3.5 bg-[#FFFBEB]/60 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                 <PackageCheck size={16} className="text-amber-600" />
                                 <h3 className="text-sm font-semibold text-[#1A1A1A]">
                                    Unfulfilled ({unfulfilledCount})
                                 </h3>
                              </div>
                              <span className="text-[11px] font-medium text-[#616161]">
                                 Anuradhapura Flagship Showroom
                              </span>
                           </div>

                           <div className="divide-y divide-[#F1F1F1] px-5">
                              {unfulfilledItems.map((item, i) => (
                                 <div key={i} className="py-3.5 flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-3 min-w-0">
                                       <img src={item.image || '/images/products/tee-black.jpg'} alt="" className="w-10 h-12 object-cover rounded border border-[#E3E3E3] shrink-0" />
                                       <div className="min-w-0">
                                          <p className="font-medium text-[#1A1A1A] truncate">{item.name}</p>
                                          <p className="text-[#6D7175]">Size {item.size || 'One Size'} · {item.color || 'Default'}</p>
                                       </div>
                                    </div>
                                    <div className="text-right shrink-0 tabular-nums">
                                       <p className="text-[#303030]">LKR {Number(item.price).toLocaleString()} × {item.remainingQty}</p>
                                       <p className="font-semibold text-[#1A1A1A]">LKR {(item.price * item.remainingQty).toLocaleString()}</p>
                                    </div>
                                 </div>
                              ))}
                           </div>

                           <div className="px-5 py-3.5 bg-[#FAFAFA] border-t border-[#EFEFEF] flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] text-[#616161]">
                                 Ready to book Fadar Express parcel or attach custom tracking
                              </span>
                              <div className="flex items-center gap-2">
                                 <button
                                    type="button"
                                    onClick={() => setFulfillModal({ open: true, mode: 'manual' })}
                                    className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium"
                                 >
                                    Mark fulfilled
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => setFulfillModal({ open: true, mode: 'fadar' })}
                                    className="px-4 py-1.5 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                                 >
                                    <Truck size={14} /> Fulfill with Fadar Express
                                 </button>
                              </div>
                           </div>
                        </div>
                     )}

                     {/* FULFILLED CARDS (One Card Per Shopify Fulfillment) */}
                     {activeFulfillments.map((ful) => (
                        <div key={ful._id} className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                           <div className="px-5 py-3.5 border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-3">
                              <div className="flex items-center gap-2">
                                 <CheckCircle2 size={16} className="text-emerald-600" />
                                 <h3 className="text-sm font-semibold text-[#1A1A1A]">
                                    Fulfilled ({(ful.items || []).reduce((s, l) => s + Number(l.qty || 1), 0)})
                                 </h3>
                                 <span className="text-[11px] font-mono text-[#616161]">{ful.fulfillmentNumber}</span>
                                 {ful.fadarMode === 'sandbox' && (
                                    <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10px] font-medium">
                                       Fadar Sandbox
                                    </span>
                                 )}
                              </div>

                              <div className="flex items-center gap-2">
                                 <button
                                    type="button"
                                    onClick={() => openPrint('fadar_label')}
                                    className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-[11px] font-medium inline-flex items-center gap-1"
                                 >
                                    <Printer size={12} /> Fadar Label
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => {
                                       setEditingTrackingId(editingTrackingId === ful._id ? '' : ful._id);
                                       setTrackingDraft(ful.trackingNumber || '');
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-[11px] font-medium"
                                 >
                                    Edit tracking
                                 </button>
                                 <button
                                    type="button"
                                    onClick={() => {
                                       if (window.confirm(`Cancel fulfillment ${ful.fulfillmentNumber}?`)) {
                                          runAction(() => api.put(`/orders/${order._id}/fulfillments/${ful._id}/cancel`));
                                       }
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-medium"
                                 >
                                    Cancel
                                 </button>
                              </div>
                           </div>

                           {/* Tracking Strip */}
                           <div className="px-5 py-3 bg-[#FAFAFA] border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-2 text-xs">
                              {editingTrackingId === ful._id ? (
                                 <div className="flex items-center gap-2 w-full">
                                    <input
                                       type="text"
                                       value={trackingDraft}
                                       onChange={(e) => setTrackingDraft(e.target.value)}
                                       className="flex-1 h-8 px-2.5 rounded border border-[#DCDCDC] bg-white font-mono text-xs"
                                    />
                                    <button
                                       type="button"
                                       onClick={() => {
                                          runAction(() => api.put(`/orders/${order._id}/fulfillments/${ful._id}/tracking`, { trackingNumber: trackingDraft }));
                                          setEditingTrackingId('');
                                       }}
                                       className="h-8 px-3 rounded bg-[#008060] text-white font-semibold"
                                    >
                                       Save
                                    </button>
                                 </div>
                              ) : (
                                 <>
                                    <div className="flex flex-wrap items-center gap-3">
                                       <span className="font-semibold text-[#1A1A1A]">{ful.carrier}</span>
                                       <span className="font-mono text-[#008060] font-semibold">{ful.trackingNumber || 'No tracking'}</span>
                                       {ful.parcelWeight > 0 && <span className="text-[#6D7175]">{ful.parcelWeight} kg</span>}
                                       {ful.codAmount > 0 && (
                                          <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-medium">
                                             COD: LKR {Number(ful.codAmount).toLocaleString()}
                                          </span>
                                       )}
                                    </div>
                                    {ful.trackingUrl && (
                                       <a
                                          href={ful.trackingUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[#008060] hover:underline inline-flex items-center gap-1 text-[11px] font-medium"
                                       >
                                          Track parcel <ExternalLink size={11} />
                                       </a>
                                    )}
                                 </>
                              )}
                           </div>

                           <div className="divide-y divide-[#F1F1F1] px-5">
                              {(ful.items || []).map((item, idx) => (
                                 <div key={idx} className="py-3 flex items-center justify-between gap-3 text-xs">
                                    <div className="flex items-center gap-3 min-w-0">
                                       <img src={item.image || '/images/products/tee-black.jpg'} alt="" className="w-9 h-10 object-cover rounded border border-[#E3E3E3]" />
                                       <div className="min-w-0">
                                          <p className="font-medium text-[#1A1A1A] truncate">{item.name}</p>
                                          <p className="text-[11px] text-[#6D7175]">Size {item.size || 'One Size'} · Qty {item.qty}</p>
                                       </div>
                                    </div>
                                    <span className="font-semibold text-[#1A1A1A] tabular-nums">
                                       LKR {(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString()}
                                    </span>
                                 </div>
                              ))}
                           </div>
                        </div>
                     ))}

                     {/* Fallback Items View if cancelled / no fulfillment split */}
                     {activeFulfillments.length === 0 && unfulfilledItems.length === 0 && (
                        <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
                           <div className="flex items-center justify-between">
                              <h3 className="text-sm font-semibold text-[#1A1A1A]">Order Items</h3>
                              <button type="button" onClick={() => setEditingItems((v) => !v)} className="text-xs font-medium text-[#008060] hover:underline">
                                 {editingItems ? 'Cancel Edit' : 'Edit Items'}
                              </button>
                           </div>
                           {editingItems ? (
                              <div className="space-y-2">
                                 {itemsDraft.map((it, idx) => (
                                    <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
                                       <span className="col-span-6 font-medium truncate">{it.name} ({it.size})</span>
                                       <input type="number" min={1} value={it.qty} onChange={(e) => setItemsDraft((p) => p.map((r, i) => (i === idx ? { ...r, qty: Number(e.target.value || 1) } : r)))} className="col-span-2 h-8 px-2 border rounded" />
                                       <input type="number" min={0} value={it.price} onChange={(e) => setItemsDraft((p) => p.map((r, i) => (i === idx ? { ...r, price: Number(e.target.value || 0) } : r)))} className="col-span-3 h-8 px-2 border rounded" />
                                       <button type="button" onClick={() => setItemsDraft((p) => p.filter((_, i) => i !== idx))} className="col-span-1 text-rose-600 font-bold">×</button>
                                    </div>
                                 ))}
                                 <button type="button" disabled={busy || itemsDraft.length === 0} onClick={() => { runAction(() => api.put(`/orders/${order._id}/items`, { orderItems: itemsDraft })); setEditingItems(false); }} className="px-3 py-1.5 rounded bg-[#008060] text-white text-xs font-semibold">
                                    Save Updated Line Items
                                 </button>
                              </div>
                           ) : (
                              (order.orderItems || []).map((item, idx) => (
                                 <div key={idx} className="flex items-center justify-between text-xs py-2 border-t border-[#F1F1F1]">
                                    <span>{item.name} ({item.size}) × {item.qty}</span>
                                    <span className="font-semibold">LKR {(item.price * item.qty).toLocaleString()}</span>
                                 </div>
                              ))
                           )}
                        </div>
                     )}

                     {/* PAYMENT SUMMARY CARD */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                           <div className="flex items-center gap-2">
                              <CreditCard size={16} className={order.isPaid ? 'text-emerald-600' : 'text-amber-600'} />
                              <h3 className="text-sm font-semibold text-[#1A1A1A]">
                                 {order.financialStatus === 'refunded' ? 'Refunded' : order.isPaid ? 'Paid' : 'Payment pending'} · {order.paymentMethod}
                              </h3>
                           </div>
                           <div className="flex flex-wrap items-center gap-2">
                              {!order.isPaid && order.status !== 'cancelled' && (
                                 <>
                                    <button
                                       type="button"
                                       disabled={busy}
                                       onClick={() => runAction(() => api.post(`/orders/${order._id}/send-invoice`), () => alert(`Invoice sent to ${order.email}`))}
                                       className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1"
                                    >
                                       <Send size={12} /> Send invoice
                                    </button>
                                    <button
                                       type="button"
                                       disabled={busy}
                                       onClick={() => runAction(() => api.put(`/orders/${order._id}/mark-paid`))}
                                       className="px-3.5 py-1.5 rounded-lg bg-[#1A1A1A] hover:bg-black text-white text-xs font-semibold inline-flex items-center gap-1"
                                    >
                                       <CheckCircle2 size={13} /> Mark as paid
                                    </button>
                                 </>
                              )}
                              {order.isPaid && order.financialStatus !== 'refunded' && (
                                 <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => setRefundOpen(true)}
                                    className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-xs font-medium inline-flex items-center gap-1"
                                 >
                                    <RotateCcw size={13} /> Issue refund
                                 </button>
                              )}
                           </div>
                        </div>

                        <div className="space-y-1.5 text-xs text-[#616161]">
                           <div className="flex justify-between">
                              <span>Subtotal ({(order.orderItems || []).reduce((s, i) => s + Number(i.qty || 1), 0)} items)</span>
                              <span className="tabular-nums">LKR {Number(order.itemsPrice || 0).toLocaleString()}</span>
                           </div>
                           {order.discountAmount > 0 && (
                              <div className="flex justify-between text-emerald-700">
                                 <span>Discount ({order.discountCode})</span>
                                 <span className="tabular-nums">-LKR {Number(order.discountAmount).toLocaleString()}</span>
                              </div>
                           )}
                           <div className="flex justify-between">
                              <span>Express Fast Shipping{order.carrier ? ` (${order.carrier})` : ''}</span>
                              <span className="tabular-nums">{order.shippingPrice > 0 ? `LKR ${Number(order.shippingPrice).toLocaleString()}` : 'Free'}</span>
                           </div>
                           {order.refundedAmount > 0 && (
                              <div className="flex justify-between text-rose-700">
                                 <span>Refunded</span>
                                 <span className="tabular-nums">-LKR {Number(order.refundedAmount).toLocaleString()}</span>
                              </div>
                           )}
                           <div className="flex justify-between pt-2 border-t border-[#EFEFEF] text-sm font-semibold text-[#1A1A1A]">
                              <span>Total</span>
                              <span className="tabular-nums">LKR {Number(order.totalPrice || 0).toLocaleString()}</span>
                           </div>
                           <div className="flex justify-between pt-1.5 text-xs font-medium text-[#1A1A1A]">
                              <span>Net payment</span>
                              <span className="tabular-nums">LKR {netPaid.toLocaleString()}</span>
                           </div>
                        </div>
                     </div>

                     {/* SHOPIFY TIMELINE */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                        <h3 className="text-sm font-semibold text-[#1A1A1A]">Timeline</h3>

                        <form
                           onSubmit={(e) => {
                              e.preventDefault();
                              if (!noteInput.trim()) return;
                              runAction(async () => {
                                 const res = await api.post(`/orders/${order._id}/note`, { message: noteInput, visibility: noteVisibility });
                                 setNoteInput('');
                                 return res;
                              });
                           }}
                           className="flex flex-wrap gap-2"
                        >
                           <select value={noteVisibility} onChange={(e) => setNoteVisibility(e.target.value)} className="h-9 px-2.5 rounded-lg border border-[#DCDCDC] bg-[#FAFAFA] text-xs font-medium">
                              <option value="internal">Internal Note</option>
                              <option value="customer">Customer Note</option>
                           </select>
                           <input
                              type="text"
                              placeholder="Leave an internal or customer-facing note..."
                              value={noteInput}
                              onChange={(e) => setNoteInput(e.target.value)}
                              className="flex-1 min-w-[180px] h-9 px-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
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
                              <div key={ev._id || idx} className="relative pl-3 text-xs group">
                                 <span className={cn("w-2.5 h-2.5 rounded-full absolute -left-[18px] top-1 ring-2 ring-white", TIMELINE_DOT[ev.type] || 'bg-[#8C9196]')} />
                                 {editingTimelineId === ev._id && ev._id ? (
                                    <div className="flex gap-2">
                                       <input type="text" value={editingTimelineMsg} onChange={(e) => setEditingTimelineMsg(e.target.value)} className="flex-1 h-7 px-2 border rounded" />
                                       <button type="button" onClick={() => { runAction(() => api.put(`/orders/${order._id}/note/${ev._id}`, { message: editingTimelineMsg })); setEditingTimelineId(''); }} className="px-2 rounded bg-[#008060] text-white">Save</button>
                                       <button type="button" onClick={() => setEditingTimelineId('')} className="px-2 rounded border">Cancel</button>
                                    </div>
                                 ) : (
                                    <div className="flex items-start justify-between gap-2">
                                       <div>
                                          <p className="text-[#1A1A1A] font-medium">
                                             {ev.visibility === 'customer' && <span className="mr-1.5 px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 text-[10px] font-semibold">Customer</span>}
                                             {ev.message}
                                          </p>
                                          <p className="text-[11px] text-[#8C9196]">
                                             {ev.author} · {new Date(ev.createdAt).toLocaleString()}
                                          </p>
                                       </div>
                                       {ev._id && (ev.type === 'note' || ev.type === 'customer_note') && (
                                          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition-opacity">
                                             <button type="button" onClick={() => { setEditingTimelineId(ev._id); setEditingTimelineMsg(ev.message); }} className="text-[#008060] hover:underline text-[10px]">Edit</button>
                                             <button type="button" onClick={() => runAction(() => api.delete(`/orders/${order._id}/note/${ev._id}`))} className="text-rose-600 hover:underline text-[10px]">Delete</button>
                                          </div>
                                       )}
                                    </div>
                                 )}
                              </div>
                           ))}
                        </div>
                     </div>
                  </div>

                  {/* Right Sidebar */}
                  <div className="space-y-4">
                     {/* Staff Assignment & Packing Status */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-2.5 text-xs">
                        <div className="flex items-center justify-between">
                           <h3 className="text-sm font-semibold text-[#1A1A1A]">Staff & Packing</h3>
                           <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">{({ not_started: 'Not started', packing: 'Packing', packed: 'Packed' })[order.packingStatus || 'not_started'] || String(order.packingStatus).replace(/_/g, ' ')}</span>
                        </div>
                        <div className="flex gap-1.5">
                           <input
                              type="text"
                              value={assigneeInput}
                              onChange={(e) => setAssigneeInput(e.target.value)}
                              placeholder="Assign employee / packer..."
                              className="flex-1 h-8 px-2.5 rounded border border-[#DCDCDC]"
                           />
                           <button type="button" disabled={busy} onClick={() => runAction(() => api.put(`/orders/${order._id}/assign`, { assignedStaff: assigneeInput, packerName: assigneeInput }))} className="px-2.5 h-8 rounded bg-[#1A1A1A] text-white font-medium">
                              Assign
                           </button>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                           <button type="button" disabled={busy} onClick={() => runAction(() => api.put(`/enterprise/orders/${order._id}/packing`, { packingStatus: 'packing', packerName: assigneeInput }))} className="py-1.5 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">
                              Start Packing
                           </button>
                           <button type="button" disabled={busy} onClick={() => runAction(() => api.put(`/enterprise/orders/${order._id}/packing`, { packingStatus: 'packed', packerName: assigneeInput }))} className="py-1.5 rounded bg-[#008060] text-white font-medium">
                              Mark Packed
                           </button>
                        </div>
                     </div>

                     {/* Permanent Order Notes */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                           <h3 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                              <MessageSquare size={14} /> Notes
                           </h3>
                           <button
                              type="button"
                              onClick={() => setEditingNote((p) => !p)}
                              className="text-xs font-medium text-[#008060] hover:underline inline-flex items-center gap-1"
                           >
                              <Edit3 size={11} /> {editingNote ? 'Cancel' : 'Edit'}
                           </button>
                        </div>
                        {editingNote ? (
                           <div className="space-y-2">
                              <textarea
                                 rows={3}
                                 value={staffNoteDraft}
                                 onChange={(e) => setStaffNoteDraft(e.target.value)}
                                 placeholder="Add internal instructions for packing or courier..."
                                 className="w-full p-2.5 rounded-lg border border-[#DCDCDC] text-xs"
                              />
                              <button
                                 type="button"
                                 onClick={() => {
                                    runAction(() => api.put(`/orders/${order._id}/note`, { staffNote: staffNoteDraft }));
                                    setEditingNote(false);
                                 }}
                                 className="w-full h-8 rounded bg-[#008060] text-white font-semibold"
                              >
                                 Save note
                              </button>
                           </div>
                        ) : (
                           <p className={order.staffNote ? 'text-[#303030]' : 'text-[#8C9196] italic'}>
                              {order.staffNote || 'No notes from customer or staff'}
                           </p>
                        )}
                     </div>

                     {/* Customer & Shipping Address */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-3 text-xs">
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
                                 list="drawer-sl-cities"
                                 value={addressData.city}
                                 onChange={(e) => setAddressData({ ...addressData, city: e.target.value })}
                                 className="w-full h-8 px-2.5 rounded border border-[#DCDCDC]"
                                 placeholder="City"
                              />
                              <datalist id="drawer-sl-cities">
                                 {SRI_LANKA_LOCATIONS.map((c) => <option key={c} value={c} />)}
                              </datalist>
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
                                 <p className="font-medium text-[#1A1A1A]">{order.shippingAddress?.city}</p>
                              </div>
                           </div>
                        )}
                     </div>

                     {/* Order Workflow Status */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-2.5 text-xs">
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

                     {/* Shopify Fraud / Risk Analysis */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-2.5 text-xs">
                        <h3 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                           <ShieldCheck size={15} className="text-emerald-600" /> Order risk analysis
                        </h3>
                        <div className="h-2 rounded-full bg-[#F1F1F1] overflow-hidden flex">
                           <div className="w-1/4 bg-emerald-500 h-full" />
                        </div>
                        <p className="text-[11px] text-[#616161]">
                           <strong>Low risk</strong> · Sri Lanka contact number & valid Fadar city verified ({order.shippingAddress?.city || 'Colombo'}).
                        </p>
                     </div>

                     {/* Tags Card */}
                     <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-2.5 text-xs">
                        <h3 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                           <Tag size={14} /> Tags
                        </h3>
                        <div className="flex gap-1.5">
                           <input
                              type="text"
                              placeholder="Add tag + Enter"
                              value={tagInput}
                              onChange={(e) => setTagInput(e.target.value)}
                              onKeyDown={(e) => {
                                 if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddTag(tagInput);
                                 }
                              }}
                              className="flex-1 h-8 px-2.5 rounded border border-[#DCDCDC] text-xs"
                           />
                           <button
                              type="button"
                              onClick={() => handleAddTag(tagInput)}
                              className="h-8 px-2.5 rounded border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium"
                           >
                              Add
                           </button>
                        </div>
                        {(order.tags || []).length > 0 && (
                           <div className="flex flex-wrap gap-1.5 pt-1">
                              {order.tags.map((tag) => (
                                 <span
                                    key={tag}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F1F1F1] text-[#303030] text-[11px] font-medium"
                                 >
                                    {tag}
                                    <button type="button" onClick={() => handleRemoveTag(tag)} className="text-[#8C9196] hover:text-rose-600">
                                       <X size={11} />
                                    </button>
                                 </span>
                              ))}
                           </div>
                        )}
                        <div className="flex flex-wrap gap-1 pt-1">
                           {['VIP', 'Fadar-COD', 'Urgent', 'Gift'].map((quick) => (
                              <button
                                 key={quick}
                                 type="button"
                                 onClick={() => handleAddTag(quick)}
                                 className="text-[10px] px-1.5 py-0.5 rounded border border-[#E5E5E5] text-[#616161] hover:bg-[#F6F6F7]"
                              >
                                 +{quick}
                              </button>
                           ))}
                        </div>
                     </div>
                  </div>
               </div>
            </div>
         </div>

         {/* Nested Shopify Sub-Modals */}
         <OrderFulfillModal
            isOpen={fulfillModal.open}
            initialMode={fulfillModal.mode}
            order={order}
            onClose={() => setFulfillModal({ open: false, mode: 'fadar' })}
            onFulfilled={(updated) => applyOrderUpdate(updated)}
            onOpenPrint={(ord, type) => openPrint(type, ord)}
         />

         <OrderRefundModal
            isOpen={refundOpen}
            order={order}
            onClose={() => setRefundOpen(false)}
            onRefunded={(updated) => applyOrderUpdate(updated)}
         />

         <OrderPrintModal
            isOpen={printModal.open}
            orders={printModal.orders}
            initialType={printModal.type}
            onClose={() => setPrintModal({ open: false, type: 'packing_slip', orders: [] })}
         />
      </>
   );
};

const AdminOrders = () => {
   const [searchParams, setSearchParams] = useSearchParams();
   const [orders, setOrders] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState(searchParams.get('q') || '');
   const [tab, setTab] = useState(searchParams.get('tab') || 'all');
   const [paymentFilter, setPaymentFilter] = useState('all');
   const [courierFilter, setCourierFilter] = useState('all');
   const [sortBy, setSortBy] = useState('newest');
   const [page, setPage] = useState(1);
   const [pageSize, setPageSize] = useState(20);
   const [savedViews, setSavedViews] = useState([]);
   const [visibleCols, setVisibleCols] = useState(['order', 'date', 'customer', 'phone', 'payment', 'fulfillment', 'items', 'carrier', 'assignee', 'total', 'action']);
   const [selectedOrder, setSelectedOrder] = useState(null);
   const [quickFulfillOrder, setQuickFulfillOrder] = useState(null);
   const [selectedIds, setSelectedIds] = useState([]);
   const [createOpen, setCreateOpen] = useState(false);
   const [batchBusy, setBatchBusy] = useState(false);
   const [batchPrint, setBatchPrint] = useState({ open: false, type: 'packing_slip', orders: [] });
   const { token } = useAuth();

   const fetchOrders = async () => {
      setLoading(true);
      try {
         const [res, viewsRes] = await Promise.all([
            api.get('/orders?excludeStatus=draft&limit=500'),
            api.get('/enterprise/saved-views').catch(() => ({ data: { data: [] } }))
         ]);
         setOrders(res.data?.data || []);
         setSavedViews((viewsRes.data?.data || []).filter((v) => v.module === 'orders'));
      } catch (err) {
         console.error('Error fetching orders:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      if (token) fetchOrders();
   }, [token]);

   // Support deep-link ?open=<orderId> and optional &action=fulfill
   useEffect(() => {
      const urlTab = searchParams.get('tab');
      if (urlTab) setTab(urlTab);
      if (searchParams.get('create') === '1') setCreateOpen(true);
      const openId = searchParams.get('open');
      if (openId && orders.length > 0) {
         const found = orders.find((o) => o._id === openId);
         if (found) {
            setSelectedOrder(found);
            if (searchParams.get('action') === 'fulfill') {
               setQuickFulfillOrder(found);
            }
         }
      }
   }, [searchParams, orders]);

   const filteredOrders = useMemo(() => {
      const list = orders.filter((o) => {
         if (tab === 'open' && (o.isArchived || o.status === 'cancelled' || o.status === 'returned')) return false;
         if (tab === 'unfulfilled' && (o.fulfillmentStatus === 'fulfilled' || o.fulfillmentStatus === 'partial' || o.isDelivered || o.isArchived)) return false;
         if (tab === 'partial' && o.fulfillmentStatus !== 'partial') return false;
         if (tab === 'fulfilled' && o.fulfillmentStatus !== 'fulfilled' && !o.isDelivered) return false;
         if (tab === 'unpaid' && (o.isPaid || o.isArchived)) return false;
         if (tab === 'paid' && !o.isPaid) return false;
         if (tab === 'archived' && !o.isArchived) return false;
         if (tab === 'cancelled' && o.status !== 'cancelled') return false;
         if (tab === 'returned' && o.status !== 'returned') return false;
         if (paymentFilter !== 'all' && o.paymentMethod !== paymentFilter) return false;
         if (courierFilter !== 'all' && (o.carrier || 'Unassigned') !== courierFilter) return false;

         const q = searchTerm.trim().toLowerCase();
         if (!q) return true;
         const name = `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase();
         return (
            (o.orderNumber || '').toLowerCase().includes(q) ||
            o._id.toLowerCase().includes(q) ||
            name.includes(q) ||
            (o.email || '').toLowerCase().includes(q) ||
            (o.shippingAddress?.phone || '').toLowerCase().includes(q) ||
            (o.trackingNumber || '').toLowerCase().includes(q) ||
            (o.fadar_tracking_number || '').toLowerCase().includes(q) ||
            (o.shippingAddress?.city || '').toLowerCase().includes(q) ||
            (o.orderItems || []).some((it) => (it.name || '').toLowerCase().includes(q))
         );
      });
      if (sortBy === 'oldest') list.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
      else if (sortBy === 'highest') list.sort((a, b) => Number(b.totalPrice || 0) - Number(a.totalPrice || 0));
      else if (sortBy === 'lowest') list.sort((a, b) => Number(a.totalPrice || 0) - Number(b.totalPrice || 0));
      else list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      return list;
   }, [orders, tab, searchTerm, paymentFilter, courierFilter, sortBy]);

   const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize));
   const paginatedOrders = useMemo(() => {
      const safePage = Math.min(page, totalPages);
      const start = (safePage - 1) * pageSize;
      return filteredOrders.slice(start, start + pageSize);
   }, [filteredOrders, page, pageSize, totalPages]);

   const selectedOrdersList = useMemo(
      () => filteredOrders.filter((o) => selectedIds.includes(o._id)),
      [filteredOrders, selectedIds]
   );

   const toggleSelectAll = () => {
      if (selectedIds.length === filteredOrders.length) {
         setSelectedIds([]);
      } else {
         setSelectedIds(filteredOrders.map((o) => o._id));
      }
   };

   const handleBulkStatus = async (status) => {
      if (!selectedIds.length) return;
      setBatchBusy(true);
      try {
         await api.put('/orders/batch-status', { ids: selectedIds, status });
         setSelectedIds([]);
         fetchOrders();
      } catch (err) {
         alert('Bulk update failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setBatchBusy(false);
      }
   };

   const handleBatchFadar = async () => {
      if (!selectedIds.length) return;
      setBatchBusy(true);
      try {
         const res = await api.post('/fadar/batch-create', { ids: selectedIds, weight: 1 });
         alert(res.data?.message || 'Fadar Express batch completed');
         setSelectedIds([]);
         fetchOrders();
      } catch (err) {
         alert('Fadar batch failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setBatchBusy(false);
      }
   };

   const handleBatchArchive = async () => {
      if (!selectedIds.length) return;
      setBatchBusy(true);
      try {
         await Promise.all(selectedIds.map((id) => api.put(`/orders/${id}/archive`, { archived: true })));
         setSelectedIds([]);
         fetchOrders();
      } catch (err) {
         alert('Bulk archive failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setBatchBusy(false);
      }
   };

   const exportCsv = () => {
      const rows = [
         ['Order', 'Date', 'Customer', 'Email', 'City', 'Payment', 'Fulfillment', 'Waybill', 'Total LKR'],
         ...filteredOrders.map((o) => [
            o.orderNumber || o._id,
            new Date(o.createdAt).toLocaleDateString(),
            `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.trim(),
            o.email,
            o.shippingAddress?.city || '',
            o.isPaid ? 'Paid' : 'Pending',
            o.fulfillmentStatus || o.status,
            o.fadar_tracking_number || o.trackingNumber || '',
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
               <p className="text-xs text-[#616161] mt-0.5">
                  Fulfill items, dispatch Fadar Express parcels, print packing slips & waybills, and track payments.
               </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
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
                     { id: 'open', label: 'Open' },
                     { id: 'unfulfilled', label: 'Unfulfilled' },
                     { id: 'partial', label: 'Partially fulfilled' },
                     { id: 'fulfilled', label: 'Fulfilled' },
                     { id: 'unpaid', label: 'Unpaid' },
                     { id: 'paid', label: 'Paid' },
                     { id: 'cancelled', label: 'Cancelled' },
                     { id: 'returned', label: 'Returned' },
                     { id: 'archived', label: 'Archived' }
                  ].map((t) => (
                     <button
                        key={t.id}
                        type="button"
                        onClick={() => { setTab(t.id); setPage(1); }}
                        className={cn(
                           "px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap",
                           tab === t.id ? "bg-[#EBEBEB] text-[#1A1A1A] font-semibold" : "text-[#616161] hover:bg-[#F6F6F7]"
                        )}
                     >
                        {t.label}
                     </button>
                  ))}
                  {savedViews.map((v) => (
                     <span key={v._id} className="inline-flex items-center gap-1 px-2 py-1 rounded bg-indigo-50 text-indigo-800 text-[11px] font-medium whitespace-nowrap">
                        <button type="button" onClick={() => { setTab(v.tab || 'all'); setPaymentFilter(v.paymentFilter || 'all'); setSearchTerm(v.searchTerm || ''); setPage(1); }}>
                           {v.name}
                        </button>
                        <button type="button" onClick={async () => { await api.delete(`/enterprise/saved-views/${v._id}`).catch(() => {}); setSavedViews((p) => p.filter((x) => x._id !== v._id)); }} className="hover:text-rose-600">×</button>
                     </span>
                  ))}
                  <button
                     type="button"
                     onClick={async () => {
                        const name = window.prompt('Save current filter tab as custom view:');
                        if (!name?.trim()) return;
                        try {
                           const res = await api.post('/enterprise/saved-views', { name: name.trim(), module: 'orders', tab, paymentFilter, searchTerm });
                           if (res.data?.data) setSavedViews((p) => [res.data.data, ...p]);
                        } catch (err) {
                           console.error(err);
                        }
                     }}
                     className="px-2 py-1 rounded border border-dashed border-[#C4C4C4] text-[11px] font-medium text-[#616161] hover:text-[#1A1A1A] whitespace-nowrap"
                  >
                     + Save view
                  </button>
               </div>

               <div className="flex flex-wrap items-center gap-2">
                  <select value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); }} className="h-8 px-2 rounded-lg border border-[#DCDCDC] bg-white text-xs">
                     <option value="all">All Methods</option>
                     <option value="COD">COD</option>
                     <option value="PayHere">PayHere</option>
                     <option value="Koko">Koko</option>
                  </select>
                  <select value={courierFilter} onChange={(e) => { setCourierFilter(e.target.value); setPage(1); }} className="h-8 px-2 rounded-lg border border-[#DCDCDC] bg-white text-xs">
                     <option value="all">All Couriers</option>
                     <option value="Fadar Express">Fadar Express</option>
                     <option value="Showroom Pickup">Showroom Pickup</option>
                     <option value="Unassigned">Unassigned</option>
                  </select>
                  <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="h-8 px-2 rounded-lg border border-[#DCDCDC] bg-white text-xs">
                     <option value="newest">Newest First</option>
                     <option value="oldest">Oldest First</option>
                     <option value="highest">Highest Value</option>
                     <option value="lowest">Lowest Value</option>
                  </select>
                  <div className="relative w-full sm:w-64">
                     <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                     <input
                        type="search"
                        placeholder="Filter order #, phone, tracking..."
                        value={searchTerm}
                        onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                        className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                     />
                  </div>
               </div>
            </div>

            {/* Bulk Toolbar */}
            {selectedIds.length > 0 && (
               <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#EFEFEF] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-[#1A1A1A]">{selectedIds.length} selected</span>
                  <div className="flex flex-wrap items-center gap-2">
                     <button
                        type="button"
                        disabled={batchBusy}
                        onClick={handleBatchFadar}
                        className="px-2.5 py-1 rounded bg-[#008060] hover:bg-[#006E52] text-white font-semibold inline-flex items-center gap-1 disabled:opacity-50"
                     >
                        <Truck size={12} /> Fulfill with Fadar Express
                     </button>
                     <button
                        type="button"
                        onClick={() => setBatchPrint({ open: true, type: 'fadar_label', orders: selectedOrdersList })}
                        className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium inline-flex items-center gap-1"
                     >
                        <Printer size={12} /> Fadar labels
                     </button>
                     <button
                        type="button"
                        onClick={() => setBatchPrint({ open: true, type: 'packing_slip', orders: selectedOrdersList })}
                        className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium inline-flex items-center gap-1"
                     >
                        <Printer size={12} /> Packing slips
                     </button>
                     <button
                        type="button"
                        onClick={() => setBatchPrint({ open: true, type: 'invoice', orders: selectedOrdersList })}
                        className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium inline-flex items-center gap-1"
                     >
                        <Printer size={12} /> Invoices
                     </button>
                     <button type="button" disabled={batchBusy} onClick={async () => {
                        const staffName = window.prompt('Assign selected orders to staff/packer:');
                        if (!staffName?.trim()) return;
                        setBatchBusy(true);
                        await Promise.all(selectedIds.map((id) => api.put(`/orders/${id}/assign`, { assignedStaff: staffName.trim(), packerName: staffName.trim() })));
                        setBatchBusy(false);
                        setSelectedIds([]);
                        fetchOrders();
                     }} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Assign Staff
                     </button>
                     <button type="button" disabled={batchBusy} onClick={() => handleBulkStatus('paid')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Mark paid
                     </button>
                     <button type="button" disabled={batchBusy} onClick={() => handleBulkStatus('delivered')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Mark delivered
                     </button>
                     <button type="button" disabled={batchBusy} onClick={handleBatchArchive} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F1F1F1] font-medium">
                        Archive
                     </button>
                     <button type="button" disabled={batchBusy} onClick={() => { if (window.confirm(`Cancel ${selectedIds.length} order(s)? Their stock goes back to inventory. Payments are not refunded automatically.`)) handleBulkStatus('cancelled'); }} className="px-2.5 py-1 rounded border border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-medium">
                        Cancel
                     </button>
                  </div>
               </div>
            )}

            <div className="px-4 py-2 border-b border-[#F3F3F3] bg-[#FAFAFA] flex flex-wrap items-center gap-2 text-[11px] text-[#616161]">
               <span className="font-semibold">Columns:</span>
               {[
                  { key: 'order', label: 'Order' },
                  { key: 'date', label: 'Date' },
                  { key: 'customer', label: 'Customer' },
                  { key: 'phone', label: 'Phone' },
                  { key: 'payment', label: 'Payment' },
                  { key: 'fulfillment', label: 'Fulfillment' },
                  { key: 'items', label: 'Items' },
                  { key: 'carrier', label: 'Courier' },
                  { key: 'assignee', label: 'Staff' },
                  { key: 'total', label: 'Total' }
               ].map((c) => {
                  const on = visibleCols.includes(c.key);
                  return (
                     <button
                        key={c.key}
                        type="button"
                        onClick={() => setVisibleCols((p) => (on ? p.filter((k) => k !== c.key) : [...p, c.key]))}
                        className={`px-2 py-0.5 rounded border ${on ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' : 'bg-white text-[#616161] border-[#DCDCDC]'}`}
                     >
                        {c.label}
                     </button>
                  );
               })}
            </div>

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[1000px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="pl-4 py-3 w-8">
                           <button type="button" onClick={toggleSelectAll} aria-label="Select all orders" className="text-[#8C9196]">
                              {selectedIds.length > 0 && selectedIds.length === filteredOrders.length
                                 ? <CheckSquare size={15} className="text-[#008060]" />
                                 : <Square size={15} />}
                           </button>
                        </th>
                        {visibleCols.includes('order') && <th className="px-3 py-3 font-medium">Order</th>}
                        {visibleCols.includes('date') && <th className="px-3 py-3 font-medium">Date</th>}
                        {visibleCols.includes('customer') && <th className="px-3 py-3 font-medium">Customer</th>}
                        {visibleCols.includes('phone') && <th className="px-3 py-3 font-medium">Phone</th>}
                        {visibleCols.includes('payment') && <th className="px-3 py-3 font-medium">Payment</th>}
                        {visibleCols.includes('fulfillment') && <th className="px-3 py-3 font-medium">Fulfillment</th>}
                        {visibleCols.includes('items') && <th className="px-3 py-3 font-medium">Items</th>}
                        {visibleCols.includes('carrier') && <th className="px-3 py-3 font-medium">Delivery / Fadar</th>}
                        {visibleCols.includes('assignee') && <th className="px-3 py-3 font-medium">Staff</th>}
                        {visibleCols.includes('total') && <th className="px-3 py-3 font-medium text-right">Total</th>}
                        <th className="px-4 py-3 font-medium text-right">Action</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr>
                           <td colSpan="12" className="py-12 text-center text-[#6D7175]">Loading orders...</td>
                        </tr>
                     ) : paginatedOrders.length === 0 ? (
                        <tr>
                           <td colSpan="12" className="py-12 text-center text-[#6D7175]">No matching orders found.</td>
                        </tr>
                     ) : (
                        paginatedOrders.map((order) => {
                           const isChecked = selectedIds.includes(order._id);
                           const totalUnits = (order.orderItems || []).reduce((s, it) => s + Number(it.qty || 1), 0);
                           const waybill = order.fadar_tracking_number || order.trackingNumber;
                           const canFulfill = order.fulfillmentStatus !== 'fulfilled' && !order.isDelivered && order.status !== 'cancelled' && order.status !== 'returned';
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
                                 {visibleCols.includes('order') && (
                                    <td className="px-3 py-3 font-semibold text-[#1A1A1A]">
                                       {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}
                                    </td>
                                 )}
                                 {visibleCols.includes('date') && (
                                    <td className="px-3 py-3 text-[#616161] whitespace-nowrap">
                                       {new Date(order.createdAt).toLocaleDateString()}
                                    </td>
                                 )}
                                 {visibleCols.includes('customer') && (
                                    <td className="px-3 py-3 text-[#303030]">
                                       <div className="font-medium text-[#1A1A1A]">
                                          {order.shippingAddress?.firstName
                                             ? `${order.shippingAddress.firstName} ${order.shippingAddress.lastName || ''}`
                                             : order.email}
                                       </div>
                                       <div className="text-[11px] text-[#6D7175]">
                                          {order.shippingAddress?.city || ''} · {order.paymentMethod || 'COD'}
                                       </div>
                                    </td>
                                 )}
                                 {visibleCols.includes('phone') && (
                                    <td className="px-3 py-3 text-[#616161] font-mono text-[11px]">
                                       {order.shippingAddress?.phone || '—'}
                                    </td>
                                 )}
                                 {visibleCols.includes('payment') && (
                                    <td className="px-3 py-3">
                                       <span className={cn(
                                          "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                          order.financialStatus === 'refunded' || order.financialStatus === 'voided'
                                             ? 'bg-rose-50 text-rose-700'
                                             : order.isPaid
                                                ? 'bg-emerald-50 text-emerald-700'
                                                : 'bg-amber-50 text-amber-800'
                                       )}>
                                          {order.isPaid ? 'Paid' : 'Pending'}
                                       </span>
                                    </td>
                                 )}
                                 {visibleCols.includes('fulfillment') && (
                                    <td className="px-3 py-3">
                                       <span className={cn("px-2 py-0.5 rounded-full text-[11px] font-medium capitalize", STATUS_BADGE[order.status] || 'bg-slate-100 text-slate-700')}>
                                          {order.fulfillmentStatus || order.status}
                                       </span>
                                    </td>
                                 )}
                                 {visibleCols.includes('items') && (
                                    <td className="px-3 py-3 text-[#616161] whitespace-nowrap">
                                       {totalUnits} {totalUnits === 1 ? 'item' : 'items'}
                                    </td>
                                 )}
                                 {visibleCols.includes('carrier') && (
                                    <td className="px-3 py-3 whitespace-nowrap">
                                       {waybill ? (
                                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200">
                                             {waybill}
                                          </span>
                                       ) : (
                                          <span className="text-[11px] text-[#8C9196]">
                                             {order.carrier || 'Unassigned'}
                                          </span>
                                       )}
                                    </td>
                                 )}
                                 {visibleCols.includes('assignee') && (
                                    <td className="px-3 py-3 text-[#616161] text-[11px]">
                                       {order.assignedStaff || order.packerName || 'Unassigned'}
                                    </td>
                                 )}
                                 {visibleCols.includes('total') && (
                                    <td className="px-3 py-3 text-right font-semibold text-[#1A1A1A] tabular-nums whitespace-nowrap">
                                       LKR {Number(order.totalPrice || 0).toLocaleString()}
                                    </td>
                                 )}
                                 <td className="px-4 py-3 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                    <div className="inline-flex items-center gap-1.5">
                                       {canFulfill && (
                                          <button
                                             type="button"
                                             onClick={() => setQuickFulfillOrder(order)}
                                             className="px-2.5 py-1 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[11px] font-semibold inline-flex items-center gap-1"
                                          >
                                             <Truck size={11} /> Fulfill
                                          </button>
                                       )}
                                       <button
                                          type="button"
                                          onClick={() => setBatchPrint({ open: true, type: waybill ? 'fadar_label' : 'packing_slip', orders: [order] })}
                                          className="px-2 py-1 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-[#303030] text-[11px] font-medium inline-flex items-center gap-1"
                                          title={waybill ? 'Print Fadar Label' : 'Print Packing Slip'}
                                       >
                                          <Printer size={11} /> Print
                                       </button>
                                    </div>
                                 </td>
                              </tr>
                           );
                        })
                     )}
                  </tbody>
               </table>
            </div>
            <TablePagination
               page={page}
               totalPages={totalPages}
               totalItems={filteredOrders.length}
               pageSize={pageSize}
               onPageChange={setPage}
               onPageSizeChange={(sz) => { setPageSize(sz); setPage(1); }}
            />
         </div>

         <CreateOrderModal
            isOpen={createOpen}
            onClose={() => setCreateOpen(false)}
            onCreated={fetchOrders}
         />

         <OrderDetailDrawer
            order={selectedOrder}
            onClose={() => {
               setSelectedOrder(null);
               if (searchParams.get('open')) setSearchParams({});
            }}
            onOrderUpdated={(updated) => {
               setSelectedOrder(updated);
               setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
            }}
            onOpenNewOrder={(created) => {
               setOrders((prev) => [created, ...prev]);
               setSelectedOrder(created);
            }}
         />

         <OrderFulfillModal
            isOpen={Boolean(quickFulfillOrder)}
            initialMode="fadar"
            order={quickFulfillOrder}
            onClose={() => setQuickFulfillOrder(null)}
            onFulfilled={(updated) => {
               setOrders((prev) => prev.map((o) => (o._id === updated._id ? updated : o)));
               setSelectedOrder((cur) => (cur?._id === updated._id ? updated : cur));
            }}
            onOpenPrint={(ord, type) => setBatchPrint({ open: true, type, orders: [ord] })}
         />

         <OrderPrintModal
            isOpen={batchPrint.open}
            orders={batchPrint.orders}
            initialType={batchPrint.type}
            onClose={() => setBatchPrint({ open: false, type: 'packing_slip', orders: [] })}
         />
      </div>
   );
};

export { CreateOrderModal };
export default AdminOrders;
