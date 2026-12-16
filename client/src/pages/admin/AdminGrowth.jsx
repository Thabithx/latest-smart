import React, { useEffect, useState } from 'react';
import { Activity, Play, Plus, Send, Sparkles } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ConfirmDialog,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { formatDate } from '../../utils/adminFormatters';

export default function AdminGrowth({ mode = 'marketing' }) {
   const [campaigns, setCampaigns] = useState([]);
   const [automations, setAutomations] = useState([]);
   const [segments, setSegments] = useState([]);
   const [loading, setLoading] = useState(true);
   const [campaignModal, setCampaignModal] = useState(false);
   const [autoModal, setAutoModal] = useState(false);
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [campForm, setCampForm] = useState({ name: '', channel: 'email', subject: '', message: '', segmentId: '' });
   const [autoForm, setAutoForm] = useState({ name: '', trigger: 'abandoned_checkout', condition: 'cartValue >= 5000', delayMinutes: 60, actionType: 'send_email', enabled: true });

   const loadAll = async () => {
      setLoading(true);
      try {
         const [cRes, aRes, sRes] = await Promise.all([
            api.get('/enterprise/campaigns'),
            api.get('/enterprise/automations'),
            api.get('/enterprise/segments')
         ]);
         setCampaigns(cRes.data?.data || []);
         setAutomations(aRes.data?.data || []);
         setSegments(sRes.data?.data || []);
      } catch (err) {
         console.error('Growth load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadAll(); }, [mode]);

   const handleCreateCampaign = async (e) => {
      e.preventDefault();
      try {
         await api.post('/enterprise/campaigns', { ...campForm, status: 'draft' });
         setCampaignModal(false);
         setCampForm({ name: '', channel: 'email', subject: '', message: '', segmentId: '' });
         loadAll();
      } catch (err) {
         alert('Save campaign failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleSendCampaign = async (id) => {
      try {
         const res = await api.post(`/enterprise/campaigns/${id}/send`);
         alert(res.data?.message || 'Campaign sent cleanly to consented contacts.');
         loadAll();
      } catch (err) {
         alert('Send failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleCreateAutomation = async (e) => {
      e.preventDefault();
      try {
         await api.post('/enterprise/automations', {
            name: autoForm.name,
            trigger: autoForm.trigger,
            conditions: autoForm.condition ? [autoForm.condition] : [],
            delayMinutes: Number(autoForm.delayMinutes || 0),
            actions: [{ type: autoForm.actionType, template: autoForm.name }],
            enabled: autoForm.enabled
         });
         setAutoModal(false);
         setAutoForm({ name: '', trigger: 'abandoned_checkout', condition: 'cartValue >= 5000', delayMinutes: 60, actionType: 'send_email', enabled: true });
         loadAll();
      } catch (err) {
         alert('Save automation failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handleTestAutomation = async (id) => {
      try {
         const res = await api.post(`/enterprise/automations/${id}/run`);
         alert(res.data?.data?.executions?.[0]?.summary || 'Dry-run executed cleanly.');
         loadAll();
      } catch (err) {
         alert('Run failed: ' + (err.response?.data?.message || err.message));
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title={mode === 'marketing' ? 'Marketing Campaigns' : 'Store Automations'}
            subtitle={mode === 'marketing' ? 'Target consented customer segments with drop announcements via Email, SMS, or WhatsApp.' : 'Automate abandoned cart recovery, VIP thank-you messages, low-stock alerts, and order confirmations.'}
            actions={(
               <button
                  type="button"
                  onClick={() => (mode === 'marketing' ? setCampaignModal(true) : setAutoModal(true))}
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5"
               >
                  <Plus size={14} /> {mode === 'marketing' ? 'Create Campaign' : 'Create Workflow'}
               </button>
            )}
         />

         {mode === 'marketing' ? (
            <>
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <ShopifyStatCard label="Campaigns Created" value={campaigns.length} icon={Sparkles} />
                  <ShopifyStatCard label="Dispatched Campaigns" value={campaigns.filter((c) => c.status === 'sent').length} />
                  <ShopifyStatCard label="Targeted Segments" value={segments.length} />
               </div>
               <ShopifyCard bodyClassName="p-0 overflow-hidden">
                  {loading ? <p className="p-6 text-xs text-[#616161]">Loading campaigns...</p> : campaigns.length === 0 ? <ShopifyEmptyState title="No marketing campaigns" /> : (
                     <div className="divide-y divide-[#F0F0F0]">
                        {campaigns.map((c) => (
                           <div key={c._id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                              <div>
                                 <div className="flex items-center gap-2">
                                    <p className="font-semibold text-[13.5px] text-[#1A1A1A]">{c.name}</p>
                                    <ShopifyBadge tone={c.status === 'sent' ? 'success' : 'neutral'}>{c.status}</ShopifyBadge>
                                    <ShopifyBadge tone="info">{String(c.channel || 'email').toUpperCase()}</ShopifyBadge>
                                 </div>
                                 <p className="text-[12px] text-[#616161] mt-0.5">{c.subject || c.message}</p>
                                 {c.metrics?.recipients > 0 && (
                                    <p className="text-[11px] text-[#0C5132] mt-1 font-medium">Delivered to {c.metrics.recipients} consented client(s)</p>
                                 )}
                              </div>
                              <div className="flex items-center gap-1.5">
                                 {c.status !== 'sent' && (
                                    <button type="button" onClick={() => handleSendCampaign(c._id)} className="px-3 py-1.5 rounded-lg bg-[#1A1A1A] text-white text-xs font-semibold inline-flex items-center gap-1">
                                       <Send size={12} /> Dispatch to Consented
                                    </button>
                                 )}
                                 <ActionDeleteButton onClick={() => setDeleteTarget({ kind: 'campaigns', item: c })} />
                              </div>
                           </div>
                        ))}
                     </div>
                  )}
               </ShopifyCard>
            </>
         ) : (
            <>
               <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <ShopifyStatCard label="Automation Workflows" value={automations.length} icon={Activity} />
                  <ShopifyStatCard label="Active Rules" value={automations.filter((a) => a.enabled).length} />
                  <ShopifyStatCard label="Logged Runs" value={automations.reduce((s, a) => s + (a.executions?.length || 0), 0)} />
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {automations.map((a) => (
                     <ShopifyCard
                        key={a._id}
                        title={a.name}
                        subtitle={`Trigger: ${a.trigger} · Delay: ${a.delayMinutes || 0}m`}
                        actions={(
                           <div className="flex items-center gap-1.5">
                              <button type="button" onClick={() => handleTestAutomation(a._id)} className="px-2.5 py-1 rounded bg-[#1A1A1A] text-white text-[11px] font-semibold inline-flex items-center gap-1">
                                 <Play size={11} /> Test Run
                              </button>
                              <ActionDeleteButton onClick={() => setDeleteTarget({ kind: 'automations', item: a })} />
                           </div>
                        )}
                     >
                        <div className="space-y-2 text-xs">
                           <div className="flex flex-wrap items-center gap-2">
                              <ShopifyBadge tone={a.enabled ? 'success' : 'neutral'}>{a.enabled ? 'Enabled' : 'Paused'}</ShopifyBadge>
                              {(a.conditions || []).map((cond, idx) => (
                                 <span key={idx} className="font-mono bg-[#F3F4F6] px-2 py-0.5 rounded">
                                    {cond && typeof cond === 'object' ? [cond.field, cond.operator, cond.value].filter((v) => v !== undefined && v !== '').join(' ') : String(cond)}
                                 </span>
                              ))}
                           </div>
                           {(a.executions || []).slice(0, 2).map((ex, i) => (
                              <p key={i} className="text-[11px] text-[#616161] bg-[#FAFAFA] p-2 rounded border border-[#EFEFEF]">
                                 {ex.summary} ({formatDate(ex.executedAt, true)})
                              </p>
                           ))}
                        </div>
                     </ShopifyCard>
                  ))}
               </div>
            </>
         )}

         <ShopifyModal open={campaignModal} onClose={() => setCampaignModal(false)} title="Create Marketing Campaign" footer={(
            <>
               <button type="button" onClick={() => setCampaignModal(false)} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={handleCreateCampaign} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold">Save Draft Campaign</button>
            </>
         )}>
            <div className="space-y-3">
               <div><label className="block text-xs font-medium mb-1">Campaign Name</label><input type="text" value={campForm.name} onChange={(e) => setCampForm({ ...campForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="Obsidian Capsule Drop" /></div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-xs font-medium mb-1">Channel</label>
                     <select value={campForm.channel} onChange={(e) => setCampForm({ ...campForm, channel: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="email">Email Blast</option>
                        <option value="whatsapp">WhatsApp Broadcast</option>
                        <option value="sms">SMS Campaign</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-xs font-medium mb-1">Customer Segment</label>
                     <select value={campForm.segmentId} onChange={(e) => setCampForm({ ...campForm, segmentId: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="">All Consented Buyers</option>
                        {segments.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                     </select>
                  </div>
               </div>
               <div><label className="block text-xs font-medium mb-1">Subject / Headline</label><input type="text" value={campForm.subject} onChange={(e) => setCampForm({ ...campForm, subject: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
               <div><label className="block text-xs font-medium mb-1">Message Copy</label><textarea rows={3} value={campForm.message} onChange={(e) => setCampForm({ ...campForm, message: e.target.value })} className="w-full p-2.5 border rounded-lg" /></div>
            </div>
         </ShopifyModal>

         <ShopifyModal open={autoModal} onClose={() => setAutoModal(false)} title="Build Automation Workflow" footer={(
            <>
               <button type="button" onClick={() => setAutoModal(false)} className="px-3.5 py-2 rounded-lg border text-xs">Cancel</button>
               <button type="button" onClick={handleCreateAutomation} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-xs font-semibold">Activate Automation</button>
            </>
         )}>
            <div className="space-y-3">
               <div><label className="block text-xs font-medium mb-1">Workflow Name</label><input type="text" value={autoForm.name} onChange={(e) => setAutoForm({ ...autoForm, name: e.target.value })} className="w-full px-3 py-2 border rounded-lg" placeholder="1-Hour Abandoned Cart Reminder" /></div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-xs font-medium mb-1">Trigger Event</label>
                     <select value={autoForm.trigger} onChange={(e) => setAutoForm({ ...autoForm, trigger: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="abandoned_checkout">Abandoned Checkout</option>
                        <option value="order_created">New Order Created</option>
                        <option value="order_delivered">Order Delivered</option>
                        <option value="low_stock">Variant Low Stock Alert</option>
                        <option value="vip_threshold">Customer Crossed LKR 25k Spend</option>
                     </select>
                  </div>
                  <div><label className="block text-xs font-medium mb-1">Delay (minutes)</label><input type="number" min={0} value={autoForm.delayMinutes} onChange={(e) => setAutoForm({ ...autoForm, delayMinutes: e.target.value })} className="w-full px-3 py-2 border rounded-lg" /></div>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div><label className="block text-xs font-medium mb-1">Condition Filter</label><input type="text" value={autoForm.condition} onChange={(e) => setAutoForm({ ...autoForm, condition: e.target.value })} className="w-full px-3 py-2 border rounded-lg font-mono" /></div>
                  <div>
                     <label className="block text-xs font-medium mb-1">Action Step</label>
                     <select value={autoForm.actionType} onChange={(e) => setAutoForm({ ...autoForm, actionType: e.target.value })} className="w-full px-3 py-2 border rounded-lg">
                        <option value="send_email">Send Email Notification</option>
                        <option value="send_whatsapp">Queue WhatsApp Alert</option>
                        <option value="notify_admin">Notify Staff Alert Center</option>
                        <option value="tag_customer">Auto-Tag Customer Profile</option>
                     </select>
                  </div>
               </div>
            </div>
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/${deleteTarget.kind}/${deleteTarget.item._id}`);
               setDeleteTarget(null);
               loadAll();
            }}
            title="Delete Record"
            message={`Remove "${deleteTarget?.item?.name}"?`}
         />
      </div>
   );
}
