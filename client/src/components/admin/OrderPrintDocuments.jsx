import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, X, FileText, Truck, Receipt } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

/** Deterministic Code-128 style visual bar pattern for shipping waybills. */
const WaybillBarcode = ({ value = '' }) => {
   const code = String(value || 'FD-000000');
   const bars = [];
   let cursor = 4;

   for (let i = 0; i < code.length; i += 1) {
      const charCode = code.charCodeAt(i);
      for (let bit = 0; bit < 4; bit += 1) {
         const w = ((charCode >> bit) & 1) ? 3 : 1.5;
         const gap = (((charCode >> (bit + 1)) & 1) ? 2 : 1.2);
         bars.push({ x: cursor, w });
         cursor += w + gap;
      }
   }

   return (
      <div className="flex flex-col items-center">
         <svg
            viewBox={`0 0 ${Math.max(120, cursor + 4)} 44`}
            className="w-full max-w-[260px] h-12"
            aria-label={`Waybill barcode ${code}`}
         >
            <rect x="0" y="0" width="100%" height="44" fill="#ffffff" />
            {bars.map((b, idx) => (
               <rect key={idx} x={b.x} y="2" width={b.w} height="40" fill="#111111" />
            ))}
         </svg>
         <span className="font-mono text-xs font-bold tracking-[0.22em] text-[#111111] mt-1">
            {code}
         </span>
      </div>
   );
};

const formatOrderNumber = (order) =>
   order?.orderNumber || `#LS-${String(order?._id || '').slice(-4).toUpperCase()}`;

