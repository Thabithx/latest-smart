import React, { useEffect, useMemo, useState } from 'react';
import { Truck, X, MapPin, PackageCheck, CheckCircle2, AlertCircle, Printer } from 'lucide-react';
import api from '../../services/api';
import { SRI_LANKA_LOCATIONS } from '../../constants/sl-locations';
import { cn } from '../../utils/cn';

function buildLineKey(item) {
   return `${item.product || item.name || ''}::${item.size || ''}::${item.color || ''}`;
}

/**
 * Shopify-accurate Fulfill Items workspace supporting partial item quantities,
 * direct Fadar Express automated parcel booking, and manual carrier tracking.
 */
export const OrderFulfillModal = ({ isOpen, onClose, order, initialMode = 'fadar', onFulfilled, onOpenPrint }) => {
   const [mode, setMode] = useState(initialMode); // 'fadar' | 'manual'
   const [fadarConfig, setFadarConfig] = useState({ liveConfigured: false, isDevStore: true, defaultWeight: 1 });
   const [lineQtyMap, setLineQtyMap] = useState({});
   const [weight, setWeight] = useState('1');
   const [codAmount, setCodAmount] = useState('0');
   const [exchange, setExchange] = useState(false);
   const [recipientCity, setRecipientCity] = useState('');
   const [recipientPhone, setRecipientPhone] = useState('');
   const [recipientPhone2, setRecipientPhone2] = useState('');
   const [recipientAddress, setRecipientAddress] = useState('');
   const [carrier, setCarrier] = useState('PromptX');
   const [trackingNumber, setTrackingNumber] = useState('');
   const [trackingUrl, setTrackingUrl] = useState('');
   const [notifyCustomer, setNotifyCustomer] = useState(true);
   const [submitting, setSubmitting] = useState(false);
   const [bookedResult, setBookedResult] = useState(null);

   const remainingItems = useMemo(() => {
      if (!order) return [];
      const alreadyFulfilled = {};
      for (const f of order.fulfillments || []) {
         if (f.status === 'cancelled') continue;
         for (const l of f.items || []) {
            const k = buildLineKey(l);
            alreadyFulfilled[k] = (alreadyFulfilled[k] || 0) + Number(l.qty || 0);
         }
      }
      return (order.orderItems || []).map((item, idx) => {
         const k = buildLineKey(item);
         const fulfilled = alreadyFulfilled[k] || 0;
         const remaining = Math.max(0, Number(item.qty || 1) - fulfilled);
         return { ...item, _lineKey: `${k}::${idx}`, remaining, totalQty: Number(item.qty || 1) };
      });
   }, [order]);

   // Reset the form only when the modal opens (or switches to another order), not every time the
   // parent hands us a refreshed copy of the same order, which would wipe the "booked" screen.
   const orderId = order?._id;
   useEffect(() => {
      if (!isOpen || !order) return;
      setBookedResult(null);
      setMode(initialMode);
      const qtyInit = {};
      remainingItems.forEach((it) => {
         qtyInit[it._lineKey] = it.remaining;
      });
      setLineQtyMap(qtyInit);
      setWeight(String(order.parcelWeight || 1));
      const isCod = (order.paymentMethod === 'COD' || order.paymentMethod === 'Cash on Delivery') && !order.isPaid;
      setCodAmount(isCod ? String(order.totalPrice || 0) : '0');
      setExchange(Boolean(order.fadarExchange));
      setRecipientCity(order.shippingAddress?.city || '');
      setRecipientPhone(order.shippingAddress?.phone || '');
      setRecipientPhone2(order.shippingAddress?.phone2 || '');
      setRecipientAddress(order.shippingAddress?.address || '');
      setTrackingNumber('');
      setTrackingUrl('');

      api.get('/fadar/config')
         .then((res) => {
            if (res.data?.data) setFadarConfig(res.data.data);
         })
         .catch(() => {});
      // eslint-disable-next-line react-hooks/exhaustive-deps
   }, [isOpen, orderId, initialMode]);

   if (!isOpen || !order) return null;

   const selectedLines = remainingItems
      .map((it) => ({ ...it, fulfillQty: Number(lineQtyMap[it._lineKey] || 0) }))
      .filter((it) => it.fulfillQty > 0);

   const totalToFulfill = selectedLines.reduce((s, l) => s + l.fulfillQty, 0);

   const handleSubmit = async (e) => {
      e.preventDefault();
      if (totalToFulfill <= 0) {
         alert('Select at least 1 item quantity to fulfill.');
         return;
      }

      const itemsPayload = selectedLines.map((l) => ({
         name: l.name,
         qty: l.fulfillQty,
         size: l.size,
         color: l.color,
         image: l.image,
         price: l.price,
         product: l.product || ''
      }));

      if (submitting) return;
      setSubmitting(true);
      try {
         let res;
         if (mode === 'fadar') {
            res = await api.post('/fadar/create-parcel', {
               orderId: order._id,
               weight: Number(weight || 1),
               codAmount: Number(codAmount || 0),
               exchange,
               recipientCity,
               recipientPhone,
               recipientPhone2,
               recipientAddress,
               items: itemsPayload,
               notifyCustomer
            });
            setBookedResult({
               order: res.data?.data,
               waybill: res.data?.waybill,
               fadarMode: res.data?.fadarMode
            });
            if (res.data?.data && onFulfilled) onFulfilled(res.data.data);
         } else {
            res = await api.put(`/orders/${order._id}/fulfill`, {
               carrier,
               trackingNumber,
               trackingUrl,
               parcelWeight: Number(weight || 1),
               items: itemsPayload,
               notifyCustomer
            });
            if (res.data?.data && onFulfilled) onFulfilled(res.data.data);
            onClose();
         }
      } catch (err) {
         alert(err.response?.data?.message || err.message || 'Fulfillment failed');
      } finally {
         setSubmitting(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
         <div
            className="bg-[#F1F1F1] w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-xl border border-[#DCDCDC] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
         >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-[#DCDCDC] px-6 py-4 flex items-center justify-between">
               <div>
                  <h2 className="text-base font-semibold text-[#1A1A1A] flex items-center gap-2">
                     <PackageCheck size={17} className="text-[#008060]" />
                     <span>Fulfill items · {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}</span>
                  </h2>
                  <p className="text-[11px] text-[#616161] mt-0.5 flex items-center gap-1">
                     <MapPin size={11} /> Origin: {fadarConfig.pickupName || 'Anuradhapura Flagship Showroom'}
                  </p>
               </div>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            {bookedResult ? (
               <div className="p-8 bg-white m-5 rounded-xl border border-[#E3E3E3] text-center space-y-4">
                  <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center mx-auto">
                     <CheckCircle2 size={24} />
                  </div>
                  <div>
                     <h3 className="text-base font-semibold text-[#1A1A1A]">
                        Fadar Express Parcel Booked
                     </h3>
                     <p className="text-xs text-[#616161] mt-1">
                        Waybill <strong className="font-mono text-[#1A1A1A]">{bookedResult.waybill}</strong> generated
                        {bookedResult.fadarMode === 'sandbox' ? ' (Dev Sandbox Mode)' : ' via Fadar Domestic API'}.
                     </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                     {onOpenPrint && (
                        <button
                           type="button"
                           onClick={() => {
                              onClose();
                              onOpenPrint(bookedResult.order, 'fadar_label');
                           }}
                           className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                        >
                           <Printer size={14} /> Print Fadar Waybill Label
                        </button>
                     )}
                     <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-xs font-medium"
                     >
                        Done
                     </button>
                  </div>
               </div>
            ) : (
               <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
                  {/* Line Items Quantity Selector */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-3">
                     <div className="flex items-center justify-between">
                        <h3 className="font-semibold text-[#1A1A1A]">Items to fulfill ({totalToFulfill})</h3>
                        <span className="text-[11px] text-[#6D7175]">Location: Anuradhapura Flagship</span>
                     </div>
                     <div className="divide-y divide-[#F1F1F1] border-t border-[#F1F1F1]">
                        {remainingItems.map((it) => {
                           const maxQ = it.remaining;
                           const current = Number(lineQtyMap[it._lineKey] || 0);
                           return (
                              <div key={it._lineKey} className="py-2.5 flex items-center justify-between gap-3">
                                 <div className="flex items-center gap-3 min-w-0">
                                    <img
                                       src={it.image || '/images/products/tee-black.jpg'}
                                       alt=""
                                       className="w-9 h-10 object-cover rounded border border-[#E3E3E3] shrink-0"
                                    />
                                    <div className="min-w-0">
                                       <p className="font-medium text-[#1A1A1A] truncate">{it.name}</p>
                                       <p className="text-[11px] text-[#6D7175]">
                                          Size {it.size || 'One Size'} · {it.color || 'Default'}
                                          {it.remaining === 0 && ' · Already fulfilled'}
                                       </p>
                                    </div>
                                 </div>
                                 <div className="flex items-center gap-2 shrink-0">
                                    <input
                                       type="number"
                                       min="0"
                                       max={maxQ}
                                       disabled={maxQ === 0}
                                       value={current}
                                       onChange={(e) => {
                                          const v = Math.max(0, Math.min(maxQ, Number(e.target.value || 0)));
                                          setLineQtyMap((prev) => ({ ...prev, [it._lineKey]: v }));
                                       }}
                                       className="w-16 h-8 px-2 rounded border border-[#DCDCDC] text-center font-medium disabled:bg-[#F6F6F7] disabled:text-[#8C9196]"
                                    />
                                    <span className="text-[#616161] w-12">of {maxQ}</span>
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  </div>

                  {/* Delivery Method Tabs */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-4 space-y-4">
                     <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="inline-flex bg-[#F6F6F7] border border-[#DCDCDC] rounded-lg p-0.5">
                           <button
                              type="button"
                              onClick={() => setMode('fadar')}
                              className={cn(
                                 "px-3 py-1.5 rounded-md font-semibold transition-colors",
                                 mode === 'fadar' ? "bg-white text-[#1A1A1A] shadow-sm" : "text-[#616161]"
                              )}
                           >
                              Book Fadar Express (Auto-Waybill)
                           </button>
                           <button
                              type="button"
                              onClick={() => setMode('manual')}
                              className={cn(
                                 "px-3 py-1.5 rounded-md font-semibold transition-colors",
                                 mode === 'manual' ? "bg-white text-[#1A1A1A] shadow-sm" : "text-[#616161]"
                              )}
                           >
                              Manual Tracking / Pickup
                           </button>
                        </div>

                        {mode === 'fadar' && (
                           <span className={cn(
                              "px-2.5 py-1 rounded-full text-[11px] font-medium inline-flex items-center gap-1",
                              fadarConfig.liveConfigured && !fadarConfig.isDevStore
                                 ? "bg-emerald-50 text-emerald-700"
                                 : "bg-sky-50 text-sky-700"
                           )}>
                              {fadarConfig.liveConfigured && !fadarConfig.isDevStore ? (
                                 <><CheckCircle2 size={12} /> Fadar Live API Ready</>
                              ) : (
                                 <><AlertCircle size={12} /> Fadar Sandbox Mode</>
                              )}
                           </span>
                        )}
                     </div>

                     {mode === 'fadar' ? (
                        <div className="space-y-3 pt-1">
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                 <label className="block text-[#616161] mb-1">Fadar destination city</label>
                                 <input
                                    type="text"
                                    required
                                    list="fadar-sl-cities"
                                    value={recipientCity}
                                    onChange={(e) => setRecipientCity(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                                    placeholder="e.g. Colombo 03"
                                 />
                                 <datalist id="fadar-sl-cities">
                                    {SRI_LANKA_LOCATIONS.map((c) => (
                                       <option key={c} value={c} />
                                    ))}
                                 </datalist>
                              </div>
                              <div>
                                 <label className="block text-[#616161] mb-1">Delivery address</label>
                                 <input
                                    type="text"
                                    required
                                    value={recipientAddress}
                                    onChange={(e) => setRecipientAddress(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[#616161] mb-1">Primary contact phone</label>
                                 <input
                                    type="tel"
                                    required
                                    value={recipientPhone}
                                    onChange={(e) => setRecipientPhone(e.target.value)}
                                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                                 />
                              </div>
                              <div>
                                 <label className="block text-[#616161] mb-1">Secondary phone (optional)</label>
                                 <input
                                    type="tel"
                                    value={recipientPhone2}
                                    onChange={(e) => setRecipientPhone2(e.target.value)}
                                    placeholder="Optional backup number"
                                    className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                                 />
                              </div>
                           </div>

                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F1F1F1]">
                              <div>
                                 <label className="block text-[#616161] mb-1">Parcel weight (kg)</label>
                                 <div className="flex items-center gap-1.5">
                                    {['0.5', '1', '1.5', '2'].map((preset) => (
                                       <button
                                          key={preset}
                                          type="button"
                                          onClick={() => setWeight(preset)}
                                          className={cn(
                                             "px-2.5 h-8 rounded border font-medium",
                                             weight === preset
                                                ? "border-[#008060] bg-emerald-50 text-[#008060]"
                                                : "border-[#DCDCDC] bg-white text-[#303030]"
                                          )}
                                       >
                                          {preset}kg
                                       </button>
                                    ))}
                                    <input
                                       type="number"
                                       step="0.1"
                                       min="0.1"
                                       value={weight}
                                       onChange={(e) => setWeight(e.target.value)}
                                       className="w-20 h-8 px-2 rounded border border-[#DCDCDC]"
                                    />
                                 </div>
                              </div>

                              <div>
                                 <label className="block text-[#616161] mb-1">COD collection amount (LKR)</label>
                                 <input
                                    type="number"
                                    min="0"
                                    value={codAmount}
                                    onChange={(e) => setCodAmount(e.target.value)}
                                    className="w-full h-8 px-3 rounded border border-[#DCDCDC]"
                                 />
                                 <p className="text-[10px] text-[#6D7175] mt-0.5">
                                    {Number(codAmount) > 0
                                       ? `Courier collects LKR ${Number(codAmount).toLocaleString()} on delivery`
                                       : 'LKR 0 (Prepaid: courier will not collect cash)'}
                                 </p>
                              </div>
                           </div>

                           <div className="flex flex-wrap items-center gap-5 pt-1">
                              <label className="flex items-center gap-2 cursor-pointer">
                                 <input
                                    type="checkbox"
                                    checked={exchange}
                                    onChange={(e) => setExchange(e.target.checked)}
                                    className="accent-[#008060]"
                                 />
                                 <span>Exchange parcel (collect return garment)</span>
                              </label>
                           </div>
                        </div>
                     ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                           <div>
                              <label className="block text-[#616161] mb-1">Shipping carrier</label>
                              <select
                                 value={carrier}
                                 onChange={(e) => setCarrier(e.target.value)}
                                 className="w-full h-9 px-2.5 rounded-lg border border-[#DCDCDC] bg-white"
                              >
                                 <option value="PromptX">PromptX</option>
                                 <option value="PickMe Flash">PickMe Flash</option>
                                 <option value="Fadar Express">Fadar Express (Manual Waybill)</option>
                                 <option value="Showroom Pickup">Showroom Pickup</option>
                              </select>
                           </div>
                           <div>
                              <label className="block text-[#616161] mb-1">Tracking number</label>
                              <input
                                 type="text"
                                 placeholder="e.g. FD-893210"
                                 value={trackingNumber}
                                 onChange={(e) => setTrackingNumber(e.target.value)}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                           <div>
                              <label className="block text-[#616161] mb-1">Tracking URL (optional)</label>
                              <input
                                 type="url"
                                 placeholder="https://..."
                                 value={trackingUrl}
                                 onChange={(e) => setTrackingUrl(e.target.value)}
                                 className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                              />
                           </div>
                        </div>
                     )}

                     <label className="flex items-center gap-2 pt-2 border-t border-[#F1F1F1] cursor-pointer">
                        <input
                           type="checkbox"
                           checked={notifyCustomer}
                           onChange={(e) => setNotifyCustomer(e.target.checked)}
                           className="accent-[#008060]"
                        />
                        <span>Send shipment details to your customer now ({order.email})</span>
                     </label>
                  </div>

                  {/* Footer Actions */}
                  <div className="flex items-center justify-end gap-2 pt-1">
                     <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] font-medium">
                        Cancel
                     </button>
                     <button
                        type="submit"
                        disabled={submitting || totalToFulfill === 0}
                        className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                     >
                        <Truck size={14} />
                        <span>
                           {submitting
                              ? 'Processing...'
                              : mode === 'fadar'
                                 ? `Book Fadar Parcel & Fulfill (${totalToFulfill})`
                                 : `Fulfill items (${totalToFulfill})`}
                        </span>
                     </button>
                  </div>
               </form>
            )}
         </div>
      </div>
   );
};

export default OrderFulfillModal;
