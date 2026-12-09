import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bell, CreditCard, Globe, Package, Plus, Receipt, Save, Shield, ShoppingCart, Sparkles, Store, Truck, Users, Warehouse } from 'lucide-react';
import api from '../../services/api';
import { ActionDeleteButton, ShopifyBadge, ShopifyCard, ShopifyPageHeader } from '../../components/admin/EnterprisePrimitives';

const SETTINGS_SECTIONS = [
   { id: 'store', label: 'Store Details', icon: Store },
   { id: 'products', label: 'Products', icon: Package },
   { id: 'inventory', label: 'Inventory', icon: Warehouse },
   { id: 'checkout', label: 'Checkout', icon: ShoppingCart },
   { id: 'payments', label: 'Payments', icon: CreditCard },
   { id: 'shipping', label: 'Shipping & Delivery', icon: Truck },
   { id: 'taxes', label: 'Taxes', icon: Receipt },
   { id: 'accounts', label: 'Customer Accounts', icon: Users },
   { id: 'notifications', label: 'Notifications', icon: Bell },
   { id: 'markets', label: 'Markets', icon: Globe },
   { id: 'integrations', label: 'Integrations', icon: Sparkles },
   { id: 'security', label: 'Security', icon: Shield }
];

export default function AdminSettings() {
   const { section = 'store' } = useParams();
   const [settings, setSettings] = useState({});
   const [shippingRules, setShippingRules] = useState([]);
   const [newRule, setNewRule] = useState({ name: '', zone: 'All Island', conditionType: 'flat', rate: 450, freeThreshold: 10000 });
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);

   const loadAll = async () => {
      setLoading(true);
      try {
         const [sRes, rRes] = await Promise.all([
            api.get('/settings'),
            api.get('/enterprise/shipping-rules').catch(() => ({ data: { data: [] } }))
         ]);
         setSettings(sRes.data?.data || {});
         setShippingRules(rRes.data?.data || []);
      } catch (err) {
         console.error('Settings load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadAll(); }, []);

   const saveSettings = async (e) => {
      if (e) e.preventDefault();
      setSaving(true);
      try {
         await api.put('/settings', settings);
         alert('Settings saved persistently.');
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSaving(false);
      }
   };

   const addShippingRule = async (e) => {
      e.preventDefault();
      try {
         const res = await api.post('/enterprise/shipping-rules', {
            ...newRule,
            rate: Number(newRule.rate || 0),
            freeThreshold: Number(newRule.freeThreshold || 0),
            active: true
         });
         setShippingRules((p) => [res.data.data, ...p]);
         setNewRule({ name: '', zone: 'Colombo Metro', conditionType: 'flat', rate: 350, freeThreshold: 10000 });
      } catch (err) {
         alert('Add shipping rule failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const updateField = (key, value) => setSettings((p) => ({ ...p, [key]: value }));

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Settings"
            subtitle="Configure store identity, checkout policies, shipping rates, tax rules, integrations, and security."
            actions={(
               <button type="button" disabled={saving} onClick={saveSettings} className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50">
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Settings'}
               </button>
            )}
         />

         <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Settings Sub-Navigation */}
            <div className="lg:col-span-3 space-y-1">
               {SETTINGS_SECTIONS.map((s) => {
                  const Icon = s.icon;
                  const active = section === s.id;
                  return (
                     <Link
                        key={s.id}
                        to={`/admin/settings/${s.id}`}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                           active ? 'bg-white text-[#1A1A1A] font-semibold shadow-sm border border-[#E3E3E3]' : 'text-[#525252] hover:bg-[#E5E5E5]'
                        }`}
                     >
                        <Icon size={14} />
                        <span>{s.label}</span>
                     </Link>
                  );
               })}
            </div>

            {/* Right Settings Form Panel */}
            <div className="lg:col-span-9 space-y-4">
               {loading ? <ShopifyCard><p className="text-xs text-[#616161]">Loading settings...</p></ShopifyCard> : (
                  <>
                     {section === 'store' && (
                        <ShopifyCard title="Store Details & Showroom Contact">
                           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                              <div><label className="block font-medium mb-1">Store Display Name</label><input value={settings.storeName || ''} onChange={(e) => updateField('storeName', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <div><label className="block font-medium mb-1">Contact Email</label><input value={settings.contactEmail || ''} onChange={(e) => updateField('contactEmail', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <div><label className="block font-medium mb-1">Support Phone / WhatsApp</label><input value={settings.supportPhone || ''} onChange={(e) => updateField('supportPhone', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <div><label className="block font-medium mb-1">Currency Code</label><input value={settings.currency || 'LKR'} onChange={(e) => updateField('currency', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <div className="sm:col-span-2"><label className="block font-medium mb-1">Flagship Showroom Address</label><input value={settings.storeAddress || ''} onChange={(e) => updateField('storeAddress', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <div className="sm:col-span-2"><label className="block font-medium mb-1">Top Announcement Banner Text</label><input value={settings.announcementBarText || ''} onChange={(e) => updateField('announcementBarText', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'products' && (
                        <ShopifyCard title="Catalogue & Product Defaults">
                           <div className="space-y-3 text-xs">
                              <div className="grid grid-cols-2 gap-4">
                                 <div><label className="block font-medium mb-1">Default Vendor</label><input value={settings.defaultVendor || 'Latest Smart'} onChange={(e) => updateField('defaultVendor', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                                 <div><label className="block font-medium mb-1">Default Weight Unit</label><input value={settings.weightUnit || 'kg'} onChange={(e) => updateField('weightUnit', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              </div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.autoGenerateSku !== false} onChange={(e) => updateField('autoGenerateSku', e.target.checked)} /> Auto-generate SKU &amp; variant combinations on product creation</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'inventory' && (
                        <ShopifyCard title="Inventory & Stock Reservation Rules">
                           <div className="space-y-3 text-xs">
                              <div><label className="block font-medium mb-1">Low-Stock Alert Threshold</label><input type="number" min={1} value={settings.lowStockThreshold ?? 5} onChange={(e) => updateField('lowStockThreshold', Number(e.target.value))} className="w-40 px-3 py-2 border rounded-lg" /></div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.reserveOnOrderCreate !== false} onChange={(e) => updateField('reserveOnOrderCreate', e.target.checked)} /> Reserve variant stock immediately on COD &amp; pending orders</label>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.blockOverselling !== false} onChange={(e) => updateField('blockOverselling', e.target.checked)} /> Prevent checkout if variant stock falls below requested quantity</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'checkout' && (
                        <ShopifyCard title="Checkout Rules & Order Formatting">
                           <div className="space-y-3 text-xs">
                              <div className="grid grid-cols-2 gap-4">
                                 <div><label className="block font-medium mb-1">Free Express Shipping Above (LKR)</label><input type="number" value={settings.freeShippingThreshold ?? 10000} onChange={(e) => updateField('freeShippingThreshold', Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
                                 <div><label className="block font-medium mb-1">Standard Islandwide Delivery Fee (LKR)</label><input type="number" value={settings.standardShippingFee ?? 450} onChange={(e) => updateField('standardShippingFee', Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
                              </div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.allowGuestCheckout !== false} onChange={(e) => updateField('allowGuestCheckout', e.target.checked)} /> Enable frictionless guest checkout</label>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.requireSecondPhoneForFadar === true} onChange={(e) => updateField('requireSecondPhoneForFadar', e.target.checked)} /> Request secondary phone number at checkout</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'payments' && (
                        <ShopifyCard title="Payment Providers (PayHere, Koko, COD)">
                           <div className="space-y-3 text-xs">
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.codEnabled !== false} onChange={(e) => updateField('codEnabled', e.target.checked)} /> Cash on Delivery (COD — Fadar Express Collection)</label>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.payhereEnabled !== false} onChange={(e) => updateField('payhereEnabled', e.target.checked)} /> PayHere Visa / Mastercard / LankaQR</label>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.kokoEnabled !== false} onChange={(e) => updateField('kokoEnabled', e.target.checked)} /> Koko Buy Now Pay Later (3 Installments)</label>
                              <div className="pt-2"><label className="block font-medium mb-1">Bank Deposit Details (Manual Orders)</label><input value={settings.bankDetails || 'BOC Anuradhapura · Latest Smart · A/C 8841209'} onChange={(e) => updateField('bankDetails', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'shipping' && (
                        <div className="space-y-4">
                           <ShopifyCard title="Fadar Express Default Configuration">
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                                 <div><label className="block font-medium mb-1">Pickup Name</label><input value={settings.fadarPickupName || 'Latest Smart Flagship'} onChange={(e) => updateField('fadarPickupName', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                                 <div><label className="block font-medium mb-1">Origin City</label><input value={settings.fadarOriginCity || 'Anuradhapura'} onChange={(e) => updateField('fadarOriginCity', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                                 <div><label className="block font-medium mb-1">Default Parcel Weight (kg)</label><input type="number" step="0.1" value={settings.fadarDefaultWeight ?? 1} onChange={(e) => updateField('fadarDefaultWeight', Number(e.target.value))} className="w-full px-3 py-2 border rounded-lg" /></div>
                              </div>
                           </ShopifyCard>
                           <ShopifyCard title="Zone & Weight Shipping Rules">
                              <form onSubmit={addShippingRule} className="grid grid-cols-1 sm:grid-cols-5 gap-2 mb-4 text-xs">
                                 <input required placeholder="Rule name" value={newRule.name} onChange={(e) => setNewRule({ ...newRule, name: e.target.value })} className="px-2.5 py-2 border rounded-lg" />
                                 <input placeholder="Zone (e.g. Colombo)" value={newRule.zone} onChange={(e) => setNewRule({ ...newRule, zone: e.target.value })} className="px-2.5 py-2 border rounded-lg" />
                                 <input type="number" placeholder="Fee (LKR)" value={newRule.rate} onChange={(e) => setNewRule({ ...newRule, rate: e.target.value })} className="px-2.5 py-2 border rounded-lg" />
                                 <input type="number" placeholder="Free above" value={newRule.freeThreshold} onChange={(e) => setNewRule({ ...newRule, freeThreshold: e.target.value })} className="px-2.5 py-2 border rounded-lg" />
                                 <button type="submit" className="px-3 py-2 rounded-lg bg-[#1A1A1A] text-white font-semibold inline-flex items-center justify-center gap-1"><Plus size={13} /> Add Rule</button>
                              </form>
                              <div className="divide-y text-xs">
                                 {shippingRules.map((r) => (
                                    <div key={r._id} className="py-2 flex items-center justify-between">
                                       <span><strong>{r.name}</strong> ({r.zone}) — LKR {r.rate} {r.freeThreshold > 0 ? `(Free above ${Number(r.freeThreshold).toLocaleString()})` : ''}</span>
                                       <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/shipping-rules/${r._id}`); setShippingRules((p) => p.filter((x) => x._id !== r._id)); }} />
                                    </div>
                                 ))}
                              </div>
                           </ShopifyCard>
                        </div>
                     )}

                     {section === 'taxes' && (
                        <ShopifyCard title="Tax & VAT Preferences">
                           <div className="space-y-3 text-xs">
                              <div><label className="block font-medium mb-1">Standard Tax Rate (%)</label><input type="number" min={0} step="0.5" value={settings.taxRatePercent ?? 0} onChange={(e) => updateField('taxRatePercent', Number(e.target.value))} className="w-40 px-3 py-2 border rounded-lg" /></div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.taxInclusivePricing !== false} onChange={(e) => updateField('taxInclusivePricing', e.target.checked)} /> All displayed product prices include applicable local taxes</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'accounts' && (
                        <ShopifyCard title="Customer Accounts & Login Experience">
                           <div className="space-y-3 text-xs">
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.customerAccountsOptional !== false} onChange={(e) => updateField('customerAccountsOptional', e.target.checked)} /> Optional customer account sign-in (allow order lookup by guest email)</label>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.autoMergeGuestOrders !== false} onChange={(e) => updateField('autoMergeGuestOrders', e.target.checked)} /> Automatically merge past guest orders when customer registers</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'notifications' && (
                        <ShopifyCard title="Notification Preferences">
                           <div className="space-y-3 text-xs">
                              <div><label className="block font-medium mb-1">Admin Alert Recipient Email</label><input value={settings.adminNotificationEmail || 'thabith2222@gmail.com'} onChange={(e) => updateField('adminNotificationEmail', e.target.value)} className="w-full px-3 py-2 border rounded-lg" /></div>
                              <Link to="/admin/notifications" className="inline-flex text-[#008060] font-semibold hover:underline">Edit Email / SMS / WhatsApp Templates →</Link>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'markets' && (
                        <ShopifyCard title="Regional Markets & Currency">
                           <div className="space-y-2 text-xs">
                              <div className="p-3 rounded-lg border flex items-center justify-between">
                                 <div><p className="font-semibold">Sri Lanka (Primary Domestic Market)</p><p className="text-[#616161]">Currency: LKR · Fadar Express Nationwide Shipping</p></div>
                                 <ShopifyBadge tone="success">Active</ShopifyBadge>
                              </div>
                              <div className="p-3 rounded-lg border flex items-center justify-between">
                                 <div><p className="font-semibold">International Export Desk</p><p className="text-[#616161]">Custom DHL / WhatsApp Inquiry Checkout</p></div>
                                 <ShopifyBadge tone="neutral">On Request</ShopifyBadge>
                              </div>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'integrations' && (
                        <ShopifyCard title="Platform Integrations & Pixels">
                           <div className="space-y-3 text-xs">
                              <div><label className="block font-medium mb-1">Meta Pixel ID</label><input value={settings.metaPixelId || ''} onChange={(e) => updateField('metaPixelId', e.target.value)} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="123456789012345" /></div>
                              <div><label className="block font-medium mb-1">Google Analytics 4 Measurement ID</label><input value={settings.ga4MeasurementId || ''} onChange={(e) => updateField('ga4MeasurementId', e.target.value)} className="w-full px-3 py-2 border rounded-lg font-mono" placeholder="G-XXXXXXXXXX" /></div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.fadarSandboxFallback !== false} onChange={(e) => updateField('fadarSandboxFallback', e.target.checked)} /> Enable safe Fadar Sandbox simulator when API credentials are absent</label>
                           </div>
                        </ShopifyCard>
                     )}

                     {section === 'security' && (
                        <ShopifyCard title="Staff Security & Audit Controls">
                           <div className="space-y-3 text-xs">
                              <div><label className="block font-medium mb-1">Staff Session Timeout (hours)</label><input type="number" min={1} max={168} value={settings.sessionTimeoutHours ?? 24} onChange={(e) => updateField('sessionTimeoutHours', Number(e.target.value))} className="w-36 px-3 py-2 border rounded-lg" /></div>
                              <label className="flex items-center gap-2 font-medium cursor-pointer"><input type="checkbox" checked={settings.auditAllSensitiveActions !== false} onChange={(e) => updateField('auditAllSensitiveActions', e.target.checked)} /> Enforce immutable audit logging on refunds, role edits, and stock overrides</label>
                              <Link to="/admin/management/logs" className="inline-flex text-[#008060] font-semibold hover:underline">View Staff Activity Audit Trail →</Link>
                           </div>
                        </ShopifyCard>
                     )}
                  </>
               )}
            </div>
         </div>
      </div>
   );
}
