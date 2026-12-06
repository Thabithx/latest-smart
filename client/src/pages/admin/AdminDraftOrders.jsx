import React, { useEffect, useState } from 'react';
import { CheckCircle2, Copy, Edit3, Plus, Printer, Send } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { CreateOrderModal, OrderDetailDrawer } from './AdminOrders';
import OrderPrintModal from '../../components/admin/OrderPrintDocuments';
import {
   ActionDeleteButton,
   ConfirmDialog,
   DataTableToolbar,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyPageHeader
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr } from '../../utils/adminFormatters';

export default function AdminDraftOrders() {
   const [drafts, setDrafts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [tab, setTab] = useState('all');
   const [createOpen, setCreateOpen] = useState(false);
   const [selectedOrder, setSelectedOrder] = useState(null);
   const [printOrder, setPrintOrder] = useState(null);
   const [deleteTarget, setDeleteTarget] = useState(null);
   const { token } = useAuth();

   const fetchDrafts = async () => {
      setLoading(true);
      try {
         const res = await api.get('/orders?status=draft&limit=300');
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

   const handleDuplicate = async (e, draft) => {
      e.stopPropagation();
      try {
         const res = await api.post(`/orders/${draft._id}/duplicate`);
         if (res.data?.data) setDrafts((prev) => [res.data.data, ...prev]);
      } catch (err) {
         alert('Duplicate failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleArchive = async (e, draft) => {
      e.stopPropagation();
      try {
         await api.put(`/orders/${draft._id}/archive`, { archived: !draft.isArchived });
         fetchDrafts();
      } catch (err) {
         console.error(err);
      }
   };

   const filtered = drafts.filter((o) => {
      if (tab === 'invoice_sent' && !o.invoiceSentAt) return false;
      if (tab === 'open' && o.invoiceSentAt) return false;
      const q = searchTerm.toLowerCase();
      return (
         !q ||
         (o.orderNumber || '').toLowerCase().includes(q) ||
         (o.email || '').toLowerCase().includes(q) ||
         `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase().includes(q)
      );
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Draft Orders"
            subtitle="Create custom orders, send payment invoices, edit line items, and convert drafts to active orders."
            backTo="/admin/orders"
            actions={(
               <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Create draft order
               </button>
            )}
         />

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All Drafts', count: drafts.length },
                  { id: 'open', label: 'Open Drafts', count: drafts.filter((d) => !d.invoiceSentAt).length },
                  { id: 'invoice_sent', label: 'Invoice Sent', count: drafts.filter((d) => Boolean(d.invoiceSentAt)).length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={searchTerm}
               onSearchChange={setSearchTerm}
               searchPlaceholder="Filter drafts by #, customer, or email..."
               onRefresh={fetchDrafts}
               onExportCsv={() => downloadCsv(
                  'draft-orders.csv',
                  ['Draft #', 'Date', 'Customer', 'Email', 'Invoice Sent', 'Total'],
                  filtered.map((d) => [
                     d.orderNumber,
                     formatDate(d.createdAt),
                     `${d.shippingAddress?.firstName || ''} ${d.shippingAddress?.lastName || ''}`.trim(),
                     d.email,
                     d.invoiceSentAt ? 'Yes' : 'No',
                     d.totalPrice
                  ])
               )}
            />

            {loading ? (
               <div className="p-10 text-center text-xs text-[#616161]">Loading draft orders...</div>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No draft orders" description="Create a manual invoice or walk-in draft to send payment requests." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[820px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Draft</th>
                           <th className="px-3 py-3 font-medium">Date</th>
                           <th className="px-3 py-3 font-medium">Customer</th>
                           <th className="px-3 py-3 font-medium">Invoice Status</th>
                           <th className="px-3 py-3 font-medium text-right">Total</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((draft) => (
                           <tr key={draft._id} onClick={() => setSelectedOrder(draft)} className="hover:bg-[#FAFAFA] cursor-pointer">
                              <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{draft.orderNumber}</td>
                              <td className="px-3 py-3 text-[#616161]">{formatDate(draft.createdAt, true)}</td>
                              <td className="px-3 py-3">
                                 <p className="font-medium text-[#1A1A1A]">{draft.shippingAddress?.firstName} {draft.shippingAddress?.lastName}</p>
                                 <p className="text-[11px] text-[#616161]">{draft.email}</p>
                              </td>
                              <td className="px-3 py-3">
                                 <ShopifyBadge tone={draft.invoiceSentAt ? 'info' : 'neutral'}>
                                    {draft.invoiceSentAt ? 'Invoice sent' : 'Open'}
                                 </ShopifyBadge>
                              </td>
                              <td className="px-3 py-3 text-right font-semibold text-[#1A1A1A]">{formatLkr(draft.totalPrice)}</td>
                              <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                 <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => setSelectedOrder(draft)} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px] font-medium inline-flex items-center gap-1">
                                       <Edit3 size={11} /> Edit
                                    </button>
                                    <button type="button" onClick={(e) => handleSendInvoice(e, draft)} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px] font-medium inline-flex items-center gap-1">
                                       <Send size={11} /> Invoice
                                    </button>
                                    <button type="button" onClick={(e) => handleConvertToPaid(e, draft._id)} className="px-2 py-1 rounded bg-[#008060] hover:bg-[#006E52] text-white text-[11px] font-medium inline-flex items-center gap-1">
                                       <CheckCircle2 size={11} /> Convert
                                    </button>
                                    <button type="button" onClick={(e) => handleDuplicate(e, draft)} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]" title="Duplicate">
                                       <Copy size={12} />
                                    </button>
                                    <button type="button" onClick={() => setPrintOrder(draft)} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]" title="Print Quote">
                                       <Printer size={12} />
                                    </button>
                                    <button type="button" onClick={(e) => handleArchive(e, draft)} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px]">
                                       {draft.isArchived ? 'Unarchive' : 'Archive'}
                                    </button>
                                    <ActionDeleteButton onClick={() => setDeleteTarget(draft)} />
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         <CreateOrderModal
            isOpen={createOpen}
            onClose={() => setCreateOpen(false)}
            defaultDraft
            onCreated={() => fetchDrafts()}
         />

         {selectedOrder && (
            <OrderDetailDrawer
               order={selectedOrder}
               onClose={() => setSelectedOrder(null)}
               onUpdated={(upd) => {
                  if (upd && upd.status !== 'draft') {
                     setDrafts((prev) => prev.filter((d) => d._id !== upd._id));
                     setSelectedOrder(null);
                  } else if (upd) {
                     setDrafts((prev) => prev.map((d) => (d._id === upd._id ? upd : d)));
                     setSelectedOrder(upd);
                  }
               }}
            />
         )}

         {printOrder && (
            <OrderPrintModal order={printOrder} initialDoc="invoice" onClose={() => setPrintOrder(null)} />
         )}

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/orders/${deleteTarget._id}`);
               setDrafts((prev) => prev.filter((d) => d._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Draft Order"
            message={`Permanently delete draft ${deleteTarget?.orderNumber}?`}
            confirmText="Delete Draft"
         />
      </div>
   );
}
