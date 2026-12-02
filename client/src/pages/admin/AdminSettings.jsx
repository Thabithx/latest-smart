import React, { useState, useEffect } from 'react';
import { Save, Loader2, CheckCircle2, Store, Truck, CreditCard, Timer } from 'lucide-react';
import api from '../../services/api';

const AdminSettings = () => {
   const [settings, setSettings] = useState({
      storeName: 'Latest Smart',
      storeEmail: 'support@latestsmart.lk',
      storePhone: '076 480 0541',
      storeAddress: 'New Bus Stand, Near BOC Bank, Anuradhapura, 50000',
      currency: 'LKR',
      shippingRate: 450,
      freeShippingThreshold: 10000,
      taxRate: 0,
      codEnabled: true,
      kokoEnabled: true,
      payhereEnabled: true,
      showroomHours: 'Mon – Sat: 9:00 AM – 7:00 PM',
      timerEnabled: false,
      timerEndTime: '',
      timerMessage: 'Limited Archive Drop'
   });
   const [loading, setLoading] = useState(true);
   const [saving, setSaving] = useState(false);
   const [saved, setSaved] = useState(false);

   useEffect(() => {
      api.get('/settings')
         .then((res) => {
            const data = res.data?.data || {};
            if (data.timerEndTime) {
               data.timerEndTime = new Date(data.timerEndTime).toISOString().slice(0, 16);
            }
            setSettings((prev) => ({ ...prev, ...data }));
         })
         .catch(() => {})
         .finally(() => setLoading(false));
   }, []);

   const handleSave = async (e) => {
      e.preventDefault();
      setSaving(true);
      try {
         await api.put('/settings', settings);
         setSaved(true);
         setTimeout(() => setSaved(false), 2500);
      } catch (err) {
         alert('Save failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSaving(false);
      }
   };

   if (loading) {
      return <div className="p-16 text-center text-xs text-[#6D7175]">Loading settings...</div>;
   }

   return (
      <form onSubmit={handleSave} className="space-y-6 pb-16 max-w-3xl text-xs">
         <div className="flex items-center justify-between">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Settings</h1>
               <p className="text-xs text-[#616161] mt-0.5">Configure Latest Smart store profile, delivery rates, payments, and promo timer.</p>
            </div>
            <button
               type="submit"
               disabled={saving}
               className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white font-semibold inline-flex items-center gap-1.5"
            >
               {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <CheckCircle2 size={14} /> : <Save size={14} />}
               <span>{saved ? 'Saved' : 'Save changes'}</span>
            </button>
         </div>

         {/* Store Details */}
         <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
               <Store size={15} /> Store details
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <div>
                  <label className="block text-[#616161] mb-1">Store name</label>
                  <input
                     type="text"
                     value={settings.storeName}
                     onChange={(e) => setSettings({ ...settings, storeName: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">Contact email</label>
                  <input
                     type="email"
                     value={settings.storeEmail}
                     onChange={(e) => setSettings({ ...settings, storeEmail: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">Phone number</label>
                  <input
                     type="text"
                     value={settings.storePhone}
                     onChange={(e) => setSettings({ ...settings, storePhone: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">Showroom hours</label>
                  <input
                     type="text"
                     value={settings.showroomHours}
                     onChange={(e) => setSettings({ ...settings, showroomHours: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div className="sm:col-span-2">
                  <label className="block text-[#616161] mb-1">Physical showroom address</label>
                  <input
                     type="text"
                     value={settings.storeAddress}
                     onChange={(e) => setSettings({ ...settings, storeAddress: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
            </div>
         </div>

         {/* Shipping & Delivery */}
         <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
               <Truck size={15} /> Shipping & delivery
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
               <div>
                  <label className="block text-[#616161] mb-1">Currency</label>
                  <input
                     type="text"
                     value={settings.currency}
                     onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">Standard courier rate (LKR)</label>
                  <input
                     type="number"
                     min="0"
                     value={settings.shippingRate}
                     onChange={(e) => setSettings({ ...settings, shippingRate: Number(e.target.value) })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">Free shipping threshold (LKR)</label>
                  <input
                     type="number"
                     min="0"
                     value={settings.freeShippingThreshold}
                     onChange={(e) => setSettings({ ...settings, freeShippingThreshold: Number(e.target.value) })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
            </div>
         </div>

         {/* Payments */}
         <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
               <CreditCard size={15} /> Payment providers
            </h2>
            <div className="divide-y divide-[#F1F1F1]">
               {[
                  { key: 'codEnabled', title: 'Cash on Delivery (COD)', sub: 'Islandwide doorstep collection via Fadar Express' },
                  { key: 'kokoEnabled', title: 'Koko Pay (Buy Now, Pay in 3)', sub: 'Zero-interest installment option' },
                  { key: 'payhereEnabled', title: 'PayHere Visa / Mastercard', sub: 'Instant card checkout gateway' }
               ].map((p) => (
                  <label key={p.key} className="py-3 flex items-center justify-between cursor-pointer">
                     <div>
                        <p className="font-medium text-[#1A1A1A]">{p.title}</p>
                        <p className="text-[11px] text-[#6D7175]">{p.sub}</p>
                     </div>
                     <input
                        type="checkbox"
                        checked={Boolean(settings[p.key])}
                        onChange={(e) => setSettings({ ...settings, [p.key]: e.target.checked })}
                        className="w-4 h-4 accent-[#008060]"
                     />
                  </label>
               ))}
            </div>
         </div>

         {/* Promotional Countdown Timer */}
         <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
               <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                  <Timer size={15} /> Promotional drop timer
               </h2>
               <label className="flex items-center gap-2 cursor-pointer">
                  <input
                     type="checkbox"
                     checked={Boolean(settings.timerEnabled)}
                     onChange={(e) => setSettings({ ...settings, timerEnabled: e.target.checked })}
                     className="w-4 h-4 accent-[#008060]"
                  />
                  <span className="font-medium">Enabled</span>
               </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <div>
                  <label className="block text-[#616161] mb-1">Banner message</label>
                  <input
                     type="text"
                     value={settings.timerMessage}
                     onChange={(e) => setSettings({ ...settings, timerMessage: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
               <div>
                  <label className="block text-[#616161] mb-1">End timestamp</label>
                  <input
                     type="datetime-local"
                     value={settings.timerEndTime}
                     onChange={(e) => setSettings({ ...settings, timerEndTime: e.target.value })}
                     className="w-full h-9 px-3 rounded-lg border border-[#DCDCDC]"
                  />
               </div>
            </div>
         </div>
      </form>
   );
};

export default AdminSettings;
