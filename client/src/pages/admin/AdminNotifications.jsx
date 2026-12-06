import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck, Edit3, Mail, MessageSquare, RotateCcw, Save } from 'lucide-react';
import api from '../../services/api';
import {
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader
} from '../../components/admin/EnterprisePrimitives';
import { formatDate } from '../../utils/adminFormatters';

export default function AdminNotifications() {
   const [tab, setTab] = useState('feed');
   const [filter, setFilter] = useState('all');
   const [notifications, setNotifications] = useState([]);
   const [templates, setTemplates] = useState([]);
   const [loading, setLoading] = useState(true);
   const [editingTpl, setEditingTpl] = useState(null);
   const [saving, setSaving] = useState(false);

   const loadData = async () => {
      setLoading(true);
      try {
         const [nRes, tRes] = await Promise.all([
            api.get('/notifications'),
            api.get('/enterprise/notification-templates').catch(() => ({ data: { data: [] } }))
         ]);
         setNotifications(nRes.data?.data || []);
         setTemplates(tRes.data?.data || []);
      } catch (err) {
         console.error('Notifications load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      loadData();
   }, []);

   const markRead = async (id) => {
      try {
         await api.put(`/notifications/${id}/read`);
         setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      } catch (err) {
         console.error(err);
      }
   };

   const markAllRead = async () => {
      try {
         await api.put('/notifications/read-all');
         setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      } catch (err) {
         console.error(err);
      }
   };

   const handleSaveTemplate = async (e) => {
      e.preventDefault();
      if (!editingTpl) return;
      setSaving(true);
      try {
         const res = await api.put(`/enterprise/notification-templates/${editingTpl._id}`, editingTpl);
         const updated = res.data?.data;
         setTemplates((prev) => prev.map((t) => (t._id === editingTpl._id ? updated : t)));
         setEditingTpl(null);
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSaving(false);
      }
   };

   const filtered = notifications.filter((n) => {
      if (filter === 'unread') return !n.isRead;
      if (filter === 'orders') return String(n.type || '').includes('order');
      if (filter === 'stock') return String(n.type || '').includes('stock');
      if (filter === 'returns') return String(n.type || '').includes('return');
      return true;
   });

   const previewBody = (tpl) => {
      if (!tpl?.body) return '';
      return tpl.body
         .replace(/\{\{customerName\}\}/g, 'Kaveesha Perera')
         .replace(/\{\{orderNumber\}\}/g, '#LS-1005')
         .replace(/\{\{trackingNumber\}\}/g, 'FD-893210')
         .replace(/\{\{total\}\}/g, 'LKR 10,700');
   };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Notifications"
            subtitle="Monitor real-time store alerts and customize customer transactional messages."
            actions={(
               <>
                  <button
                     type="button"
                     onClick={() => setTab(tab === 'feed' ? 'templates' : 'feed')}
                     className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-[12.5px] font-medium text-[#1A1A1A] hover:bg-[#F5F5F5]"
                  >
                     {tab === 'feed' ? 'Manage Templates' : 'Back to Feed'}
                  </button>
                  {tab === 'feed' && (
                     <button
                        type="button"
                        onClick={markAllRead}
                        className="px-3.5 py-1.5 rounded-lg bg-[#1A1A1A] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 hover:bg-[#333333]"
                     >
                        <CheckCheck size={14} /> Mark all read
                     </button>
                  )}
               </>
            )}
         />

         <div className="flex items-center gap-2 border-b border-[#E3E3E3]">
            {[
               { id: 'feed', label: `Alert Feed (${notifications.filter((n) => !n.isRead).length} unread)` },
               { id: 'templates', label: `Email, SMS & WhatsApp Templates (${templates.length})` }
            ].map((t) => (
               <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors ${
                     tab === t.id ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold' : 'border-transparent text-[#616161] hover:text-[#1A1A1A]'
                  }`}
               >
                  {t.label}
               </button>
            ))}
         </div>

         {tab === 'feed' && (
            <ShopifyCard
               bodyClassName="p-0"
               title="Activity & System Alerts"
               actions={(
                  <div className="flex flex-wrap gap-1.5">
                     {['all', 'unread', 'orders', 'stock', 'returns'].map((f) => (
                        <button
                           key={f}
                           type="button"
                           onClick={() => setFilter(f)}
                           className={`px-2.5 py-1 rounded-full text-[11.5px] font-medium capitalize ${
                              filter === f ? 'bg-[#1A1A1A] text-white' : 'bg-[#F3F4F6] text-[#4B5563] hover:bg-[#E5E7EB]'
                           }`}
                        >
                           {f}
                        </button>
                     ))}
                  </div>
               )}
            >
               {loading ? (
                  <p className="p-6 text-[12.5px] text-[#616161]">Loading alerts...</p>
               ) : filtered.length === 0 ? (
                  <ShopifyEmptyState title="All caught up" description="No unread alerts match your current filter." />
               ) : (
                  <div className="divide-y divide-[#EFEFEF]">
                     {filtered.map((n) => (
                        <div
                           key={n._id}
                           className={`px-5 py-3.5 flex items-start justify-between gap-4 transition-colors ${!n.isRead ? 'bg-[#F8FAFC]' : 'bg-white'}`}
                        >
                           <div className="flex items-start gap-3">
                              <div className={`mt-0.5 p-2 rounded-lg ${!n.isRead ? 'bg-[#1A1A1A] text-white' : 'bg-[#F3F4F6] text-[#616161]'}`}>
                                 <Bell size={14} />
                              </div>
                              <div>
                                 <div className="flex items-center gap-2">
                                    <p className="text-[13px] font-semibold text-[#1A1A1A]">{n.title || 'Store Event'}</p>
                                    {!n.isRead && <ShopifyBadge tone="info">Unread</ShopifyBadge>}
                                    <span className="text-[11px] text-[#737373]">{formatDate(n.createdAt, true)}</span>
                                 </div>
                                 <p className="text-[12.5px] text-[#4B5563] mt-0.5">{n.message}</p>
                              </div>
                           </div>
                           {!n.isRead && (
                              <button
                                 type="button"
                                 onClick={() => markRead(n._id)}
                                 className="px-2.5 py-1 text-[11.5px] font-medium border border-[#DCDCDC] rounded-lg hover:bg-[#F3F4F6] shrink-0"
                              >
                                 Mark read
                              </button>
                           )}
                        </div>
                     ))}
                  </div>
               )}
            </ShopifyCard>
         )}

         {tab === 'templates' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {templates.map((tpl) => (
                  <ShopifyCard
                     key={tpl._id}
                     title={tpl.name}
                     subtitle={`Channel: ${tpl.channel?.toUpperCase() || 'EMAIL'} · Event: ${tpl.eventKey}`}
                     actions={(
                        <button
                           type="button"
                           onClick={() => setEditingTpl({ ...tpl })}
                           className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] text-[12px] font-medium hover:bg-[#F5F5F5] inline-flex items-center gap-1"
                        >
                           <Edit3 size={12} /> Customize
                        </button>
                     )}
                  >
                     <div className="space-y-2 text-[12.5px]">
                        <div className="flex items-center justify-between">
                           <span className="text-[#616161]">Subject / Header</span>
                           <ShopifyBadge tone={tpl.enabled !== false ? 'success' : 'neutral'}>
                              {tpl.enabled !== false ? 'Active' : 'Disabled'}
                           </ShopifyBadge>
                        </div>
                        <p className="font-medium text-[#1A1A1A] bg-[#F7F7F7] px-3 py-2 rounded-lg border border-[#EAEAEA]">
                           {tpl.subject || 'Transactional SMS / WhatsApp'}
                        </p>
                        <p className="text-[12px] text-[#4B5563] whitespace-pre-wrap bg-[#FAFAFA] p-3 rounded-lg border border-[#EFEFEF]">
                           {previewBody(tpl)}
                        </p>
                     </div>
                  </ShopifyCard>
               ))}
            </div>
         )}

         <ShopifyModal
            open={Boolean(editingTpl)}
            onClose={() => setEditingTpl(null)}
            title={`Edit Template · ${editingTpl?.name || ''}`}
            subtitle="Supports variables: {{customerName}}, {{orderNumber}}, {{trackingNumber}}, {{total}}"
            maxWidth="max-w-2xl"
            footer={(
               <>
                  <button
                     type="button"
                     onClick={() => setEditingTpl((prev) => ({
                        ...prev,
                        body: prev.defaultBody || prev.body
                     }))}
                     className="mr-auto px-3 py-1.5 rounded-lg border border-[#DCDCDC] text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#F5F5F5]"
                  >
                     <RotateCcw size={13} /> Reset wording
                  </button>
                  <button
                     type="button"
                     onClick={() => setEditingTpl(null)}
                     className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12.5px] font-medium"
                  >
                     Cancel
                  </button>
                  <button
                     type="button"
                     disabled={saving}
                     onClick={handleSaveTemplate}
                     className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5"
                  >
                     <Save size={14} /> {saving ? 'Saving...' : 'Save Template'}
                  </button>
               </>
            )}
         >
            {editingTpl && (
               <form onSubmit={handleSaveTemplate} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium text-[#404040] mb-1">Channel</label>
                        <select
                           value={editingTpl.channel || 'email'}
                           onChange={(e) => setEditingTpl({ ...editingTpl, channel: e.target.value })}
                           className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]"
                        >
                           <option value="email">Email (SMTP / Resend)</option>
                           <option value="sms">SMS Alert</option>
                           <option value="whatsapp">WhatsApp</option>
                        </select>
                     </div>
                     <div className="flex items-end pb-1">
                        <label className="inline-flex items-center gap-2 cursor-pointer text-[12.5px] font-medium">
                           <input
                              type="checkbox"
                              checked={editingTpl.enabled !== false}
                              onChange={(e) => setEditingTpl({ ...editingTpl, enabled: e.target.checked })}
                           />
                           Enable automatic dispatch
                        </label>
                     </div>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium text-[#404040] mb-1">Email Subject Line</label>
                     <input
                        type="text"
                        value={editingTpl.subject || ''}
                        onChange={(e) => setEditingTpl({ ...editingTpl, subject: e.target.value })}
                        className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]"
                     />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium text-[#404040] mb-1">Message Body</label>
                     <textarea
                        rows={5}
                        value={editingTpl.body || ''}
                        onChange={(e) => setEditingTpl({ ...editingTpl, body: e.target.value })}
                        className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px] font-mono"
                     />
                  </div>
                  <div className="p-3 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5]">
                     <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#616161] mb-1">
                        {editingTpl.channel === 'email' ? <Mail size={12} /> : <MessageSquare size={12} />} Live Rendered Preview
                     </div>
                     <p className="text-[12.5px] text-[#1A1A1A] whitespace-pre-wrap">{previewBody(editingTpl)}</p>
                  </div>
               </form>
            )}
         </ShopifyModal>
      </div>
   );
}
