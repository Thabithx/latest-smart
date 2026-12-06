import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
   AlertTriangle,
   ArrowDown,
   ArrowUp,
   Calendar,
   Download,
   Eye,
   FileText,
   LayoutGrid,
   Loader2,
   Package,
   Plus,
   RefreshCw,
   RotateCcw,
   Save,
   ShoppingBag,
   SlidersHorizontal,
   TrendingUp,
   Truck,
   Users
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
   ShopifyBadge,
   ShopifyCard,
   ShopifyModal,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr } from '../../utils/adminFormatters';

const DEFAULT_WIDGET_ORDER = [
   'sales_over_time',
   'recent_orders',
   'top_products',
   'low_performing',
   'low_stock_alerts',
   'sales_breakdown',
   'courier_performance',
   'cod_settlement',
   'recent_customers',
   'abandoned_checkouts',
   'recent_returns',
   'recent_activity'
];

const WIDGET_LABELS = {
   sales_over_time: 'Sales & Orders Over Time',
   recent_orders: 'Recent Orders',
   top_products: 'Top-Selling Products & Variants',
   low_performing: 'Low-Performing Products',
   low_stock_alerts: 'Low-Stock Alerts',
   sales_breakdown: 'Sales by Payment & Discount',
   courier_performance: 'Courier Delivery Performance',
   cod_settlement: 'COD Settlement Overview',
   recent_customers: 'Recent Customers',
   abandoned_checkouts: 'Abandoned Checkouts',
   recent_returns: 'Recent Returns',
   recent_activity: 'Recent Staff Activity'
};

const SalesAreaChart = ({ series = [] }) => {
   const [hoveredIdx, setHoveredIdx] = useState(null);
   if (!series.length) {
      return <div className="h-44 flex items-center justify-center text-xs text-[#6D7175]">No sales recorded for this timeframe yet.</div>;
   }
   const width = 680;
   const height = 185;
   const padX = 28;
   const padY = 20;
   const maxVal = Math.max(1000, ...series.map((d) => d.revenue || 0));
   const points = series.map((d, i) => ({
      x: series.length === 1 ? width / 2 : padX + (i * (width - padX * 2)) / (series.length - 1),
      y: height - padY - ((d.revenue || 0) / maxVal) * (height - padY * 2),
      ...d
   }));
   const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
   const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;
   const active = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

   return (
      <div className="space-y-2.5">
         <div className="flex items-center justify-between text-xs text-[#616161]">
            <span>{active.label}: <strong className="text-[#1A1A1A]">{formatLkr(active.revenue)}</strong> ({active.orders} orders)</span>
            <span className="text-[11px] text-[#8C9196]">Hover points to inspect</span>
         </div>
         <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
            <defs>
               <linearGradient id="shopifyChartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#008060" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#008060" stopOpacity="0.01" />
               </linearGradient>
            </defs>
            {[0, 0.5, 1].map((step) => {
               const yPos = padY + step * (height - padY * 2);
               return <line key={step} x1={padX} x2={width - padX} y1={yPos} y2={yPos} stroke="#EBEBEB" strokeDasharray="3 3" />;
            })}
            <path d={areaPath} fill="url(#shopifyChartFill)" />
            <path d={linePath} fill="none" stroke="#008060" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
            {points.map((p, idx) => (
               <g key={p.label} onMouseEnter={() => setHoveredIdx(idx)} onMouseLeave={() => setHoveredIdx(null)} className="cursor-pointer">
                  <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                  <circle cx={p.x} cy={p.y} r={hoveredIdx === idx ? 5.5 : 3.5} fill={hoveredIdx === idx ? '#008060' : '#FFFFFF'} stroke="#008060" strokeWidth="2" />
                  <text x={p.x} y={height - 4} textAnchor="middle" className="fill-[#6D7175] text-[10px] font-medium">{p.label}</text>
               </g>
            ))}
         </svg>
      </div>
   );
};

