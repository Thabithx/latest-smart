import React, { useEffect, useState } from 'react';
import { ClipboardList, PackageCheck, Plus } from 'lucide-react';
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

export default function AdminPurchaseOrders() {
   const [pos, setPos] = useState([]);
   const [suppliers, setSuppliers] = useState([]);
   const [products, setProducts] = useState([]);
   const [loading, setLoading] = useState(true);
   const [tab, setTab] = useState('all');
   const [search, setSearch] = useState('');
   const [createOpen, setCreateOpen] = useState(false);
   const [receiveModal, setReceiveModal] = useState({ open: false, po: null, qtys: {} });
   const [deleteTarget, setDeleteTarget] = useState(null);
   const [form, setForm] = useState({
      supplierId: '',
      expectedDate: '',
      notes: '',
      items: []
   });

   const loadAll = async () => {
      setLoading(true);
      try {
         const [poRes, supRes, prodRes] = await Promise.all([
            api.get('/enterprise/purchase-orders'),
            api.get('/enterprise/suppliers'),
            api.get('/products?limit=500&status=all')
         ]);
         setPos(poRes.data?.data || []);
         setSuppliers(supRes.data?.data || []);
         setProducts(prodRes.data?.data || []);
      } catch (err) {
         console.error('PO load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadAll(); }, []);

   const addLineItem = () => {
      const p = products[0];
      if (!p) return;
      const v = p.variants?.[0] || { size: 'M', cost: p.costPerItem || 1800 };
      setForm((prev) => ({
         ...prev,
         items: [
            ...prev.items,
            {
               productId: p._id,
               productName: p.name,
               variantId: v.variantId || '',
               size: v.size || 'M',
               orderedQty: 10,
               receivedQty: 0,
               unitCost: Number(v.cost || p.costPerItem || 1800)
            }
         ]
      }));
   };

   const handleCreatePO = async (e) => {
      e.preventDefault();
      if (!form.items.length) return alert('Add at least one SKU line item.');
      const sup = suppliers.find((s) => s._id === form.supplierId) || suppliers[0];
      const subtotal = form.items.reduce((s, it) => s + Number(it.orderedQty) * Number(it.unitCost), 0);
      try {
         const res = await api.post('/enterprise/purchase-orders', {
            poNumber: `PO-${Date.now().toString().slice(-4)}`,
            supplierId: sup?._id || '',
            supplierName: sup?.name || 'Supplier',
            expectedDate: form.expectedDate,
            notes: form.notes,
            status: 'ordered',
            items: form.items,
            totalAmount: subtotal
         });
         setPos((p) => [res.data.data, ...p]);
         setCreateOpen(false);
         setForm({ supplierId: '', expectedDate: '', notes: '', items: [] });
      } catch (err) {
         alert('Create PO failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const openReceive = (po) => {
      const qtys = {};
      (po.items || []).forEach((it) => {
         const remaining = Math.max(0, Number(it.orderedQty || 0) - Number(it.receivedQty || 0));
         qtys[`${it.productId}::${it.size}`] = remaining;
      });
      setReceiveModal({ open: true, po, qtys });
   };

   const handleReceiveStock = async () => {
      const { po, qtys } = receiveModal;
      if (!po) return;
      const receivedItems = (po.items || []).map((it) => ({
         productId: it.productId,
         size: it.size,
         qty: Number(qtys[`${it.productId}::${it.size}`] || 0)
      }));
      try {
         const res = await api.post(`/enterprise/purchase-orders/${po._id}/receive`, { receivedItems });
         setPos((prev) => prev.map((p) => (p._id === po._id ? res.data.data : p)));
         setReceiveModal({ open: false, po: null, qtys: {} });
         alert('Inventory received and ledger movement recorded cleanly.');
      } catch (err) {
         alert('Receive failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const filtered = pos.filter((p) => {
      if (tab !== 'all' && p.status !== tab) return false;
      const q = search.toLowerCase();
      return !q || (p.poNumber || '').toLowerCase().includes(q) || (p.supplierName || '').toLowerCase().includes(q);
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Purchase Orders"
            subtitle="Order replenishment stock from suppliers. Inventory increments exclusively upon PO stock receipt."
            actions={(
               <button type="button" onClick={() => { setForm({ supplierId: suppliers[0]?._id || '', expectedDate: '', notes: '', items: [] }); setCreateOpen(true); }} className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5">
                  <Plus size={14} /> Create Purchase Order
               </button>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Total Purchase Orders" value={pos.length} icon={ClipboardList} />
            <ShopifyStatCard label="Open / Awaiting Stock" value={pos.filter((p) => ['draft', 'ordered', 'partial'].includes(p.status)).length} />
            <ShopifyStatCard label="Total PO Spend" value={formatLkr(pos.reduce((s, p) => s + Number(p.totalAmount || 0), 0))} />
         </div>

         <ShopifyCard bodyClassName="p-0 overflow-hidden">
            <DataTableToolbar
               tabs={[
                  { id: 'all', label: 'All POs', count: pos.length },
                  { id: 'ordered', label: 'Ordered', count: pos.filter((p) => p.status === 'ordered').length },
                  { id: 'partial', label: 'Partially Received', count: pos.filter((p) => p.status === 'partial').length },
                  { id: 'received', label: 'Received', count: pos.filter((p) => p.status === 'received').length }
               ]}
               activeTab={tab}
               onTabChange={setTab}
               searchValue={search}
               onSearchChange={setSearch}
               searchPlaceholder="Search PO number or supplier..."
               onRefresh={loadAll}
               onExportCsv={() => downloadCsv(
                  'purchase-orders.csv',
                  ['PO #', 'Supplier', 'Status', 'Total Amount', 'Expected Date'],
                  filtered.map((p) => [p.poNumber, p.supplierName, p.status, p.totalAmount, formatDate(p.expectedDate)])
               )}
            />

            {loading ? (
               <p className="p-6 text-[12.5px] text-[#616161]">Loading purchase orders...</p>
            ) : filtered.length === 0 ? (
               <ShopifyEmptyState title="No purchase orders" description="Create a purchase order to track inbound factory deliveries." />
            ) : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12.5px] min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">PO Number</th>
                           <th className="px-3 py-3 font-medium">Supplier</th>
                           <th className="px-3 py-3 font-medium">Status</th>
                           <th className="px-3 py-3 font-medium">Progress</th>
                           <th className="px-3 py-3 font-medium text-right">Total Cost</th>
                           <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {filtered.map((po) => {
                           const ordered = (po.items || []).reduce((s, i) => s + Number(i.orderedQty || 0), 0);
                           const received = (po.items || []).reduce((s, i) => s + Number(i.receivedQty || 0), 0);
                           return (
                              <tr key={po._id} className="hover:bg-[#FAFAFA]">
                                 <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{po.poNumber}</td>
                                 <td className="px-3 py-3 text-[#303030]">{po.supplierName}</td>
                                 <td className="px-3 py-3">
                                    <ShopifyBadge tone={po.status === 'received' ? 'success' : po.status === 'partial' ? 'warning' : 'info'}>
                                       {po.status}
                                    </ShopifyBadge>
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">{received} / {ordered} units received</td>
                                 <td className="px-3 py-3 text-right font-semibold">{formatLkr(po.totalAmount)}</td>
                                 <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                       {po.status !== 'received' && po.status !== 'cancelled' && (
                                          <button type="button" onClick={() => openReceive(po)} className="px-2.5 py-1 rounded bg-[#008060] text-white text-[11px] font-semibold inline-flex items-center gap-1">
                                             <PackageCheck size={12} /> Receive Stock
                                          </button>
                                       )}
                                       <ActionDeleteButton onClick={() => setDeleteTarget(po)} />
                                    </div>
                                 </td>
                              </tr>
                           );
                        })}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         <ShopifyModal
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            title="Create Purchase Order"
            maxWidth="max-w-2xl"
            footer={(
               <>
                  <button type="button" onClick={() => setCreateOpen(false)} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" onClick={handleCreatePO} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Create & Order</button>
               </>
            )}
         >
            <form onSubmit={handleCreatePO} className="space-y-4">
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Supplier</label>
                     <select value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]">
                        {suppliers.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
                     </select>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Expected Arrival</label>
                     <input type="date" value={form.expectedDate} onChange={(e) => setForm({ ...form, expectedDate: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
               </div>

               <div className="space-y-2">
                  <div className="flex items-center justify-between">
                     <span className="text-[12px] font-semibold">Order Line Items</span>
                     <button type="button" onClick={addLineItem} className="text-[12px] font-semibold text-[#008060] hover:underline">+ Add Line Item</button>
                  </div>
                  {form.items.map((it, idx) => (
                     <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                        <select
                           value={it.productId}
                           onChange={(e) => {
                              const p = products.find((x) => x._id === e.target.value);
                              setForm((prev) => ({
                                 ...prev,
                                 items: prev.items.map((r, i) => (i === idx ? { ...r, productId: p._id, productName: p.name } : r))
                              }));
                           }}
                           className="col-span-5 px-2 py-1.5 border border-[#D4D4D4] rounded text-[12px]"
                        >
                           {products.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                        </select>
                        <input type="text" value={it.size} onChange={(e) => setForm((p) => ({ ...p, items: p.items.map((r, i) => (i === idx ? { ...r, size: e.target.value } : r)) }))} className="col-span-2 px-2 py-1.5 border border-[#D4D4D4] rounded text-[12px]" placeholder="Size" />
                        <input type="number" min={1} value={it.orderedQty} onChange={(e) => setForm((p) => ({ ...p, items: p.items.map((r, i) => (i === idx ? { ...r, orderedQty: Number(e.target.value) } : r)) }))} className="col-span-2 px-2 py-1.5 border border-[#D4D4D4] rounded text-[12px]" placeholder="Qty" />
                        <input type="number" min={0} value={it.unitCost} onChange={(e) => setForm((p) => ({ ...p, items: p.items.map((r, i) => (i === idx ? { ...r, unitCost: Number(e.target.value) } : r)) }))} className="col-span-2 px-2 py-1.5 border border-[#D4D4D4] rounded text-[12px]" placeholder="Cost" />
                        <button type="button" onClick={() => setForm((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))} className="col-span-1 text-[#991B1B] font-bold">×</button>
                     </div>
                  ))}
               </div>
            </form>
         </ShopifyModal>

         <ShopifyModal
            open={receiveModal.open}
            onClose={() => setReceiveModal({ open: false, po: null, qtys: {} })}
            title={`Receive Stock · ${receiveModal.po?.poNumber || ''}`}
            subtitle="Enter actual physical units arriving at warehouse. Inventory matrix increments immediately."
            footer={(
               <>
                  <button type="button" onClick={() => setReceiveModal({ open: false, po: null, qtys: {} })} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" onClick={handleReceiveStock} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Confirm Receipt & Restock</button>
               </>
            )}
         >
            {receiveModal.po && (
               <div className="space-y-3">
                  {(receiveModal.po.items || []).map((it, idx) => {
                     const remaining = Math.max(0, Number(it.orderedQty || 0) - Number(it.receivedQty || 0));
                     const key = `${it.productId}::${it.size}`;
                     return (
                        <div key={idx} className="flex items-center justify-between gap-3 p-3 rounded-lg bg-[#F7F7F7] border border-[#E5E5E5]">
                           <div>
                              <p className="font-semibold text-[12.5px]">{it.productName} ({it.size})</p>
                              <p className="text-[11px] text-[#616161]">Ordered: {it.orderedQty} · Already received: {it.receivedQty || 0}</p>
                           </div>
                           <input
                              type="number"
                              min={0}
                              max={remaining}
                              value={receiveModal.qtys[key] ?? 0}
                              onChange={(e) => setReceiveModal({ ...receiveModal, qtys: { ...receiveModal.qtys, [key]: e.target.value } })}
                              className="w-24 px-2.5 py-1.5 border border-[#D4D4D4] rounded-lg bg-white text-right font-semibold"
                           />
                        </div>
                     );
                  })}
               </div>
            )}
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/purchase-orders/${deleteTarget._id}`);
               setPos((p) => p.filter((x) => x._id !== deleteTarget._id));
               setDeleteTarget(null);
            }}
            title="Delete Purchase Order"
            message={`Delete ${deleteTarget?.poNumber}?`}
         />
      </div>
   );
}
