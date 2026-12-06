import React, { useEffect, useState } from 'react';
import { Edit3, Factory, Plus } from 'lucide-react';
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
import { downloadCsv, formatLkr } from '../../utils/adminFormatters';

export default function AdminSuppliers() {
   const [suppliers, setSuppliers] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [modal, setModal] = useState({ open: false, data: null });
   const [deleteTarget, setDeleteTarget] = useState(null);

   const loadSuppliers = async () => {
      setLoading(true);
      try {
         const res = await api.get('/enterprise/suppliers');
         setSuppliers(res.data?.data || []);
      } catch (err) {
         console.error('Suppliers error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadSuppliers(); }, []);

   const openCreate = () => {
      setModal({
         open: true,
         data: { name: '', company: '', contactPerson: '', phone: '', email: '', address: '', paymentTerms: 'Net 30', notes: '', outstandingBalance: 0 }
      });
   };

   const handleSave = async (e) => {
      e.preventDefault();
      const d = modal.data;
      try {
         if (d._id) {
            const res = await api.put(`/enterprise/suppliers/${d._id}`, d);
            setSuppliers((p) => p.map((s) => (s._id === d._id ? res.data.data : s)));
         } else {
            const res = await api.post('/enterprise/suppliers', d);
            setSuppliers((p) => [res.data.data, ...p]);
         }
         setModal({ open: false, data: null });
      } catch (err) {
         alert('Save supplier failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const filtered = suppliers.filter((s) => {
      const q = search.toLowerCase();
      return !q || (s.name || '').toLowerCase().includes(q) || (s.company || '').toLowerCase().includes(q) || (s.contactPerson || '').toLowerCase().includes(q);
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Suppliers"
            subtitle="Manage textile mills, trim vendors, payment terms, and accounts payable balances."
            actions={(
               <button type="button" onClick={openCreate} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Add Supplier
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Registered Suppliers" value={suppliers.length} icon={Factory} />
            <ShopifyStatCard label="Total Outstanding AP" value={formatLkr(suppliers.reduce((s, x) => s + Number(x.outstandingBalance || 0), 0))} />
            <ShopifyStatCard label="Net 15/30 Terms" value={suppliers.filter((x) => (x.paymentTerms || '').includes('Net')).length} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               searchValue={search}
               onSearchChange={setSearch}
               searchPlaceholder="Search supplier name, company, contact..."
               onRefresh={loadSuppliers}
               onExportCsv={() => downloadCsv(
                  'suppliers.csv',
                  ['Name', 'Company', 'Contact', 'Phone', 'Email', 'Terms', 'Balance'],
                  filtered.map((s) => [s.name, s.company, s.contactPerson, s.phone, s.email, s.paymentTerms, s.outstandingBalance || 0])
               )}
            />

            {loading ? (
               <p className="p-6 text-[12.5px] text-[#616161]">Loading suppliers...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No suppliers found" description="Add textile mills or trim suppliers to raise Purchase Orders." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px] min-w-[820px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Supplier / Company</th>
                           <th className="px-3 py-3 font-medium">Contact Person</th>
                           <th className="px-3 py-3 font-medium">Phone & Email</th>
                           <th className="px-3 py-3 font-medium">Payment Terms</th>
                           <th className="px-3 py-3 font-medium text-right">Outstanding AP</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((sup) => (
                           <tr key={sup._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3">
                                 <p className="font-semibold text-[#1A1A1A]">{sup.name}</p>
                                 <p className="text-[11px] text-[#616161]">{sup.company || sup.address}</p>
                              </td>
                              <td className="px-3 py-3 text-[#303030]">{sup.contactPerson || '—'}</td>
                              <td className="px-3 py-3 text-[#616161]">
                                 <p>{sup.phone}</p>
                                 <p className="text-[11px]">{sup.email}</p>
                              </td>
                              <td className="px-3 py-3"><ShopifyBadge dot={false}>{sup.paymentTerms || 'Net 30'}</ShopifyBadge></td>
                              <td className="px-3 py-3 text-right font-semibold">{formatLkr(sup.outstandingBalance || 0)}</td>
                              <td className="px-4 py-3 text-right">
                                 <div className="inline-flex items-center gap-1">
                                    <button type="button" onClick={() => setModal({ open: true, data: { ...sup } })} className="p-1.5 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5]"><Edit3 size={12} /></button>
                                    <ActionDeleteButton onClick={() => setDeleteTarget(sup)} />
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
            open={modal.open}
            onClose={() => setModal({ open: false, data: null })}
            title={modal.data?._id ? 'Edit Supplier' : 'New Supplier'}
            footer={(
               <>
                  <button type="button" onClick={() => setModal({ open: false, data: null })} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Save Supplier</button>
               </>
            )}
         >
            {modal.data && (
               <form onSubmit={handleSave} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Supplier Name</label>
                        <input type="text" required value={modal.data.name} onChange={(e) => setModal({ ...modal, data: { ...modal.data, name: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Legal Company Name</label>
                        <input type="text" value={modal.data.company} onChange={(e) => setModal({ ...modal, data: { ...modal.data, company: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Contact Person</label>
                        <input type="text" value={modal.data.contactPerson} onChange={(e) => setModal({ ...modal, data: { ...modal.data, contactPerson: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Phone</label>
                        <input type="text" value={modal.data.phone} onChange={(e) => setModal({ ...modal, data: { ...modal.data, phone: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Payment Terms</label>
                        <input type="text" value={modal.data.paymentTerms} onChange={(e) => setModal({ ...modal, data: { ...modal.data, paymentTerms: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Email</label>
                        <input type="email" value={modal.data.email} onChange={(e) => setModal({ ...modal, data: { ...modal.data, email: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                     <div>
                        <label className="block text-[12px] font-medium mb-1">Address</label>
                        <input type="text" value={modal.data.address} onChange={(e) => setModal({ ...modal, data: { ...modal.data, address: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                     </div>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Notes</label>
                     <input type="text" value={modal.data.notes} onChange={(e) => setModal({ ...modal, data: { ...modal.data, notes: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
               </form>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/suppliers/${deleteTarget._id}`);
               setSuppliers((p) => p.filter((s) => s._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Supplier"
            message={`Remove supplier "${deleteTarget?.name}" from vendor registry?`}
         />
      </div>
   );
}
