import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, TrendingUp, ShoppingBag, Eye, AlertTriangle } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

const AdminAnalytics = () => {
   const [stats, setStats] = useState(null);
   const [range, setRange] = useState('month');
   const [loading, setLoading] = useState(true);

   useEffect(() => {
      let active = true;
      api.get(`/admin/stats?range=${range}`)
         .then((res) => {
            if (active) setStats(res.data?.data || null);
         })
         .catch(() => {})
         .finally(() => {
            if (active) setLoading(false);
         });
      return () => { active = false; };
   }, [range]);

   const changeRange = (nextRange) => {
      setLoading(true);
      setRange(nextRange);
   };

   return (
      <div className="space-y-6 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Analytics</h1>
               <p className="text-xs text-[#616161] mt-0.5">Live sales performance, conversion metrics, and low-stock monitoring.</p>
            </div>
            <div className="inline-flex bg-white border border-[#DCDCDC] rounded-lg p-0.5">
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
                     onClick={() => changeRange(r.id)}
                     className={cn(
                        "px-2.5 py-1 text-xs font-medium rounded-md",
                        range === r.id ? "bg-[#1A1A1A] text-white" : "text-[#616161]"
                     )}
                  >
                     {r.label}
                  </button>
               ))}
            </div>
         </div>

         {loading ? (
            <div className="p-16 text-center text-xs text-[#6D7175]">Calculating analytics...</div>
         ) : (
            <>
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Gross sales</span>
                        <TrendingUp size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2">
                        LKR {(stats?.grossRevenue || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        Net LKR {(stats?.netSales || 0).toLocaleString()}
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Online store sessions</span>
                        <Eye size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2">
                        {(stats?.visitorCount || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        {stats?.conversionRate || 0}% conversion rate
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Average order value</span>
                        <BarChart3 size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2">
                        LKR {(stats?.averageOrderValue || 0).toLocaleString()}
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Total orders</span>
                        <ShoppingBag size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2">
                        {(stats?.archiveMomentum || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        {stats?.inventoryOutflow || 0} units dispatched
                     </p>
                  </div>
               </div>

               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Top Products */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <h2 className="text-sm font-semibold text-[#1A1A1A]">Top selling products</h2>
                     <div className="divide-y divide-[#F1F1F1]">
                        {(stats?.topProducts || []).map((p) => (
                           <div key={p._id} className="py-2.5 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-3">
                                 <img src={p.image || '/images/products/tee-black.jpg'} alt="" className="w-8 h-9 object-cover rounded border border-[#E3E3E3]" />
                                 <div>
                                    <p className="font-medium text-[#1A1A1A]">{p.name}</p>
                                    <p className="text-[11px] text-[#6D7175]">{p.unitsSold} units sold</p>
                                 </div>
                              </div>
                              <span className="font-semibold text-[#1A1A1A] tabular-nums">
                                 LKR {Number(p.revenue || 0).toLocaleString()}
                              </span>
                           </div>
                        ))}
                     </div>
                  </div>

                  {/* Low Stock Products Alert */}
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                           <AlertTriangle size={15} className="text-amber-600" /> Low stock alerts
                        </h2>
                        <Link to="/admin/inventory" className="text-xs font-medium text-[#008060] hover:underline">
                           Adjust stock
                        </Link>
                     </div>
                     <div className="divide-y divide-[#F1F1F1]">
                        {(stats?.lowStockProducts || []).length === 0 ? (
                           <p className="py-8 text-center text-xs text-[#6D7175]">All catalog stock levels are healthy.</p>
                        ) : (
                           stats.lowStockProducts.map((p) => (
                              <div key={p._id} className="py-2.5 flex items-center justify-between text-xs">
                                 <span className="font-medium text-[#1A1A1A]">{p.name}</span>
                                 <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-medium">
                                    {p.stock} remaining
                                 </span>
                              </div>
                           ))
                        )}
                     </div>
                  </div>
               </div>
            </>
         )}
      </div>
   );
};

export default AdminAnalytics;
