import React, { useEffect, useState } from 'react';
import { Award, Ban, CheckCircle2, Plus } from 'lucide-react';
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

export default function AdminGiftCards() {
   const [cards, setCards] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [tab, setTab] = useState('all');
   const [modalOpen, setModalOpen] = useState(false);
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [form, setForm] = useState({
      code: '',
      initialBalance: 5000,
      recipientName: '',
      recipientEmail: '',
      expiresAt: '',
      note: ''
   });

   const loadCards = async () => {
      setLoading(true);
      try {
         const res = await api.get('/enterprise/gift-cards');
         setCards(res.data?.data || []);
      } catch (err) {
         console.error('Gift cards load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadCards(); }, []);

   const generateCode = () => {
      const rand = Math.random().toString(36).substring(2, 6).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
      setForm((prev) => ({ ...prev, code: `LSGC-${rand}` }));
   };

   const handleCreate = async (e) => {
      e.preventDefault();
      try {
         const code = form.code.trim() || `LSGC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
         const res = await api.post('/enterprise/gift-cards', {
            ...form,
            code,
            initialBalance: Number(form.initialBalance || 0),
            currentBalance: Number(form.initialBalance || 0),
            status: 'active'
         });
         setCards((prev) => [res.data.data, ...prev]);
         setModalOpen(false);
         setForm({ code: '', initialBalance: 5000, recipientName: '', recipientEmail: '', expiresAt: '', note: '' });
      } catch (err) {
         alert('Failed creating gift card: ' + (err.response?.data?.message || err.message));
      }
   };

   const toggleStatus = async (card) => {
      const next = card.status === 'active' ? 'disabled' : 'active';
      try {
         const res = await api.put(`/enterprise/gift-cards/${card._id}`, { status: next });
         setCards((prev) => prev.map((c) => (c._id === card._id ? res.data.data : c)));
      } catch (err) {
         console.error(err);
      }
   };

   const adjustBalance = async (card) => {
      const raw = window.prompt(`New remaining balance for ${card.code} (LKR):`, String(card.currentBalance ?? card.initialBalance));
      if (raw === null) return;
      const val = Math.max(0, Number(raw) || 0);
      try {
         const res = await api.put(`/enterprise/gift-cards/${card._id}`, { currentBalance: val });
         setCards((prev) => prev.map((c) => (c._id === card._id ? res.data.data : c)));
      } catch (err) {
         console.error(err);
      }
   };

   const filtered = cards.filter((c) => {
      if (tab !== 'all' && c.status !== tab) return false;
      const q = search.toLowerCase();
      return !q || (c.code || '').toLowerCase().includes(q) || (c.recipientName || '').toLowerCase().includes(q) || (c.recipientEmail || '').toLowerCase().includes(q);
   });

   const totalIssued = cards.reduce((s, c) => s + Number(c.initialBalance || 0), 0);
   const totalRemaining = cards.filter((c) => c.status === 'active').reduce((s, c) => s + Number(c.currentBalance || 0), 0);

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Gift Cards"
            subtitle="Issue store gift cards, manage customer balances, and track active liability."
            actions={(
               <button
                  type="button"
                  onClick={() => { generateCode(); setModalOpen(true); }}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> Issue Gift Card
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Total Cards Issued" value={cards.length} icon={Award} />
            <ShopifyStatCard label="Total Face Value Issued" value={formatLkr(totalIssued)} />
            <ShopifyStatCard label="Active Unredeemed Liability" value={formatLkr(totalRemaining)} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All Cards', count: cards.length },
                  { id: 'active', label: 'Active', count: cards.filter((c) => c.status === 'active').length },
                  { id: 'disabled', label: 'Disabled', count: cards.filter((c) => c.status === 'disabled').length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={search}
               onSearchChange={setSearch}
               searchPlaceholder="Search card code or recipient..."
               onExportCsv={() => downloadCsv(
                  'gift-cards.csv',
                  ['Code', 'Recipient', 'Email', 'Initial', 'Remaining', 'Status', 'Expires'],
                  filtered.map((c) => [c.code, c.recipientName, c.recipientEmail, c.initialBalance, c.currentBalance, c.status, c.expiresAt || 'Never'])
               )}
            />

            {loading ? (
               <p className="p-6 text-[12.5px] text-[#616161]">Loading gift cards...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No gift cards" description="Issue your first Latest Smart store gift card." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px] min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Gift Card Code</th>
                           <th className="px-3 py-3 font-medium">Recipient</th>
                           <th className="px-3 py-3 font-medium">Status</th>
                           <th className="px-3 py-3 font-medium">Initial Value</th>
                           <th className="px-3 py-3 font-medium">Remaining Balance</th>
                           <th className="px-3 py-3 font-medium">Expires</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((card) => (
                           <tr key={card._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3 font-mono font-semibold text-[#1A1A1A]">{card.code}</td>
                              <td className="px-3 py-3">
                                 <p className="font-medium text-[#1A1A1A]">{card.recipientName || 'Unassigned'}</p>
                                 <p className="text-[11px] text-[#616161]">{card.recipientEmail || 'No email'}</p>
                              </td>
                              <td className="px-3 py-3">
                                 <ShopifyBadge tone={card.status === 'active' ? 'success' : 'critical'}>{card.status}</ShopifyBadge>
                              </td>
                              <td className="px-3 py-3 text-[#616161]">{formatLkr(card.initialBalance)}</td>
                              <td className="px-3 py-3 font-bold text-[#1A1A1A]">{formatLkr(card.currentBalance)}</td>
                              <td className="px-3 py-3 text-[#616161]">{card.expiresAt ? formatDate(card.expiresAt) : 'No expiry'}</td>
                              <td className="px-4 py-3">
                                 <div className="flex items-center justify-end gap-1.5">
                                    <button type="button" onClick={() => adjustBalance(card)} className="px-2 py-1 rounded border border-[#DCDCDC] text-[11px] font-medium hover:bg-[#F5F5F5]">
                                       Adjust Balance
                                    </button>
                                    <button
                                       type="button"
                                       onClick={() => toggleStatus(card)}
                                       className="px-2 py-1 rounded border border-[#DCDCDC] text-[11px] font-medium inline-flex items-center gap-1 hover:bg-[#F5F5F5]"
                                    >
                                       {card.status === 'active' ? <><Ban size={11} /> Disable</> : <><CheckCircle2 size={11} /> Activate</>}
                                    </button>
                                    <ActionDeleteButton onClick={() => setDeleteTarget(card)} />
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
            open={modalOpen}
            onClose={() => setModalOpen(false)}
            title="Issue New Gift Card"
            footer={(
               <>
                  <button type="button" onClick={() => setModalOpen(false)} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12.5px]">Cancel</button>
                  <button type="button" onClick={handleCreate} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12.5px] font-semibold">Issue Card</button>
               </>
            )}
         >
            <form onSubmit={handleCreate} className="space-y-3.5">
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Card Code</label>
                     <input type="text" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg font-mono text-[12.5px]" required />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Initial Balance (LKR)</label>
                     <input type="number" min={500} value={form.initialBalance} onChange={(e) => setForm({ ...form, initialBalance: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" required />
                  </div>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Recipient Name</label>
                     <input type="text" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Recipient Email</label>
                     <input type="email" value={form.recipientEmail} onChange={(e) => setForm({ ...form, recipientEmail: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Expiry Date (Optional)</label>
                  <input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Staff Note</label>
                  <input type="text" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" placeholder="VIP credit, birthday voucher, etc." />
               </div>
            </form>
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/gift-cards/${deleteTarget._id}`);
               setCards((prev) => prev.filter((c) => c._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Gift Card"
            message={`Permanently delete gift card ${deleteTarget?.code}?`}
            confirmText="Delete Card"
         />
      </div>
   );
}
