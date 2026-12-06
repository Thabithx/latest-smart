import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileBarChart, Plus, Printer } from 'lucide-react';
import api from '../../services/api';
import {
   ActionDeleteButton,
   ShopifyBadge,
   ShopifyCard,
   ShopifyPageHeader,
   ShopifyStatCard
} from '../../components/admin/EnterprisePrimitives';
import { downloadCsv, formatDate, formatLkr } from '../../utils/adminFormatters';

export default function AdminReports() {
   const [reportType, setReportType] = useState('sales_summary');
   const [range, setRange] = useState('month');
   const [stats, setStats] = useState(null);
   const [savedReports, setSavedReports] = useState([]);
   const [loading, setLoading] = useState(true);

   const loadAll = useCallback(async () => {
      setLoading(true);
      try {
         const [sRes, rRes] = await Promise.all([
            api.get(`/admin/stats?range=${range}`),
            api.get('/enterprise/reports').catch(() => ({ data: { data: [] } }))
         ]);
         setStats(sRes.data?.data || {});
         setSavedReports(rRes.data?.data || []);
      } catch (err) {
         console.error('Reports error:', err);
      } finally {
         setLoading(false);
      }
   }, [range]);

   useEffect(() => { loadAll(); }, [loadAll]);

   const buildRows = () => {
      if (!stats) return { headers: [], rows: [] };
      switch (reportType) {
         case 'by_product':
            return {
               headers: ['Product', 'Units Sold', 'Revenue (LKR)'],
               rows: (stats.topProducts || []).map((p) => [p.name, p.unitsSold, p.revenue])
            };
         case 'by_variant':
            return {
               headers: ['Variant', 'Units', 'Revenue (LKR)'],
               rows: (stats.salesByVariant || []).map((v) => [v.variant, v.units, v.revenue])
            };
         case 'by_district':
            return {
               headers: ['District / City', 'Total Orders', 'Delivered Orders', 'COD Value (LKR)'],
               rows: (stats.courierDistrictPerformance || []).map((d) => [d.city, d.total, d.delivered, d.codValue])
            };
         case 'by_payment':
            return {
               headers: ['Payment Method', 'Revenue (LKR)'],
               rows: (stats.salesByPaymentMethod || []).map((m) => [m.method, m.amount])
            };
         case 'by_discount':
            return {
               headers: ['Promo Code', 'Attributed Sales (LKR)'],
               rows: (stats.salesByDiscount || []).map((d) => [d.code, d.amount])
            };
         default:
            return {
               headers: ['Metric', 'Value'],
               rows: [
                  ['Gross Sales', stats.grossRevenue || 0],
                  ['Net Sales', stats.netSales || 0],
                  ['Discounts Given', stats.totalDiscounts || 0],
                  ['Refunds Issued', stats.refundAmount || 0],
                  ['Cost of Goods Sold (COGS)', stats.cogs || 0],
                  ['Net Profit', stats.netProfit || 0],
                  ['Orders Placed', stats.archiveMomentum || 0],
                  ['COD Pending Settlement', stats.codAwaitingSettlement || 0]
               ]
            };
      }
   };

   const { headers, rows } = buildRows();

   const saveCurrentReport = async () => {
      const name = window.prompt('Save custom report configuration as:', `${reportType.replace(/_/g, ' ')} (${range})`);
      if (!name?.trim()) return;
      try {
         const res = await api.post('/enterprise/reports', { name: name.trim(), type: reportType, range });
         if (res.data?.data) setSavedReports((p) => [res.data.data, ...p]);
      } catch (err) {
         console.error(err);
      }
   };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title="Custom Reports Builder"
            subtitle="Generate granular breakdowns across SKUs, variants, Sri Lankan districts, COGS, discounts, and courier performance."
            actions={(
               <>
                  <button type="button" onClick={saveCurrentReport} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F5F5F5]"><Plus size={13} /> Save Report</button>
                  <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#F5F5F5]"><Printer size={13} /> Print</button>
                  <button type="button" onClick={() => downloadCsv(`${reportType}-${range}.csv`, headers, rows)} className="px-3.5 py-1.5 rounded-lg bg-[#008060] text-white text-xs font-semibold inline-flex items-center gap-1.5"><Download size={13} /> Export CSV</button>
               </>
            )}
         />

         <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <ShopifyStatCard label="Report Gross Revenue" value={formatLkr(stats?.grossRevenue)} icon={FileBarChart} />
            <ShopifyStatCard label="Estimated SKU COGS" value={formatLkr(stats?.cogs)} />
            <ShopifyStatCard label="Calculated Net Profit" value={formatLkr(stats?.netProfit)} />
         </div>

         <ShopifyCard title="Configure Report Parameters">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-medium mb-1">Report Dataset</label>
                  <select value={reportType} onChange={(e) => setReportType(e.target.value)} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-xs">
                     <option value="sales_summary">Executive Sales &amp; COGS Summary</option>
                     <option value="by_product">Sales by Product</option>
                     <option value="by_variant">Sales by Apparel Variant / Size</option>
                     <option value="by_district">Fadar Courier District Performance</option>
                     <option value="by_payment">Sales by Payment Method (COD / PayHere / Koko)</option>
                     <option value="by_discount">Discount &amp; Promo Performance</option>
                  </select>
               </div>
               <div>
                  <label className="block text-xs font-medium mb-1">Time Horizon</label>
                  <select value={range} onChange={(e) => setRange(e.target.value)} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg text-xs">
                     <option value="today">Today</option>
                     <option value="week">Last 7 Days</option>
                     <option value="month">Last 30 Days</option>
                     <option value="all">All Time</option>
                  </select>
               </div>
            </div>
         </ShopifyCard>

         <ShopifyCard title="Report Output" bodyClassName="p-0 overflow-hidden">
            {loading ? <p className="p-6 text-xs text-[#616161]">Running report query...</p> : (
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>{headers.map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {rows.map((r, i) => (
                           <tr key={i} className="hover:bg-[#FAFAFA]">
                              {r.map((cell, j) => (
                                 <td key={j} className="px-4 py-3 font-medium text-[#1A1A1A]">
                                    {typeof cell === 'number' && j > 0 && headers[j]?.includes('LKR') ? formatLkr(cell) : cell}
                                 </td>
                              ))}
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            )}
         </ShopifyCard>

         {savedReports.length > 0 && (
            <ShopifyCard title="Saved Custom Reports">
               <div className="divide-y divide-[#EFEFEF]">
                  {savedReports.map((rep) => (
                     <div key={rep._id} className="py-2.5 flex items-center justify-between text-xs">
                        <button type="button" onClick={() => { setReportType(rep.type || 'sales_summary'); setRange(rep.range || 'all'); }} className="text-left font-semibold text-[#1A1A1A] hover:underline">
                           {rep.name} <ShopifyBadge className="ml-2">{rep.range}</ShopifyBadge>
                        </button>
                        <div className="flex items-center gap-2">
                           <span className="text-[#616161]">{formatDate(rep.createdAt)}</span>
                           <ActionDeleteButton onClick={async () => { await api.delete(`/enterprise/reports/${rep._id}`); setSavedReports((p) => p.filter((x) => x._id !== rep._id)); }} />
                        </div>
                     </div>
                  ))}
               </div>
            </ShopifyCard>
         )}
      </div>
   );
}