const PackingSlipSheet = ({ order, store }) => {
   const addr = order.shippingAddress || {};
   const items = order.orderItems || [];
   const totalUnits = items.reduce((s, it) => s + Number(it.qty || 1), 0);

   return (
      <div className="ls-print-page bg-white text-[#1A1A1A] p-8 sm:p-10 rounded-xl border border-[#DCDCDC] max-w-[760px] mx-auto space-y-6 text-xs">
         {/* Top Header */}
         <div className="flex items-start justify-between border-b-2 border-[#1A1A1A] pb-5">
            <div>
               <h2 className="text-xl font-black tracking-tight uppercase">{store.storeName || 'Latest Smart'}</h2>
               <p className="text-[11px] text-[#4A4A4A] mt-1">{store.storeAddress}</p>
               <p className="text-[11px] text-[#4A4A4A]">{store.storePhone} · {store.storeEmail}</p>
            </div>
            <div className="text-right">
               <span className="inline-block px-2.5 py-1 bg-[#1A1A1A] text-white text-[10px] font-bold uppercase tracking-wider rounded">
                  Packing Slip
               </span>
               <p className="text-base font-bold mt-2">{formatOrderNumber(order)}</p>
               <p className="text-[11px] text-[#616161]">{new Date(order.createdAt).toLocaleDateString()}</p>
            </div>
         </div>

         {/* Ship To / Bill To */}
         <div className="grid grid-cols-2 gap-6 bg-[#FAFAFA] border border-[#E5E5E5] rounded-lg p-4">
            <div>
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#616161] mb-1">Ship To</p>
               <p className="font-semibold text-sm text-[#1A1A1A]">
                  {addr.firstName} {addr.lastName}
               </p>
               <p className="text-[#303030] mt-0.5">{addr.address}</p>
               <p className="text-[#303030] font-medium">{addr.city} {addr.postalCode || ''}</p>
               <p className="text-[#303030] mt-1">Tel: {addr.phone}{addr.phone2 ? ` / ${addr.phone2}` : ''}</p>
            </div>
            <div>
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#616161] mb-1">Dispatch Details</p>
               <p><span className="text-[#616161]">Courier:</span> <strong>{order.carrier || 'Not booked yet'}</strong></p>
               <p className="mt-0.5"><span className="text-[#616161]">Waybill / Tracking:</span> <span className="font-mono font-semibold">{order.trackingNumber || 'Pending dispatch'}</span></p>
               <p className="mt-0.5"><span className="text-[#616161]">Payment:</span> {order.paymentMethod} ({order.isPaid ? 'Paid' : 'Pending / COD'})</p>
               <p className="mt-0.5"><span className="text-[#616161]">Channel:</span> {order.channel || 'Online Store'}</p>
            </div>
         </div>

         {/* Line Items Table */}
         <table className="w-full text-left border-collapse">
            <thead>
               <tr className="border-b border-[#1A1A1A] text-[10px] uppercase tracking-wider text-[#616161]">
                  <th className="py-2.5 w-10">Pack</th>
                  <th className="py-2.5">Item & Variant</th>
                  <th className="py-2.5 text-center">Size</th>
                  <th className="py-2.5 text-right">Quantity</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-[#EAEAEA]">
               {items.map((item, idx) => (
                  <tr key={idx}>
                     <td className="py-3">
                        <span className="inline-block w-4 h-4 border-2 border-[#1A1A1A] rounded-sm" />
                     </td>
                     <td className="py-3">
                        <div className="flex items-center gap-3">
                           {item.image && (
                              <img src={item.image} alt="" className="w-8 h-9 object-cover rounded border border-[#E5E5E5]" />
                           )}
                           <div>
                              <p className="font-semibold text-[#1A1A1A]">{item.name}</p>
                              <p className="text-[11px] text-[#616161]">Color: {item.color || 'Default'}</p>
                           </div>
                        </div>
                     </td>
                     <td className="py-3 text-center font-semibold">{item.size || 'One Size'}</td>
                     <td className="py-3 text-right font-bold text-sm">{item.qty}</td>
                  </tr>
               ))}
            </tbody>
         </table>

         {/* Staff Note & Footer */}
         {order.staffNote && (
            <div className="p-3.5 border border-[#DCDCDC] bg-[#FFFBEB] rounded-lg">
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#92400E] mb-0.5">Order Notes</p>
               <p className="text-[#1A1A1A]">{order.staffNote}</p>
            </div>
         )}

         <div className="pt-4 border-t border-[#E5E5E5] flex items-center justify-between text-[11px] text-[#616161]">
            <span>Total items in package: <strong className="text-[#1A1A1A]">{totalUnits}</strong></span>
            <span>{store.invoiceFooterNote || 'Thank you for shopping at Latest Smart.'}</span>
         </div>
      </div>
   );
};

const FadarWaybillSheet = ({ order, store }) => {
   const addr = order.shippingAddress || {};
   // Prefer the most recent active Fadar fulfilment: it holds the real waybill, COD and weight that were booked.
   const fadarFul = [...(order.fulfillments || [])]
      .reverse()
      .find((f) => f.status !== 'cancelled' && f.carrier === 'Fadar Express' && f.trackingNumber);
   const waybill = fadarFul?.trackingNumber || order.fadar_tracking_number || order.trackingNumber || '';
   const isCod = (order.paymentMethod === 'COD' || order.paymentMethod === 'Cash on Delivery') && !order.isPaid;
   const codAmount = fadarFul ? Number(fadarFul.codAmount || 0) : (isCod ? Number(order.totalPrice || 0) : 0);
   const weight = Number(fadarFul?.parcelWeight || order.parcelWeight || 1);
   const isExchange = fadarFul ? Boolean(fadarFul.exchange) : Boolean(order.fadarExchange);
   const isSandbox = (fadarFul?.fadarMode || order.fadarMode) === 'sandbox';
   const labelItems = fadarFul?.items?.length ? fadarFul.items : (order.orderItems || []);
   const itemSummary = labelItems
      .map((i) => `${i.name}${i.size ? ` (${i.size})` : ''} x${i.qty}`)
      .join(', ');

   return (
      <div className="ls-print-page bg-white text-[#111111] p-6 rounded-xl border-2 border-[#111111] max-w-[460px] mx-auto space-y-4 text-xs">
         {/* Courier Top Header */}
         <div className="flex items-center justify-between border-b-2 border-[#111111] pb-3">
            <div>
               <p className="text-lg font-black tracking-tight uppercase">FADAR EXPRESS</p>
               <p className="text-[10px] font-bold uppercase tracking-widest text-[#4A4A4A]">
                  Domestic Courier Waybill · {isSandbox ? 'SANDBOX TEST (NOT A REAL BOOKING)' : 'STANDARD'}
               </p>
            </div>
            <div className="text-right">
               <span className="inline-block px-2 py-0.5 border border-[#111111] font-bold text-[11px] uppercase">
                  {weight.toFixed(1)} KG
               </span>
               {isExchange && (
                  <p className="text-[10px] font-black uppercase text-rose-700 mt-1">EXCHANGE PARCEL</p>
               )}
            </div>
         </div>

         {/* Scannable Barcode Block */}
         <div className="py-2 border-b border-dashed border-[#999999] text-center">
            {waybill ? (
               <WaybillBarcode value={waybill} />
            ) : (
               <p className="py-3 text-sm font-black uppercase tracking-wider text-rose-700">
                  Not booked yet: book the Fadar parcel before printing this label
               </p>
            )}
            <p className="text-[10px] text-[#555555] mt-1">
               Order Ref: <strong>{formatOrderNumber(order)}</strong>
               {order.fadar_order_id ? ` · Fadar ID: ${order.fadar_order_id}` : ''}
            </p>
         </div>

         {/* Origin & Recipient */}
         <div className="space-y-3">
            <div className="p-2.5 bg-[#F6F6F7] border border-[#DCDCDC] rounded">
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#555555]">From (Merchant Return Address)</p>
               <p className="font-bold text-[#111111]">{store.fadarPickupName || store.storeName || 'Latest Smart Flagship'}</p>
               <p className="text-[11px]">{store.storeAddress}</p>
               <p className="text-[11px]">Hotlines: {store.storePhone}</p>
            </div>

            <div className="p-3 border-2 border-[#111111] rounded space-y-1">
               <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#555555]">Deliver To</p>
                  <span className="px-2 py-0.5 bg-[#111111] text-white font-bold uppercase text-[11px] rounded-sm">
                     {addr.city || 'COLOMBO'}
                  </span>
               </div>
               <p className="text-sm font-black text-[#111111]">{addr.firstName} {addr.lastName}</p>
               <p className="text-xs leading-snug">{addr.address}</p>
               <p className="font-mono font-bold text-xs pt-1">
                  TEL: {addr.phone}{addr.phone2 ? ` / ${addr.phone2}` : ''}
               </p>
            </div>
         </div>

         {/* COD Collection Box */}
         <div className={cn(
            "p-3 rounded border-2 flex items-center justify-between",
            codAmount > 0 ? "border-[#111111] bg-[#FFFBEB]" : "border-[#DCDCDC] bg-[#F6F6F7]"
         )}>
            <div>
               <p className="text-[10px] font-bold uppercase tracking-wider">
                  {codAmount > 0 ? 'Cash On Delivery (Collect)' : 'Payment Status'}
               </p>
               <p className="text-[11px] text-[#555555]">
                  {codAmount > 0 ? 'Collect exact cash before handover' : `Prepaid via ${order.paymentMethod}`}
               </p>
            </div>
            <p className="text-base font-black tabular-nums">
               {codAmount > 0 ? `LKR ${codAmount.toLocaleString()}` : 'PREPAID (LKR 0)'}
            </p>
         </div>

         {/* Contents */}
         <div className="pt-2 border-t border-[#DCDCDC] text-[11px] text-[#4A4A4A]">
            <span className="font-bold text-[#111111]">Parcel Contents: </span>
            {itemSummary}
         </div>
      </div>
   );
};

const OrderInvoiceSheet = ({ order, store }) => {
   const addr = order.shippingAddress || {};
   const items = order.orderItems || [];

   return (
      <div className="ls-print-page bg-white text-[#1A1A1A] p-8 sm:p-10 rounded-xl border border-[#DCDCDC] max-w-[760px] mx-auto space-y-6 text-xs">
         <div className="flex items-start justify-between border-b-2 border-[#1A1A1A] pb-5">
            <div>
               <h2 className="text-xl font-black tracking-tight uppercase">{store.storeName || 'Latest Smart'}</h2>
               <p className="text-[11px] text-[#4A4A4A] mt-1">{store.storeAddress}</p>
               <p className="text-[11px] text-[#4A4A4A]">{store.storePhone} · {store.storeEmail}</p>
            </div>
            <div className="text-right">
               <p className="text-base font-black uppercase tracking-wider">Invoice</p>
               <p className="font-semibold text-sm mt-1">{formatOrderNumber(order)}</p>
               <p className="text-[11px] text-[#616161]">Date: {new Date(order.createdAt).toLocaleDateString()}</p>
               <span className={cn(
                  "inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                  order.isPaid ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
               )}>
                  {order.isPaid ? 'Paid' : 'Payment Due'}
               </span>
            </div>
         </div>

         <div className="grid grid-cols-2 gap-6">
            <div>
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#616161] mb-1">Billed To</p>
               <p className="font-semibold">{addr.firstName} {addr.lastName}</p>
               <p>{order.email}</p>
               <p>{addr.phone}</p>
            </div>
            <div>
               <p className="text-[10px] font-bold uppercase tracking-wider text-[#616161] mb-1">Shipping Address</p>
               <p>{addr.address}</p>
               <p>{addr.city} {addr.postalCode || ''}</p>
               <p className="text-[11px] text-[#616161] mt-0.5">Payment Method: {order.paymentMethod}</p>
            </div>
         </div>

         <table className="w-full text-left border-collapse">
            <thead>
               <tr className="border-y border-[#DCDCDC] bg-[#FAFAFA] text-[10px] uppercase tracking-wider text-[#616161]">
                  <th className="py-2.5 px-3">Description</th>
                  <th className="py-2.5 px-3 text-right">Unit Price</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
               </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEFEF]">
               {items.map((item, idx) => (
                  <tr key={idx}>
                     <td className="py-3 px-3">
                        <p className="font-semibold">{item.name}</p>
                        <p className="text-[11px] text-[#616161]">Size: {item.size || 'One Size'} · {item.color || 'Default'}</p>
                     </td>
                     <td className="py-3 px-3 text-right tabular-nums">LKR {Number(item.price || 0).toLocaleString()}</td>
                     <td className="py-3 px-3 text-center tabular-nums">{item.qty}</td>
                     <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        LKR {(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString()}
                     </td>
                  </tr>
               ))}
            </tbody>
         </table>

         <div className="flex justify-end">
            <div className="w-64 space-y-1.5 text-xs">
               <div className="flex justify-between text-[#616161]">
                  <span>Subtotal</span>
                  <span className="tabular-nums">LKR {Number(order.itemsPrice || 0).toLocaleString()}</span>
               </div>
               {Number(order.discountAmount || 0) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                     <span>Discount {order.discountCode ? `(${order.discountCode})` : ''}</span>
                     <span className="tabular-nums">-LKR {Number(order.discountAmount).toLocaleString()}</span>
                  </div>
               )}
               <div className="flex justify-between text-[#616161]">
                  <span>Express Fast Shipping (1-2 business days)</span>
                  <span className="tabular-nums">
                     {Number(order.shippingPrice || 0) > 0 ? `LKR ${Number(order.shippingPrice).toLocaleString()}` : 'Free'}
                  </span>
               </div>
               {Number(order.refundedAmount || 0) > 0 && (
                  <div className="flex justify-between text-rose-700">
                     <span>Refunded</span>
                     <span className="tabular-nums">-LKR {Number(order.refundedAmount).toLocaleString()}</span>
                  </div>
               )}
               <div className="flex justify-between pt-2 border-t border-[#1A1A1A] text-sm font-bold text-[#1A1A1A]">
                  <span>Total</span>
                  <span className="tabular-nums">LKR {Number(order.totalPrice || 0).toLocaleString()}</span>
               </div>
            </div>
         </div>

         <p className="pt-4 border-t border-[#E5E5E5] text-center text-[11px] text-[#616161]">
            {store.invoiceFooterNote || 'Thank you for choosing Latest Smart.'}
         </p>
      </div>
   );
};

