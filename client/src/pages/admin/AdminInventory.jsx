import React, { useEffect, useState } from 'react';
import { History, Package, Sliders, Warehouse } from 'lucide-react';
import api from '../../services/api';
import {
   DataTableToolbar,
   ShopifyBadge,
   ShopifyCard,
   ShopifyEmptyState,
   ShopifyModal,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr } from '../../utils/adminFormatters';

export default function AdminInventory() {
   const [tab, setTab] = useState('matrix');
   const [rows, setRows] = useState([]);
   const [movements, setMovements] = useState([]);
   const [summary, setSummary] = useState({});
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [stockFilter, setStockFilter] = useState('all');
   const [adjustModal, setAdjustModal] = useState({ open: false, row: null, mode: 'adjust', delta: 0, absoluteValue: 0, reason: '' });
   const [submitting, setSubmitting] = useState(false);

   const loadMatrix = async () => {
      setLoading(true);
      try {
         const res = await api.get('/enterprise/inventory/matrix');
         const d = res.data?.data || {};
         setRows(d.rows || []);
         setMovements(d.movements || []);
         setSummary(d.summary || {});
      } catch (err) {
         console.error('Inventory matrix error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadMatrix(); }, []);

   const openAdjust = (row, mode = 'adjust') => {
      setAdjustModal({
         open: true,
         row,
         mode,
         delta: mode === 'damaged' ? 1 : 0,
         absoluteValue: Number(row.available || 0),
         reason: mode === 'damaged' ? 'Damaged item write-off' : 'Manual inventory cycle count'
      });
   };

   const submitAdjustment = async (e) => {
      e.preventDefault();
      if (!adjustModal.row) return;
      setSubmitting(true);
      try {
         await api.post('/enterprise/inventory/adjust', {
            productId: adjustModal.row.productId,
            variantId: adjustModal.row.variantId,
            size: adjustModal.row.size,
            mode: adjustModal.mode,
            delta: Number(adjustModal.delta || 0),
            absoluteValue: Number(adjustModal.absoluteValue || 0),
            type: adjustModal.mode === 'damaged' ? 'damaged' : 'manual_adjustment',
            reason: adjustModal.reason || 'Admin adjustment'
         });
         setAdjustModal({ open: false, row: null, mode: 'adjust', delta: 0, absoluteValue: 0, reason: '' });
         loadMatrix();
      } catch (err) {
         alert('Inventory adjustment failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSubmitting(false);
      }
   };

   const filteredRows = rows.filter((r) => {
      if (stockFilter === 'low' && (Number(r.available || 0) <= 0 || Number(r.available || 0) > 5)) return false;
      if (stockFilter === 'out' && Number(r.available || 0) > 0) return false;
      if (stockFilter === 'reserved' && Number(r.reserved || 0) <= 0) return false;
      const q = search.toLowerCase();
      return !q || (r.productName || '').toLowerCase().includes(q) || (r.sku || '').toLowerCase().includes(q) || (r.size || '').toLowerCase().includes(q) || (r.color || '').toLowerCase().includes(q);
   });

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Inventory"
            subtitle="Live variant quantities, showroom stock reservations, incoming POs, and immutable movement audit logs."
         />

         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <ShopifyStatCard label="Total Available Units" value={summary.totalAvailable ?? rows.reduce((s, r) => s + Number(r.available || 0), 0)} icon={Warehouse} />
            <ShopifyStatCard label="Reserved For Orders" value={summary.totalReserved ?? rows.reduce((s, r) => s + Number(r.reserved || 0), 0)} icon={Package} />
            <ShopifyStatCard label="Low / Out of Stock SKUs" value={`${summary.lowStockCount || 0} low · ${summary.outOfStockCount || 0} out`} tone={(summary.outOfStockCount || 0) > 0 ? 'critical' : 'neutral'} />
            <ShopifyStatCard label="Total Stock Valuation (Cost)" value={formatLkr(summary.totalStockValue ?? rows.reduce((s, r) => s + Number(r.stockValue || 0), 0))} />
         </div>

         <div className="flex items-center gap-2 border-b border-[#E3E3E3]">
            {[
               { id: 'matrix', label: `Variant Stock Matrix (${rows.length})` },
               { id: 'ledger', label: `Immutable Movement Ledger (${movements.length})` }
            ].map((t) => (
               <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-4 py-2.5 text-[13px] font-medium border-b-2 transition-colors ${tab === t.id ? 'border-[#1A1A1A] text-[#1A1A1A] font-semibold' : 'border-transparent text-[#616161]'}`}
               >
                  {t.label}
               </button>
            ))}
         </div>

         {tab === 'matrix' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar
                  tabs={[
                     { id: 'all', label: 'All SKUs', count: rows.length },
                     { id: 'low', label: 'Low Stock (<=5)', count: rows.filter((r) => r.available > 0 && r.available <= 5).length },
                     { id: 'out', label: 'Out of Stock', count: rows.filter((r) => (r.available || 0) <= 0).length },
                     { id: 'reserved', label: 'With Reservations', count: rows.filter((r) => (r.reserved || 0) > 0).length }
                  ]}
                  activeTab={stockFilter}
                  onTabChange={setStockFilter}
                  searchValue={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search product name, SKU, colour, or size..."
                  onRefresh={loadMatrix}
                  onExportCsv={() => downloadCsv(
                     'inventory-matrix.csv',
                     ['Product', 'SKU', 'Color', 'Size', 'Available', 'Reserved', 'Incoming', 'Damaged', 'Unit Cost', 'Valuation'],
                     filteredRows.map((r) => [r.productName, r.sku, r.color, r.size, r.available, r.reserved || 0, r.incoming || 0, r.damaged || 0, r.cost || 0, r.stockValue || 0])
                  )}
               />

               {loading ? (
                  <p className="p-6 text-[12.5px] text-[#616161]">Loading inventory matrix...</p>
               ) : filteredRows.length === 0 ? (
                  <ShopifyEmptyState title="No matching inventory SKUs" description="Adjust filters or add products in Catalogue." />
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-[12px] min-w-[920px]">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-3 font-medium">Product & Variant</th>
                              <th className="px-3 py-3 font-medium">SKU</th>
                              <th className="px-3 py-3 font-medium text-right">Available</th>
                              <th className="px-3 py-3 font-medium text-right">Reserved</th>
                              <th className="px-3 py-3 font-medium text-right">Incoming</th>
                              <th className="px-3 py-3 font-medium text-right">Damaged</th>
                              <th className="px-3 py-3 font-medium text-right">Cost Value</th>
                              <th className="px-4 py-3 font-medium text-right">Adjustments</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {filteredRows.map((r, i) => (
                              <tr key={`${r.productId}-${r.variantId || r.size}-${i}`} className="hover:bg-[#FAFAFA]">
                                 <td className="px-4 py-3">
                                    <div className="flex items-center gap-2.5">
                                       <img src={r.image || '/images/products/tee-black.jpg'} alt="" className="w-8 h-9 object-cover rounded border border-[#E5E5E5]" />
                                       <div>
                                          <p className="font-semibold text-[#1A1A1A]">{r.productName}</p>
                                          <p className="text-[11px] text-[#616161]">{r.color || 'Default'} · Size {r.size || 'One Size'}</p>
                                       </div>
                                    </div>
                                 </td>
                                 <td className="px-3 py-3 font-mono text-[11px] text-[#404040]">{r.sku || '—'}</td>
                                 <td className="px-3 py-3 text-right">
                                    <ShopifyBadge tone={r.available <= 0 ? 'critical' : r.available <= 5 ? 'warning' : 'success'}>
                                       {r.available ?? r.stock ?? 0}
                                    </ShopifyBadge>
                                 </td>
                                 <td className="px-3 py-3 text-right text-[#616161]">{r.reserved || 0}</td>
                                 <td className="px-3 py-3 text-right text-[#075985]">{r.incoming || 0}</td>
                                 <td className="px-3 py-3 text-right text-[#991B1B]">{r.damaged || 0}</td>
                                 <td className="px-3 py-3 text-right font-semibold">{formatLkr(r.stockValue || 0)}</td>
                                 <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1">
                                       <button type="button" onClick={() => openAdjust(r, 'adjust')} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px] font-medium inline-flex items-center gap-1">
                                          <Sliders size={11} /> Adjust / Set
                                       </button>
                                       <button type="button" onClick={() => openAdjust(r, 'damaged')} className="px-2 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 text-[11px] font-medium">
                                          Damaged
                                       </button>
                                    </div>
                                 </td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               )}
            </ShopifyCard>
         )}

         {tab === 'ledger' && (
            <ShopifyCard
               title="Immutable Stock Movement Log"
               subtitle="Every adjustment, PO receipt, order deduction, return restock, and damage write-off is permanently recorded."
               bodyClassName="p-0 overflow-hidden"
            >
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-[12px] min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Timestamp</th>
                           <th className="px-3 py-3 font-medium">Product / SKU</th>
                           <th className="px-3 py-3 font-medium">Event Type</th>
                           <th className="px-3 py-3 font-medium text-right">Delta</th>
                           <th className="px-3 py-3 font-medium text-right">After</th>
                           <th className="px-3 py-3 font-medium">Reason / Ref</th>
                           <th className="px-4 py-3 font-medium">Staff</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {movements.map((m) => (
                           <tr key={m._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3 text-[#616161]">{formatDate(m.createdAt, true)}</td>
                              <td className="px-3 py-3">
                                 <p className="font-medium text-[#1A1A1A]">{m.productName} ({m.size})</p>
                                 <p className="font-mono text-[10.5px] text-[#737373]">{m.sku}</p>
                              </td>
                              <td className="px-3 py-3"><ShopifyBadge dot={false}>{String(m.type || '').replace(/_/g, ' ')}</ShopifyBadge></td>
                              <td className={`px-3 py-3 text-right font-bold ${Number(m.delta) >= 0 ? 'text-[#0C5132]' : 'text-[#991B1B]'}`}>
                                 {Number(m.delta) > 0 ? `+${m.delta}` : m.delta}
                              </td>
                              <td className="px-3 py-3 text-right font-semibold">{m.availableAfter}</td>
                              <td className="px-3 py-3 text-[#404040]">{m.reason} {m.referenceId ? `(${m.referenceId})` : ''}</td>
                              <td className="px-4 py-3 text-[#616161]">{m.actor}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         <ShopifyModal
            open={adjustModal.open}
            onClose={() => setAdjustModal({ open: false, row: null, mode: 'adjust', delta: 0, absoluteValue: 0, reason: '' })}
            title={`Adjust Inventory · ${adjustModal.row?.productName || ''}`}
            subtitle={`${adjustModal.row?.color || ''} · Size ${adjustModal.row?.size || ''} (SKU: ${adjustModal.row?.sku || 'N/A'})`}
            footer={(
               <>
                  <button type="button" onClick={() => setAdjustModal({ open: false, row: null, mode: 'adjust', delta: 0, absoluteValue: 0, reason: '' })} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" disabled={submitting} onClick={submitAdjustment} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">
                     {submitting ? 'Updating...' : 'Apply Stock Change'}
                  </button>
               </>
            )}
         >
            <form onSubmit={submitAdjustment} className="space-y-3.5">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Adjustment Operation</label>
                  <select value={adjustModal.mode} onChange={(e) => setAdjustModal({ ...adjustModal, mode: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]">
                     <option value="adjust">Adjust by Delta (+/-)</option>
                     <option value="set">Set Exact Available Count</option>
                     <option value="reserve">Reserve Stock</option>
                     <option value="release">Release Reservation</option>
                     <option value="damaged">Mark Damaged / Defect</option>
                  </select>
               </div>

               {adjustModal.mode === 'set' ? (
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Exact Available Units</label>
                     <input type="number" min={0} value={adjustModal.absoluteValue} onChange={(e) => setAdjustModal({ ...adjustModal, absoluteValue: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
               ) : (
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Quantity Change ({adjustModal.mode === 'damaged' ? 'units damaged' : 'e.g. +10 or -2'})</label>
                     <input type="number" value={adjustModal.delta} onChange={(e) => setAdjustModal({ ...adjustModal, delta: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
                  </div>
               )}

               <div>
                  <label className="block text-[12px] font-medium mb-1">Audit Reason</label>
                  <input type="text" required value={adjustModal.reason} onChange={(e) => setAdjustModal({ ...adjustModal, reason: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-[12.5px]" />
               </div>
            </form>
         </ShopifyModal>
      </div>
   );
}
