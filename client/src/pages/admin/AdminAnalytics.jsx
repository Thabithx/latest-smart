import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
   BarChart3,
   TrendingUp,
   ShoppingBag,
   Eye,
   AlertTriangle,
   Activity,
   Target,
   Search as SearchIcon,
   Smartphone,
   Monitor,
   Globe,
   RefreshCw,
   CheckCircle2,
   Copy,
   Check,
   Flame,
   ArrowUpRight
} from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

const EVENT_BADGE_MAP = {
   PageView: 'bg-slate-100 text-slate-700',
   ViewContent: 'bg-blue-50 text-blue-700',
   ViewCategory: 'bg-indigo-50 text-indigo-700',
   Search: 'bg-amber-50 text-amber-800',
   AddToCart: 'bg-purple-50 text-purple-700',
   InitiateCheckout: 'bg-orange-50 text-orange-700',
   AddPaymentInfo: 'bg-cyan-50 text-cyan-800',
   Purchase: 'bg-emerald-50 text-emerald-700 font-semibold'
};

const AdminAnalytics = () => {
   const [searchParams, setSearchParams] = useSearchParams();
   const initialTab = searchParams.get('tab') === 'pixel' ? 'pixel' : 'overview';

   const [activeTab, setActiveTab] = useState(initialTab);
   const [stats, setStats] = useState(null);
   const [pixelInsights, setPixelInsights] = useState(null);
   const [range, setRange] = useState('month');
   const [loading, setLoading] = useState(true);
   const [copiedFeed, setCopiedFeed] = useState(false);

   useEffect(() => {
      const next = searchParams.get('tab') === 'pixel' ? 'pixel' : 'overview';
      setActiveTab(next);
   }, [searchParams]);

   const fetchAnalytics = useCallback(async () => {
      setLoading(true);
      try {
         const [statsRes, pixelRes] = await Promise.all([
            api.get(`/admin/stats?range=${range}`),
            api.get(`/admin/pixel-insights?range=${range}`)
         ]);
         setStats(statsRes.data?.data || null);
         setPixelInsights(pixelRes.data?.data || null);
      } catch {
         // Fail gracefully in Admin UI
      } finally {
         setLoading(false);
      }
   }, [range]);

   useEffect(() => {
      fetchAnalytics();
   }, [fetchAnalytics]);

   const handleTabSwitch = (nextTab) => {
      setActiveTab(nextTab);
      const next = new URLSearchParams(searchParams);
      if (nextTab === 'pixel') next.set('tab', 'pixel');
      else next.delete('tab');
      setSearchParams(next, { replace: true });
   };

   const apiRoot = (import.meta.env.VITE_API_URL || 'https://latest-smart.onrender.com/api').replace(/\/api\/?$/, '');
   const catalogFeedUrl = `${apiRoot}/facebook-product-feed`;

   const handleCopyFeed = () => {
      navigator.clipboard?.writeText(catalogFeedUrl).catch(() => {});
      setCopiedFeed(true);
      setTimeout(() => setCopiedFeed(false), 1800);
   };

   const deviceTotal = (pixelInsights?.deviceCounts?.mobile || 0) +
      (pixelInsights?.deviceCounts?.desktop || 0) +
      (pixelInsights?.deviceCounts?.tablet || 0);

   return (
      <div className="space-y-6 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Analytics &amp; Meta Pixel Intelligence</h1>
               <p className="text-xs text-[#616161] mt-0.5">
                  Sales performance, Meta Pixel funnel conversion, retargeting signals, and live shopper activity.
               </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
               <button
                  type="button"
                  onClick={fetchAnalytics}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#DCDCDC] rounded-lg text-xs font-medium text-[#1A1A1A] hover:bg-[#F7F7F7]"
               >
                  <RefreshCw size={13} /> Refresh
               </button>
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
                        onClick={() => setRange(r.id)}
                        className={cn(
                           'px-2.5 py-1 text-xs font-medium rounded-md',
                           range === r.id ? 'bg-[#1A1A1A] text-white' : 'text-[#616161]'
                        )}
                     >
                        {r.label}
                     </button>
                  ))}
               </div>
            </div>
         </div>

         {/* Sub-Navigation Tabs */}
         <div className="flex items-center gap-1 border-b border-[#E3E3E3]">
            <button
               type="button"
               onClick={() => handleTabSwitch('overview')}
               className={cn(
                  'px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5',
                  activeTab === 'overview'
                     ? 'border-[#1A1A1A] text-[#1A1A1A]'
                     : 'border-transparent text-[#616161] hover:text-[#1A1A1A]'
               )}
            >
               <BarChart3 size={14} /> Store Sales &amp; Stock
            </button>
            <button
               type="button"
               onClick={() => handleTabSwitch('pixel')}
               className={cn(
                  'px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors inline-flex items-center gap-1.5',
                  activeTab === 'pixel'
                     ? 'border-[#008060] text-[#008060]'
                     : 'border-transparent text-[#616161] hover:text-[#1A1A1A]'
               )}
            >
               <Activity size={14} /> Meta Pixel Funnel &amp; Shopper Activity
            </button>
         </div>

         {loading ? (
            <div className="p-16 text-center text-xs text-[#6D7175]">Calculating live store intelligence...</div>
         ) : activeTab === 'overview' ? (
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
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <h2 className="text-sm font-semibold text-[#1A1A1A]">Top selling products</h2>
                     <div className="divide-y divide-[#F1F1F1]">
                        {(stats?.topProducts || []).map((p) => (
                           <div key={p._id} className="py-2.5 flex items-center justify-between text-xs">
                              <div className="flex items-center gap-3">
                                 <img src={p.image || '/images/products/tee-black-thumb.webp'} alt="" className="w-8 h-9 object-cover rounded border border-[#E3E3E3]" />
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
         ) : (
            <div className="space-y-6">
               {/* Meta Pixel Health & Dynamic Catalog Bar */}
               <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1">
                     <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold">
                           <CheckCircle2 size={12} /> Meta Pixel Active: {pixelInsights?.pixelId || '1388521279443283'}
                        </span>
                        <span className={cn(
                           'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium',
                           pixelInsights?.capiTokenConfigured
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                        )}>
                           {pixelInsights?.capiTokenConfigured
                              ? 'Server Conversions API (CAPI) Deduplication: Active'
                              : 'Server Telemetry Active (Add META_CAPI_ACCESS_TOKEN on server for direct Meta CAPI)'}
                        </span>
                     </div>
                     <p className="text-xs text-[#616161]">
                        Tracks PageView, ViewContent, ViewCategory, Search, AddToCart, InitiateCheckout, AddPaymentInfo &amp; Purchase with eventID deduplication and personalized recommendations.
                     </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                     <button
                        type="button"
                        onClick={handleCopyFeed}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#F6F6F7] hover:bg-[#EBEBED] border border-[#DCDCDC] rounded-lg text-xs font-medium text-[#1A1A1A]"
                     >
                        {copiedFeed ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
                        {copiedFeed ? 'Copied Meta Catalog Feed URL' : 'Copy Meta Catalog Feed'}
                     </button>
                     <Link
                        to="/admin/settings/integrations"
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#1A1A1A] text-white rounded-lg text-xs font-medium hover:bg-black"
                     >
                        Pixel Settings <ArrowUpRight size={12} />
                     </Link>
                  </div>
               </div>

               {/* KPI Summary Cards */}
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Total Pixel Events</span>
                        <Activity size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2 tabular-nums">
                        {(pixelInsights?.totalEvents || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        {pixelInsights?.capiDispatchedEvents || 0} synced via CAPI
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Active Unique Shoppers</span>
                        <Target size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2 tabular-nums">
                        {(pixelInsights?.uniqueVisitors || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        Cross-session affinity tracked
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Attributed Purchase Value</span>
                        <TrendingUp size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2 tabular-nums">
                        LKR {(pixelInsights?.trackedRevenue || 0).toLocaleString()}
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        Deduplicated checkout events
                     </p>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5">
                     <div className="flex items-center justify-between text-xs text-[#616161]">
                        <span>Mobile vs Desktop Split</span>
                        <Smartphone size={14} />
                     </div>
                     <p className="text-2xl font-semibold text-[#1A1A1A] mt-2 tabular-nums">
                        {deviceTotal > 0 ? Math.round(((pixelInsights?.deviceCounts?.mobile || 0) / deviceTotal) * 100) : 0}% Mobile
                     </p>
                     <p className="text-[11px] text-[#6D7175] mt-1">
                        {(pixelInsights?.deviceCounts?.desktop || 0)} desktop · {(pixelInsights?.deviceCounts?.mobile || 0)} mobile
                     </p>
                  </div>
               </div>

               {/* Conversion Funnel + Traffic & Devices */}
               <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2 bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                     <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#1A1A1A]">Customer Conversion Funnel</h2>
                        <span className="text-[11px] text-[#6D7175]">Stage-to-stage retention</span>
                     </div>
                     <div className="space-y-3">
                        {(pixelInsights?.funnel || []).map((stage) => {
                           const maxCount = Math.max(1, pixelInsights?.funnel?.[0]?.count || pixelInsights?.funnel?.[1]?.count || 1);
                           const widthPct = stage.count > 0 ? Math.max(8, Math.round((stage.count / maxCount) * 100)) : 2;
                           return (
                              <div key={stage.event} className="space-y-1">
                                 <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-[#1A1A1A]">
                                       {stage.step} <span className="text-[#6D7175] font-mono text-[10px]">({stage.event})</span>
                                    </span>
                                    <span className="font-semibold text-[#1A1A1A] tabular-nums">
                                       {stage.count.toLocaleString()} <span className="text-[#008060] font-normal ml-1">({stage.rate}%)</span>
                                    </span>
                                 </div>
                                 <div className="w-full h-2.5 bg-[#F1F1F2] rounded-full overflow-hidden">
                                    <div
                                       className="h-full bg-[#008060] rounded-full transition-all duration-500"
                                       style={{ width: `${Math.min(100, widthPct)}%` }}
                                    />
                                 </div>
                              </div>
                           );
                        })}
                     </div>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-5">
                     <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                        <Globe size={15} className="text-[#008060]" /> Acquisition &amp; Sources
                     </h2>
                     <div className="space-y-2.5">
                        {(pixelInsights?.trafficSources || []).length === 0 ? (
                           <p className="text-xs text-[#6D7175] py-4">No referral signals captured yet.</p>
                        ) : (
                           pixelInsights.trafficSources.map((src) => (
                              <div key={src.source} className="flex items-center justify-between text-xs">
                                 <span className="font-medium text-[#1A1A1A]">{src.source}</span>
                                 <span className="text-[#616161] tabular-nums">{src.count} events ({src.percent}%)</span>
                              </div>
                           ))
                        )}
                     </div>

                     <div className="pt-4 border-t border-[#EEEEEE] space-y-2">
                        <h3 className="text-xs font-semibold text-[#1A1A1A]">Top Demand Categories</h3>
                        <div className="flex flex-wrap gap-1.5">
                           {(pixelInsights?.topCategories || []).length === 0 ? (
                              <span className="text-xs text-[#6D7175]">Collecting category signals...</span>
                           ) : (
                              pixelInsights.topCategories.map((c) => (
                                 <span key={c.category} className="px-2.5 py-1 rounded-md bg-[#F4F5F6] text-[11px] font-medium text-[#1A1A1A]">
                                    {c.category} ({c.views}v / {c.carts}c)
                                 </span>
                              ))
                           )}
                        </div>
                     </div>
                  </div>
               </div>

               {/* Retargeting Boost Picks + Top Search Terms */}
               <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
                     <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                           <Flame size={15} className="text-[#D71920]" /> Meta Retargeting &amp; Ad Boost Picks
                        </h2>
                        <span className="text-[11px] text-[#6D7175]">High intent / viewed most</span>
                     </div>
                     <div className="divide-y divide-[#F1F1F1]">
                        {(pixelInsights?.retargetingOpportunities || []).length === 0 ? (
                           <p className="py-6 text-center text-xs text-[#6D7175]">Browse products on storefront to populate live demand scores.</p>
                        ) : (
                           pixelInsights.retargetingOpportunities.map((item) => (
                              <div key={item.productId || item.name} className="py-2.5 flex items-center justify-between text-xs gap-2">
                                 <div className="min-w-0">
                                    <p className="font-medium text-[#1A1A1A] truncate">{item.name}</p>
                                    <p className="text-[11px] text-[#6D7175]">
                                       {item.views} views · {item.carts} bag adds · {item.purchases} sold
                                    </p>
                                 </div>
                                 <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#D71920] font-semibold shrink-0 tabular-nums">
                                    {item.cartRate}% bag rate
                                 </span>
                              </div>
                           ))
                        )}
                     </div>
                  </div>

                  <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-3">
                     <div className="flex items-center justify-between">
                        <h2 className="text-sm font-semibold text-[#1A1A1A] flex items-center gap-2">
                           <SearchIcon size={15} className="text-[#008060]" /> What Shoppers Are Searching For
                        </h2>
                        <span className="text-[11px] text-[#6D7175]">Keyword demand</span>
                     </div>
                     <div className="divide-y divide-[#F1F1F1]">
                        {(pixelInsights?.topSearches || []).length === 0 ? (
                           <p className="py-6 text-center text-xs text-[#6D7175]">No search queries recorded yet.</p>
                        ) : (
                           pixelInsights.topSearches.map((s) => (
                              <div key={s.query} className="py-2.5 flex items-center justify-between text-xs">
                                 <span className="font-medium text-[#1A1A1A]">“{s.query}”</span>
                                 <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F6] text-[#1A1A1A] font-semibold tabular-nums">
                                    {s.count} searches
                                 </span>
                              </div>
                           ))
                        )}
                     </div>
                  </div>
               </div>

               {/* Live Customer Activity Feed */}
               <div className="bg-white border border-[#E3E3E3] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                     <h2 className="text-sm font-semibold text-[#1A1A1A]">Live Shopper Activity Feed</h2>
                     <span className="text-[11px] text-[#6D7175]">Latest 30 Meta Pixel &amp; browsing events</span>
                  </div>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs border-collapse">
                        <thead>
                           <tr className="border-b border-[#E3E3E3] text-[#616161] uppercase text-[10px]">
                              <th className="py-2 pr-3">Visitor</th>
                              <th className="py-2 px-3">Event</th>
                              <th className="py-2 px-3">Detail / Item / Search</th>
                              <th className="py-2 px-3">Value</th>
                              <th className="py-2 px-3">Device / Source</th>
                              <th className="py-2 pl-3 text-right">Time</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F4F4F4]">
                           {(pixelInsights?.recentActivity || []).length === 0 ? (
                              <tr>
                                 <td colSpan={6} className="py-8 text-center text-[#6D7175]">
                                    No live activity events captured in this period yet.
                                 </td>
                              </tr>
                           ) : (
                              pixelInsights.recentActivity.map((ev, i) => (
                                 <tr key={ev._id || i} className="hover:bg-[#FAFAFA]">
                                    <td className="py-2.5 pr-3 font-mono text-[11px] text-[#1A1A1A] whitespace-nowrap">
                                       {ev.visitorTag}
                                    </td>
                                    <td className="py-2.5 px-3 whitespace-nowrap">
                                       <span className={cn('px-2 py-0.5 rounded text-[11px] font-medium', EVENT_BADGE_MAP[ev.eventName] || 'bg-gray-100 text-gray-800')}>
                                          {ev.eventName}
                                       </span>
                                    </td>
                                    <td className="py-2.5 px-3 text-[#1A1A1A] max-w-[260px] truncate">
                                       {ev.searchQuery ? `Search: "${ev.searchQuery}"` : (ev.productName || ev.category || ev.path)}
                                    </td>
                                    <td className="py-2.5 px-3 font-medium tabular-nums whitespace-nowrap">
                                       {ev.value > 0 ? `LKR ${Number(ev.value).toLocaleString()}` : '—'}
                                    </td>
                                    <td className="py-2.5 px-3 text-[#616161] whitespace-nowrap">
                                       <span className="inline-flex items-center gap-1 capitalize">
                                          {ev.device === 'mobile' ? <Smartphone size={11} /> : <Monitor size={11} />}
                                          {ev.device} · {ev.source}
                                       </span>
                                    </td>
                                    <td className="py-2.5 pl-3 text-right text-[#6D7175] whitespace-nowrap">
                                       {ev.timestamp ? new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                                    </td>
                                 </tr>
                              ))
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

export default AdminAnalytics;
