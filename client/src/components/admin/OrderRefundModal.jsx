import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import api from '../../services/api';

/**
 * Shopify-accurate Refund & Restock modal supporting partial/full refund amounts
 * and toggling inventory restocking back into product size variants.
 */
export const OrderRefundModal = ({ isOpen, onClose, order, onRefunded }) => {
   const [amount, setAmount] = useState('');
   const [reason, setReason] = useState('Customer requested exchange / return');
   const [restock, setRestock] = useState(true);
   const [submitting, setSubmitting] = useState(false);

   useEffect(() => {
      if (!isOpen || !order) return;
      const refundable = Math.max(0, Number(order.totalPrice || 0) - Number(order.refundedAmount || 0));
      setAmount(String(refundable));
      setReason('Customer requested exchange / return');
      setRestock(true);
   }, [isOpen, order]);

   if (!isOpen || !order) return null;

   const alreadyRefunded = Number(order.refundedAmount || 0);
   const maxRefundable = Math.max(0, Number(order.totalPrice || 0) - alreadyRefunded);

   const handleRefund = async (e) => {
      e.preventDefault();
      const val = Number(amount || 0);
      if (val <= 0 || val > maxRefundable) {
         alert(`Enter a valid refund amount up to LKR ${maxRefundable.toLocaleString()}.`);
         return;
      }

      setSubmitting(true);
      try {
         const res = await api.post(`/orders/${order._id}/refund`, {
            amount: val,
            reason,
            restock: restock && Number(amount || 0) >= maxRefundable
         });
         if (res.data?.data && onRefunded) onRefunded(res.data.data);
         onClose();
      } catch (err) {
         alert('Refund failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSubmitting(false);
      }
   };

   return (
      <div className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4" onClick={onClose}>
         <div
            className="bg-white w-full max-w-lg rounded-xl border border-[#DCDCDC] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
         >
            <div className="px-6 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
               <h2 className="text-base font-semibold text-[#1A1A1A] flex items-center gap-2">
                  <RotateCcw size={16} /> Refund · {order.orderNumber || `#LS-${order._id.slice(-4).toUpperCase()}`}
               </h2>
               <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-[#616161] hover:bg-[#F6F6F7]">
                  <X size={18} />
               </button>
            </div>

            <form onSubmit={handleRefund} className="p-6 space-y-4 text-xs">
               {order.paymentMethod === 'PayHere' && (
                  <div className="bg-amber-50 border border-amber-200 rounded-lg p-3.5 text-amber-900 leading-relaxed">
                     <p className="font-semibold">This records the refund here. It does not send money back.</p>
                     <p className="mt-1">
                        Send the money from your PayHere account: Payments, find
                        {order.paymentResult?.id ? <> transaction <span className="font-mono font-semibold">{order.paymentResult.id}</span></> : ' this order'}, then Refund.
                        If the parcel is already booked, cancel it with Fadar too.
                     </p>
                  </div>
               )}
               <div className="bg-[#FAFAFA] border border-[#E3E3E3] rounded-lg p-3.5 space-y-2">
                  {(order.orderItems || []).map((item, idx) => (
                     <div key={idx} className="flex items-center justify-between gap-2">
                        <span className="text-[#303030] truncate">
                           {item.name} ({item.size || 'One Size'}) × {item.qty}
                        </span>
                        <span className="font-medium tabular-nums">
                           LKR {(Number(item.price || 0) * Number(item.qty || 1)).toLocaleString()}
                        </span>
                     </div>
                  ))}
                  <div className="pt-2 border-t border-[#EAEAEA] flex justify-between font-semibold text-[#1A1A1A]">
                     <span>Available to refund</span>
                     <span>LKR {maxRefundable.toLocaleString()}</span>
                  </div>
               </div>

               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Refund amount (LKR)</label>
                  <input
                     type="number"
                     min="1"
                     max={maxRefundable}
                     required
                     value={amount}
                     onChange={(e) => setAmount(e.target.value)}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>

               <div>
                  <label className="block font-medium text-[#1A1A1A] mb-1">Reason for refund</label>
                  <input
                     type="text"
                     required
                     value={reason}
                     onChange={(e) => setReason(e.target.value)}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                     {['Size exchange', 'Customer cancelled', 'Damaged item', 'Wrong item sent'].map((preset) => (
                        <button
                           key={preset}
                           type="button"
                           onClick={() => setReason(preset)}
                           className="px-2 py-0.5 rounded bg-[#F6F6F7] hover:bg-[#EBEBEB] border border-[#DCDCDC] text-[11px] text-[#303030]"
                        >
                           {preset}
                        </button>
                     ))}
                  </div>
               </div>

               {Number(amount || 0) >= maxRefundable ? (
                  <label className="flex items-center gap-2 cursor-pointer pt-1">
                     <input
                        type="checkbox"
                        checked={restock}
                        onChange={(e) => setRestock(e.target.checked)}
                        className="accent-[#008060]"
                     />
                     <span>Put all items from this order back in stock</span>
                  </label>
               ) : (
                  <p className="pt-1 text-[#616161]">
                     Part refund: stock is not changed. If an item came back, add it in Inventory.
                  </p>
               )}

               <div className="flex justify-end gap-2 pt-3 border-t border-[#EFEFEF]">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] font-medium">
                     Cancel
                  </button>
                  <button
                     type="submit"
                     disabled={submitting || maxRefundable <= 0}
                     className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold disabled:opacity-50"
                  >
                     {submitting ? 'Processing...' : `Refund LKR ${Number(amount || 0).toLocaleString()}`}
                  </button>
               </div>
            </form>
         </div>
      </div>
   );
};

export default OrderRefundModal;
