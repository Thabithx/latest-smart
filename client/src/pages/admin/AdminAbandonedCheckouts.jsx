import React, { useEffect, useState } from 'react';
import { Copy, CheckCircle2, Mail, Plus, ShoppingCart } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ConfirmDialog,
   DataTableToolbar,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr } from '../../utils/adminFormatters';

export default function AdminAbandonedCheckouts() {
   const [rows, setRows] = useState([]);
   const [loading, setLoading] = useState(true);
   const [tab, setTab] = useState('all');
   const [search, setSearch] = useState('');
   const [viewing, setViewing] = useState(null);
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [copiedId, setCopiedId] = useState(null);

   const loadCheckouts = async () => {
      setLoading(true);
      try {
         const res = await api.get('/enterprise/abandoned-checkouts');
         setRows(res.data?.data || []);
      } catch (err) {
         console.error('Failed loading abandoned checkouts:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadCheckouts(); }, []);

   const updateCheckout = async (id, patch) => {
      try {
         const res = await api.put(`/enterprise/abandoned-checkouts/${id}`, patch);
         setRows((prev) => prev.map((r) => (r._id === id ? res.data.data : r)));
         if (viewing?._id === id) setViewing(res.data.data);
      } catch (err) {
         alert('Update failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleDelete = async () => {
      if (!deleteTarget) return;
      try {
         await api.delete(`/enterprise/abandoned-checkouts/${deleteTarget._id}`);
         setRows((prev) => prev.filter((r) => r._id !== deleteTarget._id));
         setDeleteTarget(null);
      } catch (err) {
         alert('Delete failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const copyLink = (row) => {
      const link = row.recoveryUrl || `${window.location.origin}/checkout?recover=${row._id}`;
      navigator.clipboard?.writeText(link);
      setCopiedId(row._id);
      setTimeout(() => setCopiedId(null), 1800);
   };

   const createSampleAbandoned = async () => {
      try {
         const res = await api.post('/enterprise/abandoned-checkouts', {
            customerName: 'Nadeesha Jayawardena',
            email: 'nadeesha.j@gmail.com',
            phone: '0775544332',
            cartValue: 9400,
            recoveryStatus: 'not_sent',
            marketingConsent: true,
            items: [{ name: 'Obsidian 320GSM Boxy Tee', qty: 1, size: 'L', price: 5800 }],
            recoveryUrl: `${window.location.origin}/checkout?recover=sample`
         });
         setRows((prev) => [res.data.data, ...prev]);
      } catch (err) {
         console.error(err);
      }
   };

   const filtered = rows.filter((r) => {
      if (tab === 'not_sent' && r.recoveryStatus !== 'not_sent') return false;
      if (tab === 'sent' && r.recoveryStatus !== 'sent') return false;
      if (tab === 'recovered' && r.recoveryStatus !== 'recovered') return false;
      const q = search.toLowerCase();
      return !q || (r.customerName || '').toLowerCase().includes(q) || (r.email || '').toLowerCase().includes(q) || (r.phone || '').includes(q);
   });

   const totalValue = rows.reduce((s, r) => s + Number(r.cartValue || 0), 0);
   const recoveredRows = rows.filter((r) => r.recoveryStatus === 'recovered');
   const recoveryRate = rows.length ? Math.round((recoveredRows.length / rows.length) * 100) : 0;

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Abandoned Checkouts"
            subtitle="Recover lost carts via email/WhatsApp reminders and track conversion performance."
            actions={(
               <button
                  type="button"
                  onClick={createSampleAbandoned}
                  className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-[12px] font-medium hover:bg-[#F5F5F5] inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Log Manual Abandoned Cart
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
            <ShopifyStatCard label="Total Abandoned Carts" value={rows.length} icon={ShoppingCart} />
            <ShopifyStatCard label="Abandoned Cart Value" value={formatLkr(totalValue)} />
            <ShopifyStatCard label="Recovered Orders" value={recoveredRows.length} subtext={formatLkr(recoveredRows.reduce((s, r) => s + Number(r.cartValue || 0), 0))} />
            <ShopifyStatCard label="Recovery Conversion Rate" value={`${recoveryRate}%`} delta={recoveryRate} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All Checkouts', count: rows.length },
                  { id: 'not_sent', label: 'Recovery Not Sent', count: rows.filter((r) => r.recoveryStatus === 'not_sent').length },
                  { id: 'sent', label: 'Email Sent', count: rows.filter((r) => r.recoveryStatus === 'sent').length },
                  { id: 'recovered', label: 'Recovered', count: recoveredRows.length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={search}
               onSearchChange={setSearch}
               searchPlaceholder="Search customer, email, or phone..."
               onRefresh={loadCheckouts}
               onExportCsv={() => downloadCsv(
                  'abandoned-checkouts.csv',
                  ['Customer', 'Email', 'Phone', 'Cart Value', 'Status', 'Consent', 'Date'],
                  filtered.map((r) => [r.customerName, r.email, r.phone, r.cartValue, r.recoveryStatus, r.marketingConsent ? 'Subscribed' : 'No', formatDate(r.createdAt)])
               )}
            />

            {loading ? (
               <p className="p-6 text-[12.5px] text-[#616161]">Loading checkouts...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No abandoned checkouts" description="Incomplete checkout sessions appear here automatically." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px] min-w-[820px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Customer</th>
                           <th className="px-3 py-3 font-medium">Items</th>
                           <th className="px-3 py-3 font-medium">Cart Value</th>
                           <th className="px-3 py-3 font-medium">Recovery Status</th>
                           <th className="px-3 py-3 font-medium">Consent</th>
                           <th className="px-3 py-3 font-medium">Date</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((row) => (
                           <tr key={row._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                 <button type="button" onClick={() => setViewing(row)} className="text-left font-semibold text-[#1A1A1A] hover:underline">
                                    {row.customerName || 'Guest Shopper'}
                                 </button>
                                 <p className="text-[11px] text-[#616161]">{row.email} {row.phone ? `· ${row.phone}` : ''}</p>
                              </td>
                              <td className="px-3 py-3 text-[#404040]">
                                 {(row.items || []).slice(0, 2).map((i) => `${i.name} (${i.qty || 1})`).join(', ') || '1 item'}
                              </td>
                              <td className="px-3 py-3 font-semibold text-[#1A1A1A]">{formatLkr(row.cartValue)}</td>
                              <td className="px-3 py-3">
                                 <ShopifyBadge tone={row.recoveryStatus === 'recovered' ? 'success' : row.recoveryStatus === 'sent' ? 'info' : 'warning'}>
                                    {row.recoveryStatus === 'recovered' ? 'Recovered' : row.recoveryStatus === 'sent' ? 'Email Sent' : 'Not Sent'}
                                 </ShopifyBadge>
                              </td>
                              <td className="px-3 py-3 text-[11.5px] text-[#616161]">
                                 {row.marketingConsent ? 'Subscribed' : 'Not subscribed'}
                              </td>
                              <td className="px-3 py-3 text-[#616161]">{formatDate(row.createdAt, true)}</td>
                              <td className="px-4 py-3">
                                 <div className="flex items-center justify-end gap-1.5">
                                    <button
                                       type="button"
                                       onClick={() => copyLink(row)}
                                       className="px-2 py-1 rounded border border-[#DCDCDC] text-[11px] font-medium hover:bg-[#F5F5F5] inline-flex items-center gap-1"
                                    >
                                       <Copy size={11} /> {copiedId === row._id ? 'Copied' : 'Link'}
                                    </button>
                                    {row.recoveryStatus !== 'recovered' && (
                                       <button
                                          type="button"
                                          onClick={() => updateCheckout(row._id, { recoveryStatus: 'sent' })}
                                          className="px-2 py-1 rounded bg-[#1A1A1A] text-white text-[11px] font-medium inline-flex items-center gap-1"
                                       >
                                          <Mail size={11} /> Remind
                                       </button>
                                    )}
                                    {row.recoveryStatus !== 'recovered' && (
                                       <button
                                          type="button"
                                          onClick={() => updateCheckout(row._id, { recoveryStatus: 'recovered' })}
                                          className="px-2 py-1 rounded bg-[#008060] text-white text-[11px] font-medium inline-flex items-center gap-1"
                                       >
                                          <CheckCircle2 size={11} /> Recovered
                                       </button>
                                    )}
                                    <ActionDeleteButton onClick={() => setDeleteTarget(row)} />
                                 </div>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         <ShopifyModal
            open={Boolean(viewing)}
            onClose={() => setViewing(null)}
            title={`Abandoned Checkout · ${viewing?.customerName || 'Shopper'}`}
            footer={(
               <button type="button" onClick={() => setViewing(null)} className="px-4 py-2 rounded-lg bg-[#1A1A1A] text-white text-[12px] font-semibold">
                  Close
               </button>
            )}
         >
            {viewing && (
               <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3 text-[12px]">
                     <div><span className="text-[#616161]">Email:</span> <strong>{viewing.email}</strong></div>
                     <div><span className="text-[#616161]">Phone:</span> <strong>{viewing.phone || '—'}</strong></div>
                     <div><span className="text-[#616161]">Cart Total:</span> <strong>{formatLkr(viewing.cartValue)}</strong></div>
                     <div><span className="text-[#616161]">Status:</span> <strong>{viewing.recoveryStatus}</strong></div>
                  </div>
                  <div className="border-t pt-3 space-y-1.5">
                     <p className="text-[12px] font-semibold">Cart Contents</p>
                     {(viewing.items || []).map((it, idx) => (
                        <div key={idx} className="flex justify-between text-[12px] bg-[#F7F7F7] px-3 py-2 rounded-lg">
                           <span>{it.name} ({it.size || 'One Size'}) × {it.qty || 1}</span>
                           <span className="font-semibold">{formatLkr((it.price || 0) * (it.qty || 1))}</span>
                        </div>
                     ))}
                  </div>
               </div>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={handleDelete}
            title="Delete Abandoned Checkout"
            message={`Remove abandoned checkout for ${deleteTarget?.customerName || deleteTarget?.email}?`}
            confirmText="Delete Record"
         />
      </div>
   );
}