/** Shopify-style Print Preview Modal supporting Packing Slips, Fadar Waybill Labels & Tax Invoices. */
export const OrderPrintModal = ({ isOpen, onClose, orders = [], initialType = 'packing_slip' }) => {
   const [overrideType, setOverrideType] = useState(null);
   const [store, setStore] = useState({
      storeName: 'Latest Smart',
      storeEmail: 'thabith2222@gmail.com',
      storePhone: '072 090 2629',
      storeAddress: 'New Bus Stand, Near BOC Bank, Anuradhapura, 50000',
      fadarPickupName: 'Latest Smart Flagship',
      invoiceFooterNote: 'Thank you for choosing Latest Smart. Exchanges accepted within 7 days with tags intact.'
   });

   const docType = overrideType || initialType || 'packing_slip';

   const handleClose = () => {
      setOverrideType(null);
      onClose?.();
   };

   useEffect(() => {
      if (!isOpen) return;
      api.get('/settings')
         .then((res) => {
            if (res.data?.data) setStore((prev) => ({ ...prev, ...res.data.data }));
         })
         .catch(() => {});
   }, [isOpen]);

   useEffect(() => {
      const cleanup = () => document.body.classList.remove('ls-printing-admin');
      window.addEventListener('afterprint', cleanup);
      return () => {
         window.removeEventListener('afterprint', cleanup);
         cleanup();
      };
   }, []);

   if (!isOpen || !orders.length) return null;

   const handlePrint = async () => {
      document.body.classList.add('ls-printing-admin');
      // Give product thumbnails a moment to finish loading so they appear on paper
      const root = document.getElementById('ls-print-root');
      const imgs = root ? Array.from(root.querySelectorAll('img')) : [];
      await Promise.race([
         Promise.all(imgs.map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r; })))),
         new Promise((r) => setTimeout(r, 1500))
      ]);
      window.print();
   };

   const renderSheet = (ord) => {
      if (docType === 'fadar_label') return <FadarWaybillSheet key={ord._id} order={ord} store={store} />;
      if (docType === 'invoice') return <OrderInvoiceSheet key={ord._id} order={ord} store={store} />;
      return <PackingSlipSheet key={ord._id} order={ord} store={store} />;
   };

   const docTabs = [
      { id: 'packing_slip', label: 'Packing slip', icon: FileText },
      { id: 'fadar_label', label: 'Fadar shipping label', icon: Truck },
      { id: 'invoice', label: 'Order invoice', icon: Receipt }
   ];

   return (
      <div className="fixed inset-0 z-[130] bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={handleClose}>
         <div
            className="bg-[#F1F1F1] w-full max-w-4xl max-h-[92vh] rounded-xl border border-[#DCDCDC] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
         >
            {/* Preview Modal Header */}
            <div className="bg-white border-b border-[#DCDCDC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
               <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {docTabs.map((t) => {
                     const Icon = t.icon;
                     const active = docType === t.id;
                     return (
                        <button
                           key={t.id}
                           type="button"
                           onClick={() => setOverrideType(t.id)}
                           className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors",
                              active ? "bg-[#1A1A1A] text-white" : "text-[#616161] hover:bg-[#F1F1F1]"
                           )}
                        >
                           <Icon size={13} /> {t.label}
                        </button>
                     );
                  })}
               </div>

               <div className="flex items-center gap-2">
                  <button
                     type="button"
                     onClick={handlePrint}
                     className="px-4 py-1.5 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                     <Printer size={14} /> Print {orders.length > 1 ? `(${orders.length})` : ''}
                  </button>
                  <button
                     type="button"
                     onClick={handleClose}
                     className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]"
                     aria-label="Close print preview"
                  >
                     <X size={18} />
                  </button>
               </div>
            </div>

            {/* Scrollable Print Container */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
               {orders.map(renderSheet)}
            </div>
         </div>
         {/* Print-only copy, mounted straight under <body> so every page prints (not just what fits on screen) */}
         {createPortal(
            <div id="ls-print-root" className={`ls-print-${docType}`}>{orders.map(renderSheet)}</div>,
            document.body
         )}
      </div>
   );
};

export default OrderPrintModal;
