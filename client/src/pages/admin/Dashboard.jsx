import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
   TrendingUp,
   ShoppingBag,
   Users,
   Eye,
   ArrowRight,
   Loader2,
   PackageCheck,
   FileText,
   AlertTriangle,
   Plus
} from 'lucide-react';
import { cn } from '../../utils/cn';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const SalesAreaChart = ({ series = [] }) => {
   const [hoveredIdx, setHoveredIdx] = useState(null);

   if (!series.length) {
      return (
         <div className="h-52 flex items-center justify-center text-xs text-[#6D7175]">
            No sales recorded for this timeframe yet.
         </div>
      );
   }

   const width = 680;
   const height = 190;
   const padX = 28;
   const padY = 22;
   const maxVal = Math.max(1000, ...series.map((d) => d.revenue || 0));

   const points = series.map((d, i) => {
      const x = series.length === 1
         ? width / 2
         : padX + (i * (width - padX * 2)) / (series.length - 1);
      const y = height - padY - ((d.revenue || 0) / maxVal) * (height - padY * 2);
      return { x, y, ...d };
   });

   const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
   const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padY} L ${points[0].x} ${height - padY} Z`;

   const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

   return (
      <div className="space-y-3">
         <div className="flex items-center justify-between text-xs text-[#616161]">
            <span>
               {activePoint.label}: <strong className="text-[#1A1A1A]">LKR {Number(activePoint.revenue).toLocaleString()}</strong> ({activePoint.orders} orders)
            </span>
            <span className="text-[11px] text-[#8C9196]">Hover points to inspect</span>
         </div>

         <div className="relative w-full overflow-hidden">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44 overflow-visible">
               <defs>
                  <linearGradient id="shopifyChartFill" x1="0" y1="0" x2="0" y2="1">
                     <stop offset="0%" stopColor="#008060" stopOpacity="0.18" />
                     <stop offset="100%" stopColor="#008060" stopOpacity="0.01" />
                  </linearGradient>
               </defs>

               {[0, 0.5, 1].map((step) => {
                  const yPos = padY + step * (height - padY * 2);
                  return (
                     <line
                        key={step}
                        x1={padX}
                        x2={width - padX}
                        y1={yPos}
                        y2={yPos}
                        stroke="#EBEBEB"
                        strokeDasharray="3 3"
                     />
                  );
               })}

               <path d={areaPath} fill="url(#shopifyChartFill)" />
               <path d={linePath} fill="none" stroke="#008060" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

               {points.map((p, idx) => {
                  const active = hoveredIdx === idx;
                  return (
                     <g
                        key={p.label}
                        onMouseEnter={() => setHoveredIdx(idx)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                     >
                        <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                        <circle
                           cx={p.x}
                           cy={p.y}
                           r={active ? 5.5 : 3.5}
                           fill={active ? '#008060' : '#FFFFFF'}
                           stroke="#008060"
                           strokeWidth="2"
                        />
                        <text
                           x={p.x}
                           y={height - 4}
                           textAnchor="middle"
                           className="fill-[#6D7175] text-[10px] font-medium"
                        >
                           {p.label}
                        </text>
                     </g>
                  );
               })}
            </svg>
         </div>
      </div>
   );
};

const Dashboard = () => {
   const navigate = useNavigate();
   const [stats, setStats] = useState(null);
   const [loading, setLoading] = useState(true);
   const [range, setRange] = useState('all');
   const { token, user } = useAuth();

   useEffect(() => {
      if (!token) return;
      const fetchStats = async () => {
         setLoading(true);
         try {
            const res = await api.get(`/admin/stats?range=${range}`);
            setStats(res.data.data);
         } catch (err) {
            console.error('Failed to fetch dashboard stats:', err);
         } finally {
            setLoading(false);
         }
      };
      fetchStats();
   }, [token, range]);

   if (loading) {
      return (
         <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 text-[#616161]">
            <Loader2 className="animate-spin" size={26} />
            <p className="text-xs font-medium">Loading store overview...</p>
         </div>
      );
   }

   const kpis = [
      {
         label: 'Total sales',
         value: `LKR ${(stats?.grossRevenue || 0).toLocaleString()}`,
         sub: `Net LKR ${(stats?.netSales || 0).toLocaleString()}`,
         icon: TrendingUp
      },
      {
         label: 'Orders',
         value: (stats?.archiveMomentum || 0).toLocaleString(),
         sub: `${stats?.inventoryOutflow || 0} items sold`,
         icon: ShoppingBag
      },
      {
         label: 'Sessions',
         value: (stats?.visitorCount || 0).toLocaleString(),
         sub: `${stats?.conversionRate || 0}% conversion rate`,
         icon: Eye
      },
      {
         label: 'Avg. order value',
         value: `LKR ${(stats?.averageOrderValue || 0).toLocaleString()}`,
         sub: `${stats?.clientRegistry || 0} registered customers`,
         icon: Users
      }
   ];

   return (
      <div className="space-y-6 pb-16">
         {/* Shopify Home Header */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
               <h1 className="text-xl sm:text-2xl font-semibold text-[#1A1A1A] tracking-tight">
                  Welcome back, {user?.name?.split(' ')[0] || 'Merchant'}
               </h1>
               <p className="text-xs text-[#616161] mt-0.5">
                  Here’s what’s happening with Latest Smart today.
               </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
               <div className="inline-flex bg-white border border-[#DCDCDC] rounded-lg p-0.5 shadow-sm">
                  {[
                     { id: 'today', label: 'Today' },
                     { id: 'week', label: '7d' },
                     { id: 'month', label: '30d' },
                     { id: 'year', label: '1y' },
                     { id: 'all', label: 'All' }
                  ].map((r) => (
                     <button
                        key={r.id}
                        type="button"
                        onClick={() => setRange(r.id)}
                        className={cn(
                           "px-2.5 py-1 text-xs font-medium rounded-md transition-colors",
                           range === r.id
                              ? "bg-[#1A1A1A] text-white"
                              : "text-[#616161] hover:text-[#1A1A1A]"
                        )}
                     >
                        {r.label}
                     </button>
                  ))}
               </div>

               <Link
                  to="/admin/products"
                  className="px-3.5 py-2 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm transition-colors"
               >
                  <Plus size={14} /> Add product
               </Link>
            </div>
         </div>

         {/* Things to do (Action Queue Bar) */}
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
               to="/admin/orders"
               className="bg-white border border-[#E3E3E3] hover:border-[#C4C4C4] rounded-xl p-4 flex items-center justify-between transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
               <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                     <PackageCheck size={18} />
                  </div>
                  <div>
                     <p className="text-sm font-semibold text-[#1A1A1A]">
                        {stats?.fulfillmentNeededCount || 0} orders to fulfill
                     </p>
                     <p className="text-xs text-[#6D7175]">Ready for dispatch & tracking</p>
                  </div>
               </div>
               <ArrowRight size={15} className="text-[#8C9196]" />
            </Link>

            <Link
               to="/admin/orders/drafts"
               className="bg-white border border-[#E3E3E3] hover:border-[#C4C4C4] rounded-xl p-4 flex items-center justify-between transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
               <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center">
                     <FileText size={18} />
                  </div>
                  <div>
                     <p className="text-sm font-semibold text-[#1A1A1A]">
                        {stats?.draftOrdersCount || 0} draft orders
                     </p>
                     <p className="text-xs text-[#6D7175]">Awaiting invoice or payment</p>
                  </div>
               </div>
               <ArrowRight size={15} className="text-[#8C9196]" />
            </Link>

            <Link
               to="/admin/inventory"
               className="bg-white border border-[#E3E3E3] hover:border-[#C4C4C4] rounded-xl p-4 flex items-center justify-between transition-colors shadow-[0_1px_2px_rgba(0,0,0,0.03)]"
            >
               <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
                     <AlertTriangle size={18} />
                  </div>
                  <div>
                     <p className="text-sm font-semibold text-[#1A1A1A]">
                        {stats?.lowStockCount || 0} low stock items
                     </p>
                     <p className="text-xs text-[#6D7175]">Manage variant quantities</p>
                  </div>
               </div>
               <ArrowRight size={15} className="text-[#8C9196]" />
            </Link>
         </div>

         {/* KPI Cards */}
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {kpis.map((item) => {
               const Icon = item.icon;
               return (
                  <div
                     key={item.label}
                     className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-2 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
                  >
                     <div className="flex items-center justify-between text-[#616161]">
                        <span className="text-xs font-medium">{item.label}</span>
                        <Icon size={15} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] tracking-tight tabular-nums">
                        {item.value}
                     </p>
                     <p className="text-[11px] text-[#6D7175]">{item.sub}</p>
                  </div>
               );
            })}
         </div>

         {/* Sales Over Time Chart + Top Channels */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-[#E3E3E3] rounded-xl p-5 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
               <div className="flex items-center justify-between mb-4">
                  <h2 className="text-sm font-semibold text-[#1A1A1A]">Total sales over time</h2>
                  <Link to="/admin/analytics" className="text-xs font-medium text-[#008060] hover:underline">
                     View report
                  </Link>
               </div>
               <SalesAreaChart series={stats?.salesOverTime || []} />
            </div>

            <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 flex flex-col justify-between shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
               <div className="space-y-4">
                  <h2 className="text-sm font-semibold text-[#1A1A1A]">Sales by channel</h2>
                  <div className="space-y-3">
                     {(stats?.channelBreakdown || []).map((ch) => (
                        <div key={ch.channel} className="space-y-1.5">
                           <div className="flex items-center justify-between text-xs">
                              <span className="font-medium text-[#303030]">{ch.channel}</span>
                              <span className="text-[#616161] tabular-nums">
                                 LKR {Number(ch.amount || 0).toLocaleString()} ({ch.percent}%)
                              </span>
                           </div>
                           <div className="h-1.5 rounded-full bg-[#F1F1F1] overflow-hidden">
                              <div
                                 className="h-full bg-[#008060] rounded-full"
                                 style={{ width: `${Math.max(4, ch.percent)}%` }}
                              />
                           </div>
                        </div>
                     ))}
                  </div>
               </div>

               <div className="pt-4 mt-4 border-t border-[#F1F1F1]">
                  <Link
                     to="/admin/discounts"
                     className="text-xs font-medium text-[#008060] hover:underline flex items-center justify-between"
                  >
                     <span>Manage promo codes & discounts</span>
                     <ArrowRight size={13} />
                  </Link>
               </div>
            </div>
         </div>

         {/* Recent Orders & Top Products */}
         <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
               <div className="px-5 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#1A1A1A]">Recent orders</h2>
                  <Link to="/admin/orders" className="text-xs font-medium text-[#008060] hover:underline">
                     View all orders
                  </Link>
               </div>

               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-5 py-3 font-medium">Order</th>
                           <th className="px-4 py-3 font-medium">Customer</th>
                           <th className="px-4 py-3 font-medium">Payment</th>
                           <th className="px-4 py-3 font-medium">Fulfillment</th>
                           <th className="px-4 py-3 font-medium text-right">Total</th>
                           <th className="px-5 py-3 font-medium text-right">Action</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F1F1F1]">
                        {(stats?.recentOrders || []).map((order) => (
                           <tr
                              key={order._id}
                              onClick={() => navigate(`/admin/orders?open=${order._id}`)}
                              className="hover:bg-[#FAFAFA] cursor-pointer transition-colors"
                           >
                              <td className="px-5 py-3 font-semibold text-[#1A1A1A]">
                                 {order.orderNumber || `#${order._id.slice(-5).toUpperCase()}`}
                              </td>
                              <td className="px-4 py-3 text-[#303030]">
                                 {order.shippingAddress?.firstName
                                    ? `${order.shippingAddress.firstName} ${order.shippingAddress.lastName || ''}`
                                    : order.email}
                              </td>
                              <td className="px-4 py-3">
                                 <span className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium",
                                    order.isPaid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"
                                 )}>
                                    {order.isPaid ? 'Paid' : 'Pending'}
                                 </span>
                              </td>
                              <td className="px-4 py-3">
                                 <span className={cn(
                                    "inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                    order.fulfillmentStatus === 'fulfilled' || order.isDelivered
                                       ? "bg-slate-100 text-slate-700"
                                       : "bg-amber-50 text-amber-800"
                                 )}>
                                    {order.fulfillmentStatus || (order.isDelivered ? 'Fulfilled' : 'Unfulfilled')}
                                 </span>
                              </td>
                              <td className="px-4 py-3 text-right font-medium text-[#1A1A1A] tabular-nums">
                                 LKR {Number(order.totalPrice || 0).toLocaleString()}
                              </td>
                              <td className="px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                                 {order.fulfillmentStatus !== 'fulfilled' && !order.isDelivered && order.status !== 'cancelled' ? (
                                    <button
                                       type="button"
                                       onClick={() => navigate(`/admin/orders?open=${order._id}&action=fulfill`)}
                                       className="px-2.5 py-1 rounded-lg bg-[#008060] hover:bg-[#006E52] text-white text-[11px] font-semibold"
                                    >
                                       Fulfill
                                    </button>
                                 ) : (
                                    <button
                                       type="button"
                                       onClick={() => navigate(`/admin/orders?open=${order._id}`)}
                                       className="px-2.5 py-1 rounded-lg border border-[#DCDCDC] hover:bg-[#F6F6F7] text-[#303030] text-[11px] font-medium"
                                    >
                                       View
                                    </button>
                                 )}
                              </td>
                           </tr>
                        ))}
                        {(!stats?.recentOrders || stats.recentOrders.length === 0) && (
                           <tr>
                              <td colSpan="6" className="px-5 py-10 text-center text-[#6D7175]">
                                 No recent orders found.
                              </td>
                           </tr>
                        )}
                     </tbody>
                  </table>
               </div>
            </div>

            {/* Top Products Card */}
            <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
               <div className="px-5 py-4 border-b border-[#EFEFEF] flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#1A1A1A]">Top products</h2>
                  <Link to="/admin/products" className="text-xs font-medium text-[#008060] hover:underline">
                     Manage
                  </Link>
               </div>
               <div className="divide-y divide-[#F1F1F1]">
                  {(stats?.topProducts || []).map((prod) => (
                     <div key={prod._id} className="px-5 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                           <img
                              src={prod.image || '/images/products/tee-black.jpg'}
                              alt=""
                              className="w-9 h-10 object-cover rounded border border-[#E3E3E3] bg-[#F6F6F7] shrink-0"
                           />
                           <div className="min-w-0">
                              <p className="text-xs font-medium text-[#1A1A1A] truncate">{prod.name}</p>
                              <p className="text-[11px] text-[#6D7175]">{prod.unitsSold} units sold</p>
                           </div>
                        </div>
                        <span className="text-xs font-semibold text-[#303030] tabular-nums shrink-0">
                           LKR {Number(prod.revenue || 0).toLocaleString()}
                        </span>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      </div>
   );
};

export default Dashboard;
