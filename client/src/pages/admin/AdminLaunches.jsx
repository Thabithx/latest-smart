import { useCallback, useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import api from '../../services/api';
import { ConfirmDialog, ShopifyBadge, ShopifyCard, ShopifyEmptyState, ShopifyModal, ShopifyPageHeader } from '../../components/admin/EnterprisePrimitives';
import { launchPhase, shopDate } from '../../utils/saleState';
import { toThumbnailImageSrc, handleImageError } from '../../utils/imageOptimizer';

const PHASES = { upcoming: ['info', 'Coming up'], open: ['success', 'On sale now'], closed: ['neutral', 'Closed'] };
const FIELD = 'w-full h-9 px-3 rounded-lg border border-[#DCDCDC] bg-white text-[13px] focus:outline-none focus:border-[#008060]';

// Days are picked as shop days: a launch opens at midnight and closes at the end of its last day, Sri Lanka time
const toDay = (value) => (value ? new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Colombo' }) : '');
const dayStart = (day) => `${day}T00:00:00+05:30`;
const dayEnd = (day) => `${day}T23:59:59+05:30`;

function LaunchModal({ launch, products, onClose, onSaved }) {
   const [form, setForm] = useState({
      name: launch?.name || '',
      line: launch?.line || '',
      first: toDay(launch?.startsAt),
      last: toDay(launch?.endsAt)
   });
   const [picked, setPicked] = useState(() => products.filter((p) => launch && p.launch?._id === launch._id).map((p) => p._id));
   const [error, setError] = useState('');
   const [saving, setSaving] = useState(false);
   const set = (change) => setForm((prev) => ({ ...prev, ...change }));
   const toggle = (id) => setPicked((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

   const save = async (e) => {
      e.preventDefault();
      if (form.last < form.first) return setError('The last day can’t be before the first day.');
      setSaving(true);
      setError('');
      const body = { name: form.name, line: form.line, startsAt: dayStart(form.first), endsAt: dayEnd(form.last), productIds: picked };
      try {
         if (launch) await api.put(`/launches/${launch._id}`, body);
         else await api.post('/launches', body);
         onSaved();
      } catch (err) {
         setError(err.response?.data?.message || 'Could not save. Check your connection and try again.');
         setSaving(false);
      }
   };

   return (
      <ShopifyModal
         open
         onClose={onClose}
         title={launch ? `Edit ${launch.name}` : 'New launch'}
         subtitle="Its pieces can only be bought between the first and last day."
         maxWidth="max-w-2xl"
         footer={(
            <>
               <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F6F6F7] text-xs font-medium">Cancel</button>
               <button type="submit" form="launch-form" disabled={saving} className="px-4 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold disabled:opacity-60">{saving ? 'Saving…' : 'Save launch'}</button>
            </>
         )}
      >
         <form id="launch-form" onSubmit={save} className="space-y-4">
            <label className="block">
               <span className="block font-medium mb-1">Name</span>
               <input type="text" required maxLength={60} placeholder="The Riviera Drop" value={form.name} onChange={(e) => set({ name: e.target.value })} className={FIELD} />
            </label>
            <label className="block">
               <span className="block font-medium mb-1">One line about it <span className="font-normal text-[#8C9196]">(optional, shown on the home page)</span></span>
               <input type="text" maxLength={160} placeholder="Linen, fine knit and quiet colour." value={form.line} onChange={(e) => set({ line: e.target.value })} className={FIELD} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
               <label className="block">
                  <span className="block font-medium mb-1">First day</span>
                  <input type="date" required value={form.first} onChange={(e) => set({ first: e.target.value })} className={FIELD} />
               </label>
               <label className="block">
                  <span className="block font-medium mb-1">Last day</span>
                  <input type="date" required min={form.first || undefined} value={form.last} onChange={(e) => set({ last: e.target.value })} className={FIELD} />
               </label>
            </div>
            <fieldset>
               <div className="flex items-center justify-between gap-3 mb-1.5">
                  <legend className="font-medium">Pieces ({picked.length} chosen)</legend>
                  <button type="button" onClick={() => setPicked(picked.length === products.length ? [] : products.map((p) => p._id))} className="text-xs text-[#005BD3] hover:underline py-1">
                     {picked.length === products.length ? 'Clear all' : 'Choose all'}
                  </button>
               </div>
               <div className="max-h-64 overflow-y-auto rounded-lg border border-[#E3E3E3] divide-y divide-[#F0F0F0]">
                  {products.map((p) => {
                     const elsewhere = p.launch && p.launch._id !== launch?._id;
                     return (
                        <label key={p._id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-[#FAFAFA]">
                           <input type="checkbox" checked={picked.includes(p._id)} onChange={() => toggle(p._id)} className="accent-[#008060]" />
                           <img src={toThumbnailImageSrc(p.images?.[0])} alt="" loading="lazy" onError={(e) => handleImageError(e)} className="w-8 h-10 object-cover rounded bg-[#F6F6F7]" />
                           <span className="min-w-0">
                              <span className="block truncate">{p.name}</span>
                              {elsewhere && <span className="block text-[11px] text-[#8A6116]">In {p.launch.name} now. Choosing it moves it here.</span>}
                           </span>
                        </label>
                     );
                  })}
               </div>
            </fieldset>
            {error && <p role="alert" className="px-3 py-2 rounded-lg border border-[#F5C2BA] bg-[#FFF4F4] text-[#8E1F0B]">{error}</p>}
         </form>
      </ShopifyModal>
   );
}

export default function AdminLaunches() {
   const [launches, setLaunches] = useState([]);
   const [products, setProducts] = useState([]);
   const [status, setStatus] = useState('loading');
   const [editing, setEditing] = useState(null); // a launch, or 'new'
   const [deleting, setDeleting] = useState(null);
   const [error, setError] = useState('');

   const load = useCallback(() => {
      Promise.all([api.get('/launches'), api.get('/products?limit=1000&status=all')])
         .then(([l, p]) => {
            setLaunches(l.data?.data || []);
            setProducts(p.data?.data || []);
            setStatus('ready');
         })
         .catch(() => setStatus('error'));
   }, []);

   useEffect(() => { load(); }, [load]);

   const remove = async () => {
      setError('');
      try {
         await api.delete(`/launches/${deleting._id}`);
         load();
      } catch (err) {
         setError(err.response?.data?.message || 'Could not delete. Please try again.');
      }
      setDeleting(null);
   };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Launches"
            subtitle="Give a set of pieces a name and a time on sale. When the last day ends they close by themselves."
            actions={(
               <button type="button" onClick={() => setEditing('new')} disabled={status !== 'ready'} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60">
                  <Plus size={14} /> New launch
               </button>
            )}
         />

         {error && <p role="alert" className="px-4 py-3 rounded-lg border border-[#F5C2BA] bg-[#FFF4F4] text-[#8E1F0B] text-xs">{error}</p>}

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            {status === 'loading' ? (
               <p className="p-6 text-xs text-[#616161]">Loading launches…</p>
            ) : status === 'error' ? (
               <ShopifyEmptyState title="Launches couldn’t load" description="The server may be offline. Try again in a moment." action={<button type="button" onClick={() => { setStatus('loading'); load(); }} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] text-xs font-medium">Try again</button>} />
            ) : launches.length === 0 ? (
               <ShopifyEmptyState title="No launches yet" description="Pieces outside a launch are sold as normal. Create one to give them a name and a closing date." />
            ) : (
               <ul className="divide-y divide-[#F0F0F0] text-xs">
                  {launches.map((launch) => {
                     const [tone, label] = PHASES[launchPhase(launch)];
                     const count = products.filter((p) => p.launch?._id === launch._id).length;
                     return (
                        <li key={launch._id} className="px-4 py-3.5 flex flex-wrap items-center gap-x-5 gap-y-2">
                           <div className="flex-1 min-w-[200px]">
                              <p className="font-semibold text-[13px] text-[#1A1A1A]">{launch.name}</p>
                              <p className="text-[#616161] mt-0.5">{shopDate(launch.startsAt)} to {shopDate(launch.endsAt)} · {count} {count === 1 ? 'piece' : 'pieces'}</p>
                           </div>
                           <ShopifyBadge tone={tone}>{label}</ShopifyBadge>
                           <div className="flex gap-2">
                              <button type="button" onClick={() => setEditing(launch)} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] hover:bg-[#F5F5F5] font-medium">Edit</button>
                              <button type="button" onClick={() => setDeleting(launch)} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 font-medium">Delete</button>
                           </div>
                        </li>
                     );
                  })}
               </ul>
            )}
         </ShopifyCard>

         {editing && (
            <LaunchModal
               launch={editing === 'new' ? null : editing}
               products={products}
               onClose={() => setEditing(null)}
               onSaved={() => { setEditing(null); load(); }}
            />
         )}
         <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} title="Delete launch" message={`Delete ${deleting?.name}? This can’t be undone.`} confirmText="Delete" />
      </div>
   );
}