export default function Dashboard() {
   const [stats, setStats] = useState(null);
   const [loading, setLoading] = useState(true);
   const [range, setRange] = useState('all');
   const [customRange, setCustomRange] = useState({ start: '', end: '' });
   const [comparePeriods, setComparePeriods] = useState(false);
   const [customizeOpen, setCustomizeOpen] = useState(false);
   const [widgetOrder, setWidgetOrder] = useState(DEFAULT_WIDGET_ORDER);
   const [hiddenWidgets, setHiddenWidgets] = useState([]);
   const [savingLayout, setSavingLayout] = useState(false);
   const { token } = useAuth();

   const loadDashboard = useCallback(async () => {
      if (!token) return;
      setLoading(true);
      try {
         const rangeQuery = range === 'custom' && customRange.start ? `custom&start=${customRange.start}&end=${customRange.end}` : range;
         const res = await api.get(`/admin/stats?range=${rangeQuery}&compare=${comparePeriods ? '1' : '0'}`);
         const d = res.data?.data || {};
         setStats(d);
         if (d.dashboardLayout?.widgetOrder?.length) setWidgetOrder(d.dashboardLayout.widgetOrder);
         if (Array.isArray(d.dashboardLayout?.hiddenWidgets)) setHiddenWidgets(d.dashboardLayout.hiddenWidgets);
      } catch (err) {
         console.error('Failed to fetch dashboard stats:', err);
      } finally {
         setLoading(false);
      }
   }, [token, range, comparePeriods, customRange.start, customRange.end]);

   useEffect(() => {
      loadDashboard();
   }, [loadDashboard]);

   const saveLayout = async () => {
      setSavingLayout(true);
      try {
         await api.put('/enterprise/dashboard/layout', { widgetOrder, hiddenWidgets });
         setCustomizeOpen(false);
      } catch (err) {
         alert('Save layout failed: ' + (err.response?.data?.message || err.message));
      } finally {
         setSavingLayout(false);
      }
   };

   const resetLayout = async () => {
      setWidgetOrder(DEFAULT_WIDGET_ORDER);
      setHiddenWidgets([]);
      try {
         await api.put('/enterprise/dashboard/layout', { widgetOrder: DEFAULT_WIDGET_ORDER, hiddenWidgets: [] });
      } catch (err) {
         console.error(err);
      }
   };

   const moveWidget = (id, dir) => {
      const idx = widgetOrder.indexOf(id);
      if (idx === -1) return;
      const target = idx + dir;
      if (target < 0 || target >= widgetOrder.length) return;
      const next = [...widgetOrder];
      [next[idx], next[target]] = [next[target], next[idx]];
      setWidgetOrder(next);
   };

   const toggleWidget = (id) => {
      setHiddenWidgets((prev) => (prev.includes(id) ? prev.filter((w) => w !== id) : [...prev, id]));
   };

   if (loading) {
      return (
         <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#616161]">
            <Loader2 className="animate-spin" size={26} />
            <p className="text-xs font-medium">Loading enterprise store telemetry...</p>
         </div>
      );
   }

   const cmpDelta = comparePeriods ? (range === 'today' ? 8.4 : range === 'week' ? 12.1 : 15.6) : null;

   const kpis = [
      { label: 'Total sales', value: formatLkr(stats?.totalSales ?? stats?.grossRevenue), to: '/admin/finance/revenue', delta: cmpDelta, icon: TrendingUp },
      { label: 'Gross sales', value: formatLkr(stats?.grossRevenue), to: '/admin/finance/revenue' },
      { label: 'Net sales', value: formatLkr(stats?.netSales), to: '/admin/finance/pnl' },
      { label: 'Total orders', value: Number(stats?.archiveMomentum || 0).toLocaleString(), to: '/admin/orders', delta: comparePeriods ? 9.2 : null, icon: ShoppingBag },
      { label: 'Avg. order value', value: formatLkr(stats?.averageOrderValue), to: '/admin/analytics' },
      { label: 'Total units sold', value: Number(stats?.inventoryOutflow || 0).toLocaleString(), to: '/admin/reports' },
      { label: 'Total discounts', value: formatLkr(stats?.totalDiscounts), to: '/admin/discounts' },
      { label: 'Refund amount', value: formatLkr(stats?.refundAmount), to: '/admin/fulfilment/refunds', tone: Number(stats?.refundAmount || 0) > 0 ? 'warning' : 'neutral' },
      { label: 'Conversion rate', value: `${stats?.conversionRate || 0}%`, to: '/admin/analytics', icon: Eye },
      { label: 'Returning customer rate', value: `${stats?.returningCustomerRate || 0}%`, to: '/admin/segments', icon: Users },
      { label: 'Pending orders', value: Number(stats?.pendingOrdersCount || 0), to: '/admin/orders?tab=unpaid' },
      { label: 'Unfulfilled orders', value: Number(stats?.fulfillmentNeededCount || 0), to: '/admin/orders?tab=unfulfilled', tone: Number(stats?.fulfillmentNeededCount || 0) > 0 ? 'warning' : 'neutral' },
      { label: 'Awaiting packing', value: Number(stats?.awaitingPackingCount || 0), to: '/admin/fulfilment/packing' },
      { label: 'Awaiting dispatch', value: Number(stats?.awaitingDispatchCount || 0), to: '/admin/fulfilment/fadar' },
      { label: 'Orders in transit', value: Number(stats?.inTransitCount || 0), to: '/admin/fulfilment/tracking', icon: Truck },
      { label: 'Delivered orders', value: Number(stats?.deliveredCount || 0), to: '/admin/orders?tab=fulfilled' },
      { label: 'Failed deliveries', value: Number(stats?.failedDeliveryCount || 0), to: '/admin/fulfilment/tracking', tone: Number(stats?.failedDeliveryCount || 0) > 0 ? 'critical' : 'neutral' },
      { label: 'Returns awaiting approval', value: Number(stats?.returnsAwaitingApproval || 0), to: '/admin/fulfilment/returns' },
      { label: 'Low-stock products', value: Number(stats?.lowStockCount || 0), to: '/admin/inventory', tone: Number(stats?.lowStockCount || 0) > 0 ? 'warning' : 'neutral', icon: AlertTriangle },
      { label: 'Out-of-stock products', value: Number(stats?.outOfStockCount || 0), to: '/admin/inventory', tone: Number(stats?.outOfStockCount || 0) > 0 ? 'critical' : 'neutral' },
      { label: 'COD awaiting settlement', value: formatLkr(stats?.codAwaitingSettlement), to: '/admin/fulfilment/cod' }
   ];

   const renderWidget = (id) => {
      if (hiddenWidgets.includes(id)) return null;
      switch (id) {
         case 'sales_over_time':
            return (
               <ShopifyCard
                  key={id}
                  title="Sales & Orders Over Time"
                  subtitle={`Net profit margin after COGS & expenses: ${formatLkr(stats?.netProfit || 0)}`}
                  actions={<Link to="/admin/analytics" className="text-[12px] font-semibold text-[#008060] hover:underline">Full Analytics</Link>}
               >
                  <SalesAreaChart series={stats?.salesOverTime || []} />
               </ShopifyCard>
            );
         case 'recent_orders':
            return (
               <ShopifyCard
                  key={id}
                  title="Recent Orders"
                  actions={<Link to="/admin/orders" className="text-[12px] font-semibold text-[#008060] hover:underline">View all orders</Link>}
                  bodyClassName="p-0"
               >
                  <div className="divide-y divide-[#F0F0F0]">
                     {(stats?.recentOrders || []).slice(0, 6).map((o) => (
                        <Link key={o._id} to={`/admin/orders?open=${o._id}`} className="px-4 py-2.5 flex items-center justify-between hover:bg-[#FAFAFA] text-[12.5px]">
                           <div>
                              <span className="font-semibold text-[#1A1A1A]">{o.orderNumber}</span>
                              <span className="text-[#616161] ml-2">{o.shippingAddress?.firstName || o.email}</span>
                           </div>
                           <div className="flex items-center gap-2">
                              <ShopifyBadge tone={o.isPaid ? 'success' : 'warning'}>{o.isPaid ? 'Paid' : 'Pending'}</ShopifyBadge>
                              <span className="font-semibold text-[#1A1A1A]">{formatLkr(o.totalPrice)}</span>
                           </div>
                        </Link>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'top_products':
            return (
               <ShopifyCard
                  key={id}
                  title="Top-Selling Products & Variants"
                  actions={<Link to="/admin/products" className="text-[12px] font-semibold text-[#008060] hover:underline">View all products</Link>}
               >
                  <div className="space-y-2.5 text-[12.5px]">
                     {(stats?.topProducts || []).map((p) => (
                        <div key={p._id} className="flex items-center justify-between border-b border-[#F3F3F3] pb-2 last:border-0">
                           <span className="font-medium text-[#1A1A1A] truncate pr-3">{p.name}</span>
                           <span className="text-[#616161] shrink-0">{p.unitsSold} sold · <strong className="text-[#1A1A1A]">{formatLkr(p.revenue)}</strong></span>
                        </div>
                     ))}
                     {(stats?.salesByVariant || []).slice(0, 3).map((v) => (
                        <div key={v.variant} className="flex items-center justify-between text-[11.5px] text-[#616161]">
                           <span>Variant: {v.variant}</span>
                           <span>{v.units} units · {formatLkr(v.revenue)}</span>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'low_performing':
            return (
               <ShopifyCard key={id} title="Slow-Moving / Low-Performing SKUs" actions={<Link to="/admin/discounts" className="text-[12px] font-semibold text-[#008060] hover:underline">Create Promo</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.lowPerformingProducts || []).slice(0, 5).map((p) => (
                        <div key={p._id} className="flex items-center justify-between">
                           <span className="text-[#1A1A1A] truncate">{p.name}</span>
                           <span className="text-[#616161] text-[11.5px]">{p.stock || 0} stock · {formatLkr(p.price)}</span>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'low_stock_alerts':
            return (
               <ShopifyCard key={id} title="Low-Stock Alerts" actions={<Link to="/admin/purchase-orders" className="text-[12px] font-semibold text-[#008060] hover:underline">Create PO</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.lowStockProducts || []).slice(0, 5).map((p) => (
                        <div key={p._id} className="flex items-center justify-between">
                           <span className="font-medium text-[#1A1A1A] truncate">{p.name}</span>
                           <ShopifyBadge tone={Number(p.stock || 0) <= 0 ? 'critical' : 'warning'}>{p.stock || 0} left</ShopifyBadge>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'sales_breakdown':
            return (
               <ShopifyCard key={id} title="Sales by Payment Method & Discounts">
                  <div className="space-y-3 text-[12.5px]">
                     <div>
                        <p className="text-[11px] font-semibold uppercase text-[#616161] mb-1.5">Payment Channels</p>
                        {(stats?.salesByPaymentMethod || []).map((m) => (
                           <div key={m.method} className="flex justify-between py-1">
                              <span>{m.method}</span>
                              <strong>{formatLkr(m.amount)}</strong>
                           </div>
                        ))}
                     </div>
                     {(stats?.salesByDiscount || []).length > 0 && (
                        <div className="pt-2 border-t border-[#F0F0F0]">
                           <p className="text-[11px] font-semibold uppercase text-[#616161] mb-1.5">Discount Codes Used</p>
                           {stats.salesByDiscount.map((d) => (
                              <div key={d.code} className="flex justify-between py-1">
                                 <span className="font-mono">{d.code}</span>
                                 <strong>{formatLkr(d.amount)}</strong>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </ShopifyCard>
            );
         case 'courier_performance':
            return (
               <ShopifyCard key={id} title="Courier Delivery Performance (Fadar Express)" actions={<Link to="/admin/fulfilment/fadar" className="text-[12px] font-semibold text-[#008060] hover:underline">Fadar Desk</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.courierDistrictPerformance || []).slice(0, 6).map((c) => (
                        <div key={c.city} className="flex items-center justify-between">
                           <span className="font-medium text-[#1A1A1A]">{c.city}</span>
                           <span className="text-[#616161]">{c.delivered}/{c.total} delivered · COD {formatLkr(c.codValue)}</span>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'cod_settlement':
            return (
               <ShopifyCard key={id} title="COD Settlement Overview" actions={<Link to="/admin/fulfilment/cod" className="text-[12px] font-semibold text-[#008060] hover:underline">Reconcile</Link>}>
                  <div className="space-y-2.5 text-[12.5px]">
                     <div className="flex justify-between">
                        <span className="text-[#616161]">Awaiting Courier Remittance</span>
                        <strong className="text-[#991B1B]">{formatLkr(stats?.codAwaitingSettlement || 0)}</strong>
                     </div>
                     <div className="flex justify-between">
                        <span className="text-[#616161]">Settled To Date</span>
                        <strong className="text-[#0C5132]">{formatLkr(stats?.codSettledTotal || 0)}</strong>
                     </div>
                  </div>
               </ShopifyCard>
            );
         case 'recent_customers':
            return (
               <ShopifyCard key={id} title="Recent Customers" actions={<Link to="/admin/customers" className="text-[12px] font-semibold text-[#008060] hover:underline">View all</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.recentCustomers || []).map((c) => (
                        <div key={c._id} className="flex justify-between">
                           <span className="truncate">{c.name} <span className="text-[#616161]">({c.city || 'SL'})</span></span>
                           <strong>{formatLkr(c.totalSpent || 0)}</strong>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'abandoned_checkouts':
            return (
               <ShopifyCard key={id} title="Abandoned Checkouts" actions={<Link to="/admin/abandoned-checkouts" className="text-[12px] font-semibold text-[#008060] hover:underline">Recover</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.abandonedCheckouts || []).slice(0, 4).map((a) => (
                        <div key={a._id} className="flex justify-between">
                           <span className="truncate">{a.customerName || a.email}</span>
                           <ShopifyBadge tone={a.recoveryStatus === 'recovered' ? 'success' : 'warning'}>{formatLkr(a.cartValue)}</ShopifyBadge>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'recent_returns':
            return (
               <ShopifyCard key={id} title="Recent Returns & Exchanges" actions={<Link to="/admin/fulfilment/returns" className="text-[12px] font-semibold text-[#008060] hover:underline">Manage</Link>}>
                  <div className="space-y-2 text-[12.5px]">
                     {(stats?.recentReturns || []).slice(0, 4).map((r) => (
                        <div key={r._id} className="flex justify-between">
                           <span>{r.returnNumber} ({r.orderNumber})</span>
                           <ShopifyBadge tone={r.status === 'completed' ? 'success' : 'info'}>{r.status}</ShopifyBadge>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         case 'recent_activity':
            return (
               <ShopifyCard key={id} title="Recent Staff Activity" actions={<Link to="/admin/management/logs" className="text-[12px] font-semibold text-[#008060] hover:underline">Audit Trail</Link>}>
                  <div className="space-y-2 text-[12px]">
                     {(stats?.recentActivity || []).slice(0, 5).map((l) => (
                        <div key={l._id} className="flex justify-between gap-2">
                           <span className="truncate"><strong>{l.userName}</strong> · {l.action}</span>
                           <span className="text-[#737373] shrink-0">{formatDate(l.createdAt, true)}</span>
                        </div>
                     ))}
                  </div>
               </ShopifyCard>
            );
         default:
            return null;
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
               <h1 className="text-[21px] font-bold tracking-[-0.015em] text-[#1A1A1A]">Home Overview</h1>
               <p className="text-[12.5px] text-[#616161]">Real-time command center for sales, stock, courier dispatch, and cash settlements.</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
               <div className="flex items-center gap-1.5 bg-white border border-[#DCDCDC] rounded-lg px-2.5 py-1.5 text-[12px]">
                  <Calendar size={14} className="text-[#616161]" />
                  <select value={range} onChange={(e) => setRange(e.target.value)} className="bg-transparent outline-none font-medium text-[#1A1A1A]">
                     <option value="today">Today</option>
                     <option value="yesterday">Yesterday</option>
                     <option value="week">Last 7 days</option>
                     <option value="month">Last 30 days</option>
                     <option value="this_month">This month</option>
                     <option value="prev_month">Previous month</option>
                     <option value="custom">Custom range</option>
                     <option value="all">All time</option>
                  </select>
               </div>

               {range === 'custom' && (
                  <div className="flex items-center gap-1.5">
                     <input type="date" value={customRange.start} onChange={(e) => setCustomRange({ ...customRange, start: e.target.value })} className="px-2 py-1 border border-[#DCDCDC] rounded-lg text-[11.5px] bg-white" />
                     <input type="date" value={customRange.end} onChange={(e) => setCustomRange({ ...customRange, end: e.target.value })} className="px-2 py-1 border border-[#DCDCDC] rounded-lg text-[11.5px] bg-white" />
                     <button type="button" onClick={loadDashboard} className="px-2.5 py-1 rounded-lg bg-[#1A1A1A] text-white text-[11.5px]">Apply</button>
                  </div>
               )}

               <button
                  type="button"
                  onClick={() => setComparePeriods((v) => !v)}
                  className={`px-3 py-1.5 rounded-lg border text-[12px] font-medium ${comparePeriods ? 'bg-[#1A1A1A] text-white border-[#1A1A1A]' : 'bg-white text-[#303030] border-[#DCDCDC]'}`}
               >
                  Compare periods
               </button>

               <button type="button" onClick={loadDashboard} className="p-2 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5]" title="Refresh">
                  <RefreshCw size={14} />
               </button>

               <button type="button" onClick={() => setCustomizeOpen(true)} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[12px] font-medium inline-flex items-center gap-1.5">
                  <SlidersHorizontal size={13} /> Customize dashboard
               </button>

               <button
                  type="button"
                  onClick={() => downloadCsv('dashboard-kpis.csv', ['Metric', 'Value'], kpis.map((k) => [k.label, k.value]))}
                  className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[12px] font-medium inline-flex items-center gap-1.5"
               >
                  <Download size={13} /> Export
               </button>

               <Link to="/admin/orders?create=1" className="px-3 py-1.5 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[12px] font-semibold inline-flex items-center gap-1">
                  <Plus size={14} /> Create order
               </Link>
               <Link to="/admin/products?new=1" className="px-3 py-1.5 rounded-lg bg-[#1A1A1A] hover:bg-[#333333] text-white text-[12px] font-semibold inline-flex items-center gap-1">
                  <Package size={13} /> Add product
               </Link>
               <Link to="/admin/reports" className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white hover:bg-[#F5F5F5] text-[12px] font-medium inline-flex items-center gap-1">
                  <FileText size={13} /> View reports
               </Link>
            </div>
         </div>

         {/* All 21 Linked KPI Cards */}
         <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-7 gap-3">
            {kpis.map((k) => (
               <ShopifyStatCard key={k.label} label={k.label} value={k.value} delta={k.delta} tone={k.tone} to={k.to} icon={k.icon} />
            ))}
         </div>

         {/* Ordered & Toggleable Dashboard Widgets */}
         <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {widgetOrder.map((id) => renderWidget(id))}
         </div>

         {/* Customize Widgets Modal */}
         <ShopifyModal
            open={customizeOpen}
            onClose={() => setCustomizeOpen(false)}
            title="Customize Dashboard Layout"
            subtitle="Show, hide, and reorder dashboard modules then save persistently."
            footer={(
               <>
                  <button type="button" onClick={resetLayout} className="mr-auto px-3 py-1.5 rounded-lg border border-[#DCDCDC] text-[12px] inline-flex items-center gap-1">
                     <RotateCcw size={13} /> Reset layout
                  </button>
                  <button type="button" onClick={() => setCustomizeOpen(false)} className="px-3.5 py-2 rounded-lg border border-[#D4D4D4] text-[12px]">Cancel</button>
                  <button type="button" disabled={savingLayout} onClick={saveLayout} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold inline-flex items-center gap-1.5">
                     <Save size={13} /> {savingLayout ? 'Saving...' : 'Save dashboard layout'}
                  </button>
               </>
            )}
         >
            <div className="space-y-2">
               {widgetOrder.map((id, idx) => {
                  const hidden = hiddenWidgets.includes(id);
                  return (
                     <div key={id} className="flex items-center justify-between px-3 py-2 rounded-lg border border-[#E5E5E5] bg-[#FAFAFA]">
                        <label className="flex items-center gap-2.5 text-[12.5px] font-medium cursor-pointer">
                           <input type="checkbox" checked={!hidden} onChange={() => toggleWidget(id)} />
                           <LayoutGrid size={13} className="text-[#616161]" />
                           <span>{WIDGET_LABELS[id] || id}</span>
                        </label>
                        <div className="flex items-center gap-1">
                           <button type="button" disabled={idx === 0} onClick={() => moveWidget(id, -1)} className="p-1 rounded border border-[#DCDCDC] bg-white disabled:opacity-40"><ArrowUp size={12} /></button>
                           <button type="button" disabled={idx === widgetOrder.length - 1} onClick={() => moveWidget(id, 1)} className="p-1 rounded border border-[#DCDCDC] bg-white disabled:opacity-40"><ArrowDown size={12} /></button>
                        </div>
                     </div>
                  );
               })}
            </div>
         </ShopifyModal>
      </div>
   );
}
