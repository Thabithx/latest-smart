import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowLeft, CheckCircle2, Search, Send, Printer } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { CreateOrderModal, OrderDetailDrawer } from './AdminOrders';
import OrderPrintModal from '../../components/admin/OrderPrintDocuments';

const AdminDraftOrders = () => {
   const [drafts, setDrafts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [createOpen, setCreateOpen] = useState(false);
   const [selectedOrder, setSelectedOrder] = useState(null);
   const [printOrder, setPrintOrder] = useState(null);
   const { token } = useAuth();

   const fetchDrafts = async () => {
      setLoading(true);
      try {
         const res = await api.get('/orders?status=draft&limit=200');
         setDrafts(res.data?.data || []);
      } catch (err) {
         console.error('Error fetching drafts:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      if (token) fetchDrafts();
   }, [token]);

   const handleConvertToPaid = async (e, id) => {
      e.stopPropagation();
      try {
         await api.put(`/orders/${id}/mark-paid`);
         fetchDrafts();
      } catch (err) {
         alert('Failed to convert draft: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleSendInvoice = async (e, draft) => {
      e.stopPropagation();
      try {
         const res = await api.post(`/orders/${draft._id}/send-invoice`);
         if (res.data?.data) {
            setDrafts((prev) => prev.map((d) => (d._id === draft._id ? res.data.data : d)));
         }
         alert(`Invoice dispatched to ${draft.email}`);
      } catch (err) {
         alert('Failed to send invoice: ' + (err.response?.data?.message || err.message));
      }
   };

   const filtered = drafts.filter((o) => {
      const q = searchTerm.toLowerCase();
      return (
         (o.orderNumber || '').toLowerCase().includes(q) ||
         (o.email || '').toLowerCase().includes(q) ||
         `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase().includes(q)
      );
   });

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
               <Link to="/admin/orders" className="p-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-[#303030]">
                  <ArrowLeft size={16} />
               </Link>
               <div>
                  <h1 className="text-xl font-semibold text-[#1A1A1A]">Drafts</h1>
                  <p className="text-xs text-[#616161]">Create invoices, manual showroom orders, and convert pending drafts to orders.</p>
               </div>
            </div>

            <button
               type="button"
               onClick={() => setCreateOpen(true)}
               className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
               <Plus size={14} /> Create draft order
            </button>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center justify-between gap-3">
               <span className="text-xs font-medium text-[#616161]">{filtered.length} draft orders</span>
               <div className="relative w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Search drafts..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs focus:outline-none focus:border-[#008060]"
                  />
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[740px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="px-4 py-3 font-medium">Draft order</th>
                        <th className="px-3 py-3 font-medium">Date</th>
                        <th className="px-3 py-3 font-medium">Customer</th>
                        <th className="px-3 py-3 font-medium">Status</th>
                        <th className="px-3 py-3 font-medium text-right">Total</th>
                        <th className="px-4 py-3 font-medium text-right">Actions</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">Loading drafts...</td></tr>
                     ) : filtered.length === 0 ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">No draft orders right now.</td></tr>
                     ) : (
                        filtered.map((draft) => (
                           <tr
                              key={draft._id}
                              onClick={() => setSelectedOrder(draft)}
                              className="hover:bg-[#FAFAFA] cursor-pointer"
                           >
                              <td className="px-4 py-3 font-semibold text-[#1A1A1A]">
                                 {draft.orderNumber || `#D-${draft._id.slice(-4).toUpperCase()}`}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">
                                 {new Date(draft.createdAt).toLocaleDateString()}
                              </td>
                              <td className="px-3 py-3 text-[#303030]">
                                 {draft.shippingAddress?.firstName} {draft.shippingAddress?.lastName} ({draft.email})
                              </td>
                              <td className="px-3 py-3">
                                 <span className={draft.invoiceSentAt
                                    ? "px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[11px] font-medium"
                                    : "px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-medium"
                                 }>
                                    {draft.invoiceSentAt ? 'Invoice sent' : 'Open draft'}
                                 </span>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold tabular-nums">
                                 LKR {Number(draft.totalPrice || 0).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-right">
                                 <div className="inline-flex items-center gap-1.5">
                                    <button
                                       type="button"
                                       onClick={(e) => {
                                          e.stopPropagation();
                                          setPrintOrder(draft);
                                       }}
                                       className="px-2 py-1 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-[11px] font-medium inline-flex items-center gap-1"
                                       title="Print proforma invoice"
                                    >
                                       <Printer size={12} /> Print
                                    </button>
                                    <button
                                       type="button"
                                       onClick={(e) => handleSendInvoice(e, draft)}
                                       className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-[11px] font-medium inline-flex items-center gap-1"
                                    >
                                       <Send size={11} /> Send invoice
                                    </button>
                                    <button
                                       type="button"
                                       onClick={(e) => handleConvertToPaid(e, draft._id)}
                                       className="px-2.5 py-1 rounded-lg bg-[#1A1A1A] hover:bg-black text-white text-[11px] font-medium inline-flex items-center gap-1"
                                    >
                                       <CheckCircle2 size={12} /> Mark paid
                                    </button>
                                 </div>
                              </td>
                           </tr>
                        ))
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         <CreateOrderModal
            isOpen={createOpen}
            defaultDraft
            onClose={() => setCreateOpen(false)}
            onCreated={fetchDrafts}
         />

         <OrderDetailDrawer
            order={selectedOrder}
            onClose={() => setSelectedOrder(null)}
            onOrderUpdated={(updated) => {
               setSelectedOrder(updated);
               fetchDrafts();
            }}
            onOpenNewOrder={(created) => {
               setSelectedOrder(created);
               fetchDrafts();
            }}
         />

         <OrderPrintModal
            isOpen={Boolean(printOrder)}
            orders={printOrder ? [printOrder] : []}
            initialType="invoice"
            onClose={() => setPrintOrder(null)}
         />
      </div>
   );
};

export default AdminDraftOrders;
