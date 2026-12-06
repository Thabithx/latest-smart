import React, { useEffect, useState } from 'react';
import {
   AlertTriangle,
   Boxes,
   CheckCircle2,
   Copy,
   Plus,
   Printer,
   RefreshCw,
   RotateCcw,
   ShoppingBag,
   Truck,
   Wallet
} from 'lucide-react';
import api from '../../services/api';
import OrderFulfillModal from '../../components/admin/OrderFulfillModal';
import OrderPrintModal from '../../components/admin/OrderPrintDocuments';
import {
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

const RETURN_STATUSES = [
   'requested', 'under_review', 'approved', 'rejected', 'pickup_scheduled',
   'in_transit', 'received', 'inspecting', 'restocked', 'damaged',
   'refund_pending', 'exchange_pending', 'completed'
];

export default function AdminFulfilment({ mode = 'packing' }) {
   const [orders, setOrders] = useState([]);
   const [fadarConfig, setFadarConfig] = useState(null);
   const [fadarLogs, setFadarLogs] = useState([]);
   const [returnsList, setReturnsList] = useState([]);
   const [refundsList, setRefundsList] = useState([]);
   const [codSettlements, setCodSettlements] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [fulfillOrderModal, setFulfillOrderModal] = useState({ open: false, order: null });
   const [printState, setPrintState] = useState({ open: false, type: 'packing_slip', orders: [] });
   const [trackingModal, setTrackingModal] = useState({ open: false, order: null, status: 'in_transit', note: '' });
   const [returnModal, setReturnModal] = useState({ open: false, orderId: '', reason: 'Size Exchange', type: 'exchange', exchangeSize: 'L', exchangeColor: 'Obsidian' });
   const [inspectModal, setInspectModal] = useState({ open: false, ret: null, status: 'completed', disposition: 'restock', createExchange: true });
   const [codModal, setCodModal] = useState({ open: false, selectedOrderIds: [], courierCharges: 450, actualRemittance: 0, reference: '', notes: '' });
   const [retryOrderIds, setRetryOrderIds] = useState([]);

   const loadAll = async () => {
      setLoading(true);
      try {
         const [ordRes, cfgRes, logRes, retRes, refRes, codRes] = await Promise.all([
            api.get('/orders?excludeStatus=draft&limit=300'),
            api.get('/fadar/config').catch(() => ({ data: { data: {} } })),
            api.get('/enterprise/fadar/logs').catch(() => ({ data: { data: [] } })),
            api.get('/enterprise/returns').catch(() => ({ data: { data: [] } })),
            api.get('/enterprise/refunds').catch(() => ({ data: { data: [] } })),
            api.get('/enterprise/cod-settlements').catch(() => ({ data: { data: [] } }))
         ]);
         setOrders(ordRes.data?.data || []);
         setFadarConfig(cfgRes.data?.data || {});
         setFadarLogs(logRes.data?.data || []);
         setReturnsList(retRes.data?.data || []);
         setRefundsList(refRes.data?.data || []);
         setCodSettlements(codRes.data?.data || []);
      } catch (err) {
         console.error('Fulfilment load error:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => { loadAll(); }, [mode]);

   const updatePacking = async (orderId, packingStatus) => {
      const packerName = window.prompt('Packer name (optional):', 'Dilshan Fernando') || '';
      try {
         const res = await api.put(`/enterprise/orders/${orderId}/packing`, { packingStatus, packerName });
         if (res.data?.data) setOrders((p) => p.map((o) => (o._id === orderId ? res.data.data : o)));
      } catch (err) {
         alert('Failed updating packing: ' + (err.response?.data?.message || err.message));
      }
   };

   const quickFadarBook = async (order, allowRetry = false) => {
      try {
         const res = await api.post('/fadar/create-parcel', {
            orderId: order._id,
            weight: order.parcelWeight || 1,
            allowRetry
         });
         alert(`Fadar parcel booked: ${res.data?.waybill}`);
         loadAll();
      } catch (err) {
         alert(err.response?.data?.message || err.message);
      }
   };

   const handleTrackingAuditSave = async (e) => {
      e.preventDefault();
      if (!trackingModal.note.trim()) return alert('Please enter an audit reason/note.');
      try {
         await api.put(`/enterprise/orders/${trackingModal.order._id}/tracking-audit`, {
            status: trackingModal.status,
            note: trackingModal.note
         });
         setTrackingModal({ open: false, order: null, status: 'in_transit', note: '' });
         loadAll();
      } catch (err) {
         alert('Update failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const createReturnReq = async (e) => {
      e.preventDefault();
      const ord = orders.find((o) => o._id === returnModal.orderId);
      if (!ord) return;
      try {
         const res = await api.post('/enterprise/returns', {
            returnNumber: `RMA-${Date.now().toString().slice(-4)}`,
            orderId: ord._id,
            orderNumber: ord.orderNumber,
            customerName: `${ord.shippingAddress?.firstName || ''} ${ord.shippingAddress?.lastName || ''}`.trim() || ord.email,
            type: returnModal.type,
            reason: returnModal.reason,
            status: 'requested',
            items: (ord.orderItems || []).map((i) => ({
               productId: i.product || '',
               name: i.name,
               size: i.size,
               qty: i.qty,
               price: i.price,
               exchangeSize: returnModal.exchangeSize,
               exchangeColor: returnModal.exchangeColor
            })),
            exchangeReplacement: returnModal.type === 'exchange' && ord.orderItems?.[0] ? {
               productId: ord.orderItems[0].product || '',
               name: ord.orderItems[0].name,
               size: returnModal.exchangeSize,
               color: returnModal.exchangeColor,
               price: ord.orderItems[0].price || 0
            } : undefined
         });
         setReturnsList((p) => [res.data.data, ...p]);
         setReturnModal({ open: false, orderId: '', reason: 'Size Exchange', type: 'exchange', exchangeSize: 'L', exchangeColor: 'Obsidian' });
      } catch (err) {
         alert('Create return failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const submitInspectReturn = async () => {
      const { ret, status, disposition, createExchange } = inspectModal;
      if (!ret) return;
      try {
         await api.put(`/enterprise/returns/${ret._id}/workflow`, {
            status,
            disposition,
            createExchangeOrder: ret.type === 'exchange' && createExchange,
            actor: 'Admin'
         });
         setInspectModal({ open: false, ret: null, status: 'completed', disposition: 'restock', createExchange: true });
         loadAll();
      } catch (err) {
         alert('Return workflow failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const submitCodSettlement = async (e) => {
      e.preventDefault();
      const chosen = orders.filter((o) => codModal.selectedOrderIds.includes(o._id));
      const expectedCod = chosen.reduce((s, o) => s + Number(o.totalPrice || 0), 0);
      try {
         await api.post('/enterprise/cod-settlements', {
            orderIds: chosen.map((o) => o._id),
            courier: 'Fadar Express',
            expectedCod,
            collectedCod: expectedCod,
            courierCharges: Number(codModal.courierCharges || 0),
            actualRemittance: Number(codModal.actualRemittance || 0),
            reference: codModal.reference,
            notes: codModal.notes
         });
         setCodModal({ open: false, selectedOrderIds: [], courierCharges: 450, actualRemittance: 0, reference: '', notes: '' });
         loadAll();
      } catch (err) {
         alert('COD settlement failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const meta = {
      packing: { title: 'Packing Queue', subtitle: 'Assign warehouse packers, mark items packed, and print packing slips.' },
      shipments: { title: 'Shipments', subtitle: 'Manage outbound fulfillments, print thermal shipping labels, and cancel active shipments.' },
      fadar: { title: 'Fadar Courier Express', subtitle: 'Book single or batch parcels via Fadar Express API, print labels, and inspect attempt logs.' },
      tracking: { title: 'Shipment Tracking & Exceptions', subtitle: 'Monitor transit milestones, resolve failed deliveries, and record manual audit tracking updates.' },
      returns: { title: 'Returns & Exchanges', subtitle: '13-stage RMA pipeline with physical stock inspection and linked exchange order generation.' },
      refunds: { title: 'Refunds Ledger', subtitle: 'Track processed full/partial customer refunds across Koko, PayHere, and COD orders.' },
      cod: { title: 'COD Reconciliation', subtitle: 'Reconcile Cash-on-Delivery collections from Fadar Express against bank remittances.' }
   }[mode] || { title: 'Fulfilment', subtitle: '' };

   const q = search.toLowerCase();
   const activeOrders = orders.filter((o) => o.status !== 'cancelled' && !o.isArchived);
   const matchOrder = (o) => !q || (o.orderNumber || '').toLowerCase().includes(q) || (o.trackingNumber || '').toLowerCase().includes(q) || `${o.shippingAddress?.firstName || ''} ${o.shippingAddress?.lastName || ''}`.toLowerCase().includes(q);

   const packingOrders = activeOrders.filter((o) => o.fulfillmentStatus !== 'fulfilled' && matchOrder(o));
   const trackedOrders = activeOrders.filter((o) => (o.trackingNumber || o.fadar_tracking_number || (o.fulfillments || []).length > 0) && matchOrder(o));
   const unsettledCodOrders = activeOrders.filter((o) => (o.paymentMethod === 'COD' || o.paymentMethod === 'Cash on Delivery') && o.codSettlementStatus !== 'settled' && matchOrder(o));

   const toggleRetry = (id) => setRetryOrderIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title={meta.title}
            subtitle={meta.subtitle}
            actions={(
               <>
                  {mode === 'returns' && (
                     <button type="button" onClick={() => setReturnModal({ open: true, orderId: orders[0]?._id || '', reason: 'Size Exchange', type: 'exchange', exchangeSize: 'L', exchangeColor: 'Obsidian' })} className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold inline-flex items-center gap-1.5">
                        <Plus size={14} /> Create RMA Request
                     </button>
                  )}
                  {mode === 'cod' && (
                     <button type="button" onClick={() => setCodModal({ open: true, selectedOrderIds: unsettledCodOrders.slice(0, 5).map((o) => o._id), courierCharges: 450, actualRemittance: unsettledCodOrders.slice(0, 5).reduce((s, o) => s + Number(o.totalPrice || 0), 0) - 450, reference: `FAD-SET-${Date.now().toString().slice(-4)}`, notes: '' })} className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold inline-flex items-center gap-1.5">
                        <Plus size={14} /> Record Courier Remittance
                     </button>
                  )}
                  <button type="button" onClick={loadAll} className="px-3 py-2 rounded-lg border border-[#DCDCDC] bg-white text-[12px] font-medium inline-flex items-center gap-1.5 hover:bg-[#F5F5F5]">
                     <RefreshCw size={13} /> Refresh
                  </button>
               </>
            )}
         />

         {mode === 'fadar' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
               <ShopifyStatCard label="API Connection Mode" value={fadarConfig?.liveConfigured ? 'Live Production' : 'Sandbox Simulator'} icon={Truck} subtext="Endpoint: fdedomestic.com" />
               <ShopifyStatCard label="Origin Pickup Center" value={fadarConfig?.originCity || 'Anuradhapura'} />
               <ShopifyStatCard label="Booked Shipments" value={trackedOrders.filter((o) => o.carrier === 'Fadar Express').length} />
               <ShopifyStatCard label="API Booking Attempts" value={fadarLogs.length} />
            </div>
         )}

         {mode === 'cod' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
               <ShopifyStatCard label="Awaiting COD Settlement" value={formatLkr(unsettledCodOrders.reduce((s, o) => s + Number(o.totalPrice || 0), 0))} subtext={`${unsettledCodOrders.length} COD order(s)`} icon={Wallet} />
               <ShopifyStatCard label="Settlement Batches" value={codSettlements.length} />
               <ShopifyStatCard label="Total Reconciled Cash" value={formatLkr(codSettlements.reduce((s, x) => s + Number(x.actualRemittance || 0), 0))} />
            </div>
         )}

         {/* PACKING QUEUE */}
         {mode === 'packing' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search order # or customer..." onRefresh={loadAll} />
               {loading ? (
                  <p className="p-6 text-xs text-[#616161]">Loading packing queue...</p>
               ) : packingOrders.length === 0 ? (
                  <ShopifyEmptyState title="Packing queue clear" description="All paid and pending orders have been packed and fulfilled." />
               ) : (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs min-w-[820px]">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-3 font-medium">Order</th>
                              <th className="px-3 py-3 font-medium">Customer & City</th>
                              <th className="px-3 py-3 font-medium">Items</th>
                              <th className="px-3 py-3 font-medium">Packing Status</th>
                              <th className="px-3 py-3 font-medium">Assigned Packer</th>
                              <th className="px-4 py-3 font-medium text-right">Workflow Actions</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {packingOrders.map((o) => (
                              <tr key={o._id} className="hover:bg-[#FAFAFA]">
                                 <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{o.orderNumber}</td>
                                 <td className="px-3 py-3">{o.shippingAddress?.firstName} {o.shippingAddress?.lastName} · <span className="text-[#616161]">{o.shippingAddress?.city}</span></td>
                                 <td className="px-3 py-3">{(o.orderItems || []).map((it) => `${it.name} (${it.size}) ×${it.qty}`).join(', ')}</td>
                                 <td className="px-3 py-3">
                                    <ShopifyBadge tone={o.packingStatus === 'packed' ? 'success' : o.packingStatus === 'packing' ? 'info' : 'warning'}>
                                       {o.packingStatus || 'not_started'}
                                    </ShopifyBadge>
                                 </td>
                                 <td className="px-3 py-3 text-[#616161]">{o.packerName || o.assignedStaff || 'Unassigned'}</td>
                                 <td className="px-4 py-3 text-right">
                                    <div className="inline-flex items-center gap-1.5">
                                       {o.packingStatus !== 'packing' && o.packingStatus !== 'packed' && (
                                          <button type="button" onClick={() => updatePacking(o._id, 'packing')} className="px-2.5 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[11px] font-medium">Start Packing</button>
                                       )}
                                       {o.packingStatus !== 'packed' && (
                                          <button type="button" onClick={() => updatePacking(o._id, 'packed')} className="px-2.5 py-1 rounded bg-[#1A1A1A] text-white text-[11px] font-medium">Mark Packed</button>
                                       )}
                                       <button type="button" onClick={() => setPrintState({ open: true, type: 'packing_slip', orders: [o] })} className="px-2 py-1 rounded border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[11px] inline-flex items-center gap-1"><Printer size={11} /> Slip</button>
                                       <button type="button" onClick={() => setFulfillOrderModal({ open: true, order: o })} className="px-2.5 py-1 rounded bg-[#008060] text-white text-[11px] font-semibold inline-flex items-center gap-1"><Truck size={11} /> Dispatch</button>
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

         {/* SHIPMENTS / FADAR / TRACKING */}
         {(mode === 'shipments' || mode === 'fadar' || mode === 'tracking') && (
            <div className="space-y-4">
               <ShopifyCard title={mode === 'fadar' ? 'Fadar Express Booking Queue' : 'Active Courier Shipments'} bodyClassName="p-0 overflow-hidden">
                  <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search order #, waybill, city..." onRefresh={loadAll} />
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs min-w-[840px]">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-3 font-medium">Order</th>
                              <th className="px-3 py-3 font-medium">Recipient & City</th>
                              <th className="px-3 py-3 font-medium">Courier</th>
                              <th className="px-3 py-3 font-medium">Waybill / Tracking</th>
                              <th className="px-3 py-3 font-medium">COD Due</th>
                              <th className="px-3 py-3 font-medium">Status</th>
                              <th className="px-4 py-3 font-medium text-right">Actions</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {(mode === 'fadar' ? activeOrders.filter(matchOrder) : trackedOrders).map((o) => {
                              const waybill = o.fadar_tracking_number || o.trackingNumber;
                              const isCod = o.paymentMethod === 'COD' && !o.isPaid;
                              const allowRetry = retryOrderIds.includes(o._id);
                              return (
                                 <tr key={o._id} className="hover:bg-[#FAFAFA]">
                                    <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{o.orderNumber}</td>
                                    <td className="px-3 py-3">{o.shippingAddress?.firstName} {o.shippingAddress?.lastName} · <span className="text-[#616161]">{o.shippingAddress?.city} ({o.shippingAddress?.phone})</span></td>
                                    <td className="px-3 py-3">{o.carrier || 'Unassigned'}</td>
                                    <td className="px-3 py-3 font-mono font-semibold text-[#008060]">{waybill || 'Not booked'}</td>
                                    <td className="px-3 py-3 font-semibold">{isCod ? formatLkr(o.totalPrice) : 'LKR 0 (Paid)'}</td>
                                    <td className="px-3 py-3"><ShopifyBadge tone={o.isDelivered ? 'success' : waybill ? 'info' : 'warning'}>{o.status}</ShopifyBadge></td>
                                    <td className="px-4 py-3 text-right">
                                       <div className="inline-flex items-center gap-1.5">
                                          {mode === 'fadar' && !waybill && (
                                             <button type="button" onClick={() => quickFadarBook(o, false)} className="px-2.5 py-1 rounded bg-[#008060] text-white text-[11px] font-semibold">Book Parcel</button>
                                          )}
                                          {mode === 'fadar' && waybill && (
                                             <>
                                                <label className="text-[10.5px] inline-flex items-center gap-1 text-[#616161] mr-1">
                                                   <input type="checkbox" checked={allowRetry} onChange={() => toggleRetry(o._id)} /> Retry
                                                </label>
                                                {allowRetry && (
                                                   <button type="button" onClick={() => quickFadarBook(o, true)} className="px-2 py-1 rounded bg-amber-600 text-white text-[11px] font-semibold">Rebook</button>
                                                )}
                                             </>
                                          )}
                                          {mode === 'tracking' && (
                                             <button type="button" onClick={() => setTrackingModal({ open: true, order: o, status: 'delivered', note: 'Confirmed delivered via courier update' })} className="px-2.5 py-1 rounded bg-[#1A1A1A] text-white text-[11px] font-medium">
                                                Update Status
                                             </button>
                                          )}
                                          <button type="button" onClick={() => setFulfillOrderModal({ open: true, order: o })} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px]">Fulfill Modal</button>
                                          {waybill && (
                                             <button type="button" onClick={() => setPrintState({ open: true, type: 'fadar_label', orders: [o] })} className="px-2 py-1 rounded border border-[#DCDCDC] hover:bg-[#F5F5F5] text-[11px] inline-flex items-center gap-1"><Printer size={11} /> Label</button>
                                          )}
                                       </div>
                                    </td>
                                 </tr>
                              );
                           })}
                        </tbody>
                     </table>
                  </div>
               </ShopifyCard>

               {mode === 'fadar' && (
                  <ShopifyCard title="Fadar API Booking Attempt Logs" subtitle="Every live & sandbox booking request, generated waybill, or duplicate-lock rejection." bodyClassName="p-0 overflow-hidden">
                     <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[700px]">
                           <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                              <tr>
                                 <th className="px-4 py-2.5 font-medium">Timestamp</th>
                                 <th className="px-3 py-2.5 font-medium">Order #</th>
                                 <th className="px-3 py-2.5 font-medium">Waybill</th>
                                 <th className="px-3 py-2.5 font-medium">Mode</th>
                                 <th className="px-3 py-2.5 font-medium">Result</th>
                                 <th className="px-4 py-2.5 font-medium">Actor / Error</th>
                              </tr>
                           </thead>
                           <tbody className="divide-y divide-[#F0F0F0]">
                              {fadarLogs.map((log) => (
                                 <tr key={log._id}>
                                    <td className="px-4 py-2.5 text-[#616161]">{formatDate(log.createdAt, true)}</td>
                                    <td className="px-3 py-2.5 font-semibold">{log.orderNumber || log.orderId}</td>
                                    <td className="px-3 py-2.5 font-mono">{log.waybill || '—'}</td>
                                    <td className="px-3 py-2.5 capitalize">{log.fadarMode}</td>
                                    <td className="px-3 py-2.5"><ShopifyBadge tone={log.status === 'success' ? 'success' : 'critical'}>{log.status}</ShopifyBadge></td>
                                    <td className="px-4 py-2.5 text-[#616161]">{log.errorMessage || log.actor}</td>
                                 </tr>
                              ))}
                           </tbody>
                        </table>
                     </div>
                  </ShopifyCard>
               )}
            </div>
         )}

         {/* RETURNS & EXCHANGES */}
         {mode === 'returns' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search RMA # or Order #..." onRefresh={loadAll} />
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[820px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">RMA #</th>
                           <th className="px-3 py-3 font-medium">Order</th>
                           <th className="px-3 py-3 font-medium">Customer</th>
                           <th className="px-3 py-3 font-medium">Type & Reason</th>
                           <th className="px-3 py-3 font-medium">Status</th>
                           <th className="px-3 py-3 font-medium">Disposition</th>
                           <th className="px-4 py-3 font-medium text-right">Workflow</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {returnsList.map((ret) => (
                           <tr key={ret._id} className="hover:bg-[#FAFAFA]">
                              <td className="px-4 py-3 font-semibold">{ret.returnNumber}</td>
                              <td className="px-3 py-3">{ret.orderNumber}</td>
                              <td className="px-3 py-3">{ret.customerName}</td>
                              <td className="px-3 py-3 capitalize">{ret.type} · <span className="text-[#616161]">{ret.reason}</span></td>
                              <td className="px-3 py-3"><ShopifyBadge tone={ret.status === 'completed' ? 'success' : ret.status === 'rejected' ? 'critical' : 'info'}>{ret.status.replace(/_/g, ' ')}</ShopifyBadge></td>
                              <td className="px-3 py-3 capitalize text-[#616161]">{ret.disposition || ret.inspectionOutcome || 'pending'}{(ret.exchangeReplacement?.linkedOrderNumber || ret.linkedExchangeOrderNumber) ? ` (${ret.exchangeReplacement?.linkedOrderNumber || ret.linkedExchangeOrderNumber})` : ''}</td>
                              <td className="px-4 py-3 text-right">
                                 <button type="button" onClick={() => setInspectModal({ open: true, ret, status: 'completed', disposition: 'restock', createExchange: ret.type === 'exchange' })} className="px-2.5 py-1 rounded bg-[#1A1A1A] text-white text-[11px] font-medium">
                                    Inspect & Advance
                                 </button>
                              </td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         {/* REFUNDS LEDGER */}
         {mode === 'refunds' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search refund # or order #..." onExportCsv={() => downloadCsv('refunds.csv', ['Refund #', 'Order #', 'Customer', 'Amount', 'Method', 'Reason', 'Date'], refundsList.map((r) => [r.refundNumber, r.orderNumber, r.customerName, r.amount, r.method, r.reason, formatDate(r.createdAt)]))} />
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[720px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3 font-medium">Refund #</th>
                           <th className="px-3 py-3 font-medium">Order</th>
                           <th className="px-3 py-3 font-medium">Customer</th>
                           <th className="px-3 py-3 font-medium">Method</th>
                           <th className="px-3 py-3 font-medium">Reason</th>
                           <th className="px-3 py-3 font-medium text-right">Amount</th>
                           <th className="px-4 py-3 font-medium">Date</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {refundsList.map((r) => (
                           <tr key={r._id}>
                              <td className="px-4 py-3 font-semibold">{r.refundNumber}</td>
                              <td className="px-3 py-3">{r.orderNumber}</td>
                              <td className="px-3 py-3">{r.customerName}</td>
                              <td className="px-3 py-3">{r.method}</td>
                              <td className="px-3 py-3 text-[#616161]">{r.reason}</td>
                              <td className="px-3 py-3 text-right font-bold text-[#991B1B]">{formatLkr(r.amount)}</td>
                              <td className="px-4 py-3 text-[#616161]">{formatDate(r.createdAt)}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         {/* COD RECONCILIATION */}
         {mode === 'cod' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
               <ShopifyCard title="COD Settlements History" bodyClassName="p-0 overflow-hidden">
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-2.5">Batch #</th>
                              <th className="px-3 py-2.5">Expected Net</th>
                              <th className="px-3 py-2.5">Remitted</th>
                              <th className="px-3 py-2.5">Status</th>
                              <th className="px-4 py-2.5">Ref</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {codSettlements.map((s) => (
                              <tr key={s._id}>
                                 <td className="px-4 py-2.5 font-semibold">{s.settlementNumber}</td>
                                 <td className="px-3 py-2.5">{formatLkr(s.netExpectedRemittance)}</td>
                                 <td className="px-3 py-2.5 font-semibold">{formatLkr(s.actualRemittance)}</td>
                                 <td className="px-3 py-2.5"><ShopifyBadge tone={s.status === 'settled' ? 'success' : 'critical'}>{s.status}</ShopifyBadge></td>
                                 <td className="px-4 py-2.5 font-mono text-[11px]">{s.reference}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </ShopifyCard>

               <ShopifyCard title="Unsettled COD Orders" bodyClassName="p-0 overflow-hidden">
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-2.5">Order</th>
                              <th className="px-3 py-2.5">Customer / City</th>
                              <th className="px-3 py-2.5">Waybill</th>
                              <th className="px-4 py-2.5 text-right">COD Amount</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {unsettledCodOrders.map((o) => (
                              <tr key={o._id}>
                                 <td className="px-4 py-2.5 font-semibold">{o.orderNumber}</td>
                                 <td className="px-3 py-2.5">{o.shippingAddress?.firstName} · {o.shippingAddress?.city}</td>
                                 <td className="px-3 py-2.5 font-mono">{o.fadar_tracking_number || o.trackingNumber || '—'}</td>
                                 <td className="px-4 py-2.5 text-right font-semibold">{formatLkr(o.totalPrice)}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               </ShopifyCard>
            </div>
         )}

         {/* Shared Modals */}
         <OrderFulfillModal
            isOpen={fulfillOrderModal.open}
            order={fulfillOrderModal.order}
            initialMode="fadar"
            onClose={() => setFulfillOrderModal({ open: false, order: null })}
            onFulfilled={() => loadAll()}
            onOpenPrint={(ord, type) => setPrintState({ open: true, type, orders: [ord] })}
         />

         <OrderPrintModal
            isOpen={printState.open}
            orders={printState.orders}
            initialType={printState.type}
            onClose={() => setPrintState({ open: false, type: 'packing_slip', orders: [] })}
         />

         <ShopifyModal
            open={trackingModal.open}
            onClose={() => setTrackingModal({ open: false, order: null, status: 'in_transit', note: '' })}
            title={`Manual Tracking Update · ${trackingModal.order?.orderNumber || ''}`}
            subtitle="Requires an audit note so manual status overrides stay traceable."
            footer={(
               <>
                  <button type="button" onClick={() => setTrackingModal({ open: false, order: null, status: 'in_transit', note: '' })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={handleTrackingAuditSave} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Record Update</button>
               </>
            )}
         >
            <div className="space-y-3">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Delivery Milestone Status</label>
                  <select value={trackingModal.status} onChange={(e) => setTrackingModal({ ...trackingModal, status: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                     <option value="out for delivery">Out for Delivery</option>
                     <option value="delivered">Delivered</option>
                     <option value="completed">Completed</option>
                     <option value="returned">Delivery Failed / Return to Sender</option>
                  </select>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Audit Reason Note (Mandatory)</label>
                  <textarea rows={3} value={trackingModal.note} onChange={(e) => setTrackingModal({ ...trackingModal, note: e.target.value })} className="w-full p-2.5 border border-[#D4D4D4] rounded-lg" />
               </div>
            </div>
         </ShopifyModal>

         <ShopifyModal
            open={returnModal.open}
            onClose={() => setReturnModal({ open: false, orderId: '', reason: 'Size Exchange', type: 'exchange', exchangeSize: 'L', exchangeColor: 'Obsidian' })}
            title="Create Return / Exchange Request"
            footer={(
               <>
                  <button type="button" onClick={() => setReturnModal({ open: false, orderId: '', reason: 'Size Exchange', type: 'exchange', exchangeSize: 'L', exchangeColor: 'Obsidian' })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={createReturnReq} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Create RMA</button>
               </>
            )}
         >
            <div className="space-y-3">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Select Customer Order</label>
                  <select value={returnModal.orderId} onChange={(e) => setReturnModal({ ...returnModal, orderId: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                     {orders.map((o) => <option key={o._id} value={o._id}>{o.orderNumber} · {o.shippingAddress?.firstName || o.email}</option>)}
                  </select>
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">RMA Type</label>
                     <select value={returnModal.type} onChange={(e) => setReturnModal({ ...returnModal, type: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                        <option value="exchange">Size / Color Exchange</option>
                        <option value="return">Full Return & Refund</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Reason</label>
                     <input type="text" value={returnModal.reason} onChange={(e) => setReturnModal({ ...returnModal, reason: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
               </div>
            </div>
         </ShopifyModal>

         <ShopifyModal
            open={inspectModal.open}
            onClose={() => setInspectModal({ open: false, ret: null, status: 'completed', disposition: 'restock', createExchange: true })}
            title={`Inspect Return · ${inspectModal.ret?.returnNumber || ''}`}
            footer={(
               <>
                  <button type="button" onClick={() => setInspectModal({ open: false, ret: null, status: 'completed', disposition: 'restock', createExchange: true })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={submitInspectReturn} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Apply Disposition</button>
               </>
            )}
         >
            <div className="space-y-3">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Workflow Stage</label>
                  <select value={inspectModal.status} onChange={(e) => setInspectModal({ ...inspectModal, status: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg capitalize">
                     {RETURN_STATUSES.map((st) => <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>)}
                  </select>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Physical Inspection Disposition</label>
                  <select value={inspectModal.disposition} onChange={(e) => setInspectModal({ ...inspectModal, disposition: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                     <option value="restock">Restock into Sellable Inventory</option>
                     <option value="damaged">Mark Damaged / Defective (Write-off)</option>
                     <option value="dispose">Dispose</option>
                  </select>
               </div>
               {inspectModal.ret?.type === 'exchange' && (
                  <label className="inline-flex items-center gap-2 text-[12.5px] font-medium cursor-pointer">
                     <input type="checkbox" checked={inspectModal.createExchange} onChange={(e) => setInspectModal({ ...inspectModal, createExchange: e.target.checked })} />
                     Automatically generate linked Exchange Replacement Order (#LS-EX...)
                  </label>
               )}
            </div>
         </ShopifyModal>

         <ShopifyModal
            open={codModal.open}
            onClose={() => setCodModal({ open: false, selectedOrderIds: [], courierCharges: 450, actualRemittance: 0, reference: '', notes: '' })}
            title="Record Fadar Express COD Remittance Batch"
            footer={(
               <>
                  <button type="button" onClick={() => setCodModal({ open: false, selectedOrderIds: [], courierCharges: 450, actualRemittance: 0, reference: '', notes: '' })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={submitCodSettlement} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Reconcile Batch</button>
               </>
            )}
         >
            <div className="space-y-3">
               <p className="text-[12px] text-[#616161]">Including {codModal.selectedOrderIds.length} unsettled COD order(s). Any difference flags a Disputed discrepancy automatically.</p>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Courier Fee Deduction (LKR)</label>
                     <input type="number" value={codModal.courierCharges} onChange={(e) => setCodModal({ ...codModal, courierCharges: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Actual Bank Remittance Received (LKR)</label>
                     <input type="number" value={codModal.actualRemittance} onChange={(e) => setCodModal({ ...codModal, actualRemittance: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Bank Deposit / Statement Reference</label>
                  <input type="text" value={codModal.reference} onChange={(e) => setCodModal({ ...codModal, reference: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
               </div>
            </div>
         </ShopifyModal>
      </div>
   );
}
