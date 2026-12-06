import React, { useCallback, useEffect, useState } from 'react';
import { BarChart3, CreditCard, Download, Factory, Plus, Printer, Receipt, Wallet } from 'lucide-react';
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

export default function AdminFinance({ mode = 'revenue' }) {
   const [range, setRange] = useState('all');
   const [overview, setOverview] = useState({});
   const [expenses, setExpenses] = useState([]);
   const [transactions, setTransactions] = useState([]);
   const [bills, setBills] = useState([]);
   const [loading, setLoading] = useState(true);
   const [search, setSearch] = useState('');
   const [expenseModal, setExpenseModal] = useState({ open: false, data: { title: '', category: 'Ads & Marketing', amount: 5000, vendor: '', notes: '' } });
   const [payBillModal, setPayBillModal] = useState({ open: false, bill: null, amount: 0, method: 'Bank Transfer', reference: '' });
   const [deleteTarget, setDeleteTarget] = useState(null);

   const loadAll = useCallback(async () => {
      setLoading(true);
      try {
         const [ovRes, expRes, txnRes, billRes] = await Promise.all([
            api.get(`/enterprise/finance/overview?range=${range}`),
            api.get('/enterprise/expenses'),
            api.get('/enterprise/transactions'),
            api.get('/enterprise/supplier-bills')
         ]);
         setOverview(ovRes.data?.data || {});
         setExpenses(expRes.data?.data || []);
         setTransactions(txnRes.data?.data || []);
         setBills(billRes.data?.data || []);
      } catch (err) {
         console.error('Finance load error:', err);
      } finally {
         setLoading(false);
      }
   }, [range]);

   useEffect(() => { loadAll(); }, [loadAll, mode]);

   const handleCreateExpense = async (e) => {
      e.preventDefault();
      try {
         await api.post('/enterprise/expenses', {
            ...expenseModal.data,
            amount: Number(expenseModal.data.amount || 0),
            date: new Date().toISOString()
         });
         setExpenseModal({ open: false, data: { title: '', category: 'Ads & Marketing', amount: 5000, vendor: '', notes: '' } });
         loadAll();
      } catch (err) {
         alert('Save expense failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const handlePayBill = async () => {
      if (!payBillModal.bill) return;
      try {
         await api.post(`/enterprise/supplier-bills/${payBillModal.bill._id}/pay`, {
            amount: Number(payBillModal.amount || 0),
            method: payBillModal.method,
            reference: payBillModal.reference
         });
         setPayBillModal({ open: false, bill: null, amount: 0, method: 'Bank Transfer', reference: '' });
         loadAll();
      } catch (err) {
         alert('Payment failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const titles = {
      revenue: { title: 'Revenue', subtitle: 'Track gross sales, discounts, shipping income, tax, and net revenue.' },
      expenses: { title: 'Operating Expenses', subtitle: 'Record rent, advertising spend, packaging, salaries, and courier overhead.' },
      transactions: { title: 'Payment Transactions', subtitle: 'Complete ledger of customer charges, refunds, COD remittances, and vendor payouts.' },
      'supplier-payments': { title: 'Supplier Payments (AP)', subtitle: 'Manage textile mill invoices, record partial or full settlements, and monitor payables.' },
      pnl: { title: 'Profit & Loss Statement', subtitle: 'Executive P&L computed live from net revenue, SKU COGS, and recorded expenses.' }
   }[mode] || { title: 'Finance', subtitle: '' };

   return (
      <div className="space-y-5 pb-16">
         <ShopifyPageHeader
            title={titles.title}
            subtitle={titles.subtitle}
            actions={(
               <>
                  <select value={range} onChange={(e) => setRange(e.target.value)} className="px-3 py-1.5 border border-[#DCDCDC] rounded-lg bg-white text-[12px] font-medium">
                     <option value="today">Today</option>
                     <option value="week">Last 7 Days</option>
                     <option value="month">Last 30 Days</option>
                     <option value="all">All Time</option>
                  </select>
                  {mode === 'expenses' && (
                     <button type="button" onClick={() => setExpenseModal({ open: true, data: { title: '', category: 'Ads & Marketing', amount: 5000, vendor: '', notes: '' } })} className="px-3.5 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold inline-flex items-center gap-1.5">
                        <Plus size={14} /> Add Expense
                     </button>
                  )}
                  {mode === 'pnl' && (
                     <>
                        <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded-lg border border-[#DCDCDC] bg-white text-[12px] font-medium inline-flex items-center gap-1.5"><Printer size={13} /> Print Statement</button>
                        <button
                           type="button"
                           onClick={() => downloadCsv(
                              'profit-and-loss.csv',
                              ['Line Item', 'Amount (LKR)'],
                              [
                                 ['Gross Revenue', overview.grossRevenue || 0],
                                 ['Discounts Given', -(overview.discounts || 0)],
                                 ['Refunds Issued', -(overview.refunds || 0)],
                                 ['Net Revenue', overview.netRevenue || 0],
                                 ['Cost of Goods Sold (COGS)', -(overview.cogs || 0)],
                                 ['Gross Profit', overview.grossProfit || 0],
                                 ['Operating Expenses', -(overview.operatingExpenses || 0)],
                                 ['Net Profit', overview.netProfit || 0]
                              ]
                           )}
                           className="px-3 py-1.5 rounded-lg bg-[#1A1A1A] text-white text-[12px] font-semibold inline-flex items-center gap-1.5"
                        >
                           <Download size={13} /> Export P&L CSV
                        </button>
                     </>
                  )}
               </>
            )}
         />

         <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <ShopifyStatCard label="Gross Revenue" value={formatLkr(overview.grossRevenue)} icon={CreditCard} />
            <ShopifyStatCard label="Net Revenue" value={formatLkr(overview.netRevenue)} subtext={`Refunds: ${formatLkr(overview.refunds)}`} icon={Wallet} />
            <ShopifyStatCard label="Gross Profit (after COGS)" value={formatLkr(overview.grossProfit)} subtext={`COGS: ${formatLkr(overview.cogs)}`} icon={BarChart3} />
            <ShopifyStatCard label="Net Profit" value={formatLkr(overview.netProfit)} tone={Number(overview.netProfit || 0) >= 0 ? 'neutral' : 'critical'} subtext={`Opex: ${formatLkr(overview.operatingExpenses)}`} icon={Receipt} />
         </div>

         {mode === 'revenue' && (
            <ShopifyCard title="Revenue Breakdown & Receivables">
               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-[13px]">
                  {[
                     { label: 'Gross Sales Revenue', val: formatLkr(overview.grossRevenue) },
                     { label: 'Shipping Fee Income', val: formatLkr(overview.shippingRevenue) },
                     { label: 'Tax Collected', val: formatLkr(overview.taxTotal) },
                     { label: 'Promotional Discounts', val: `-${formatLkr(overview.discounts)}` },
                     { label: 'COD Receivables Pending', val: formatLkr(overview.codReceivables) },
                     { label: 'COD Settled & Deposited', val: formatLkr(overview.codSettledTotal) }
                  ].map((item) => (
                     <div key={item.label} className="p-3.5 rounded-lg bg-[#FAFAFA] border border-[#E5E5E5] flex items-center justify-between">
                        <span className="text-[#616161]">{item.label}</span>
                        <strong className="text-[#1A1A1A]">{item.val}</strong>
                     </div>
                  ))}
               </div>
            </ShopifyCard>
         )}

         {mode === 'expenses' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search expense description or vendor..." onExportCsv={() => downloadCsv('expenses.csv', ['Title', 'Category', 'Vendor', 'Amount', 'Date'], expenses.map((e) => [e.title, e.category, e.vendor, e.amount, formatDate(e.date || e.createdAt)]))} />
               {loading ? <p className="p-6 text-xs text-[#616161]">Loading expenses...</p> : expenses.length === 0 ? <ShopifyEmptyState title="No expenses logged" /> : (
                  <div className="overflow-x-auto">
                     <table className="w-full text-left text-xs min-w-[700px]">
                        <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                           <tr>
                              <th className="px-4 py-3">Description</th>
                              <th className="px-3 py-3">Category</th>
                              <th className="px-3 py-3">Vendor</th>
                              <th className="px-3 py-3">Date</th>
                              <th className="px-3 py-3 text-right">Amount</th>
                              <th className="px-4 py-3 text-right">Action</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0F0F0]">
                           {expenses.filter((e) => !search || (e.title || '').toLowerCase().includes(search.toLowerCase())).map((exp) => (
                              <tr key={exp._id}>
                                 <td className="px-4 py-3 font-semibold text-[#1A1A1A]">{exp.title}</td>
                                 <td className="px-3 py-3"><ShopifyBadge dot={false}>{exp.category}</ShopifyBadge></td>
                                 <td className="px-3 py-3 text-[#616161]">{exp.vendor || '—'}</td>
                                 <td className="px-3 py-3 text-[#616161]">{formatDate(exp.date || exp.createdAt)}</td>
                                 <td className="px-3 py-3 text-right font-bold">{formatLkr(exp.amount)}</td>
                                 <td className="px-4 py-3 text-right"><ActionDeleteButton onClick={() => setDeleteTarget(exp)} /></td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                  </div>
               )}
            </ShopifyCard>
         )}

         {mode === 'transactions' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search transaction #, order #, reference..." onExportCsv={() => downloadCsv('transactions.csv', ['TXN #', 'Ref', 'Party', 'Type', 'Method', 'Amount', 'Status', 'Date'], transactions.map((t) => [t.transactionNumber, t.orderNumber, t.customerName, t.type, t.paymentMethod, t.amount, t.status, formatDate(t.createdAt)]))} />
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3">Transaction #</th>
                           <th className="px-3 py-3">Reference Order / Bill</th>
                           <th className="px-3 py-3">Party</th>
                           <th className="px-3 py-3">Type</th>
                           <th className="px-3 py-3">Method</th>
                           <th className="px-3 py-3">Status</th>
                           <th className="px-3 py-3 text-right">Amount</th>
                           <th className="px-4 py-3">Date</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {transactions.filter((t) => !search || (t.transactionNumber || '').toLowerCase().includes(search.toLowerCase()) || (t.orderNumber || '').toLowerCase().includes(search.toLowerCase())).map((txn) => (
                           <tr key={txn._id}>
                              <td className="px-4 py-3 font-mono font-semibold">{txn.transactionNumber}</td>
                              <td className="px-3 py-3">{txn.orderNumber}</td>
                              <td className="px-3 py-3">{txn.customerName}</td>
                              <td className="px-3 py-3 capitalize">{String(txn.type || '').replace(/_/g, ' ')}</td>
                              <td className="px-3 py-3">{txn.paymentMethod}</td>
                              <td className="px-3 py-3"><ShopifyBadge tone={txn.status === 'completed' ? 'success' : 'warning'}>{txn.status}</ShopifyBadge></td>
                              <td className={`px-3 py-3 text-right font-bold ${txn.type === 'refund' || txn.type === 'supplier_payment' ? 'text-[#991B1B]' : 'text-[#0C5132]'}`}>
                                 {formatLkr(txn.amount)}
                              </td>
                              <td className="px-4 py-3 text-[#616161]">{formatDate(txn.createdAt, true)}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         {mode === 'supplier-payments' && (
            <ShopifyCard bodyClassName="p-0 overflow-hidden">
               <DataTableToolbar searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search bill # or supplier..." />
               <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[780px]">
                     <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                        <tr>
                           <th className="px-4 py-3">Bill #</th>
                           <th className="px-3 py-3">Supplier</th>
                           <th className="px-3 py-3">Status</th>
                           <th className="px-3 py-3 text-right">Total</th>
                           <th className="px-3 py-3 text-right">Paid</th>
                           <th className="px-3 py-3 text-right">Balance Due</th>
                           <th className="px-4 py-3 text-right">Action</th>
                        </tr>
                     </thead>
                     <tbody className="divide-y divide-[#F0F0F0]">
                        {bills.map((b) => {
                           const due = Math.max(0, Number(b.totalAmount || 0) - Number(b.paidAmount || 0));
                           return (
                              <tr key={b._id}>
                                 <td className="px-4 py-3 font-semibold">{b.billNumber}</td>
                                 <td className="px-3 py-3"><span className="inline-flex items-center gap-1.5"><Factory size={13} /> {b.supplierName}</span></td>
                                 <td className="px-3 py-3"><ShopifyBadge tone={b.status === 'paid' ? 'success' : 'warning'}>{b.status}</ShopifyBadge></td>
                                 <td className="px-3 py-3 text-right">{formatLkr(b.totalAmount)}</td>
                                 <td className="px-3 py-3 text-right text-[#0C5132]">{formatLkr(b.paidAmount || 0)}</td>
                                 <td className="px-3 py-3 text-right font-bold">{formatLkr(due)}</td>
                                 <td className="px-4 py-3 text-right">
                                    {b.status !== 'paid' && (
                                       <button type="button" onClick={() => setPayBillModal({ open: true, bill: b, amount: due, method: 'Bank Transfer', reference: '' })} className="px-2.5 py-1 rounded bg-[#008060] text-white text-[11px] font-semibold">
                                          Record Payment
                                       </button>
                                    )}
                                 </td>
                              </tr>
                           );
                        })}
                     </tbody>
                  </table>
               </div>
            </ShopifyCard>
         )}

         {mode === 'pnl' && (
            <ShopifyCard title="Latest Smart · Income Statement (P&L)" subtitle="Real-time ledger calculation including unit cost of goods sold and operational expenditure.">
               <div className="divide-y divide-[#EFEFEF] text-[13px]">
                  {[
                     { label: 'Gross Product Sales', value: formatLkr(overview.grossRevenue), bold: false },
                     { label: 'Less: Customer Refunds & Returns', value: `-${formatLkr(overview.refunds)}`, bold: false },
                     { label: 'Net Sales Revenue', value: formatLkr(overview.netRevenue), bold: true },
                     { label: 'Less: Cost of Goods Sold (COGS)', value: `-${formatLkr(overview.cogs)}`, bold: false },
                     { label: 'Gross Profit', value: formatLkr(overview.grossProfit), bold: true },
                     { label: 'Less: Operating Expenses (Marketing, Packaging, Logistics, Overhead)', value: `-${formatLkr(overview.operatingExpenses)}`, bold: false },
                     { label: 'Net Operating Profit / (Loss)', value: formatLkr(overview.netProfit), bold: true, highlight: true }
                  ].map((line) => (
                     <div key={line.label} className={`py-3 flex items-center justify-between ${line.highlight ? 'bg-[#F0FDF4] px-3 rounded-lg mt-2 border border-[#BBF7D0]' : ''}`}>
                        <span className={line.bold ? 'font-bold text-[#1A1A1A]' : 'text-[#4B5563]'}>{line.label}</span>
                        <span className={`tabular-nums ${line.bold ? 'font-bold text-[15px] text-[#1A1A1A]' : 'font-medium text-[#303030]'}`}>{line.value}</span>
                     </div>
                  ))}
               </div>
            </ShopifyCard>
         )}

         <ShopifyModal
            open={expenseModal.open}
            onClose={() => setExpenseModal({ open: false, data: { title: '', category: 'Ads & Marketing', amount: 5000, vendor: '', notes: '' } })}
            title="Log Operating Expense"
            footer={(
               <>
                  <button type="button" onClick={() => setExpenseModal({ open: false, data: { title: '', category: 'Ads & Marketing', amount: 5000, vendor: '', notes: '' } })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={handleCreateExpense} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Record Expense</button>
               </>
            )}
         >
            <div className="space-y-3">
               <div>
                  <label className="block text-[12px] font-medium mb-1">Expense Title</label>
                  <input type="text" required value={expenseModal.data.title} onChange={(e) => setExpenseModal({ ...expenseModal, data: { ...expenseModal.data, title: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" placeholder="Meta Drop Campaign / Kraft Mailer Boxes" />
               </div>
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Category</label>
                     <select value={expenseModal.data.category} onChange={(e) => setExpenseModal({ ...expenseModal, data: { ...expenseModal.data, category: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                        <option>Ads &amp; Marketing</option>
                        <option>Packaging</option>
                        <option>Fabric &amp; Raw Materials</option>
                        <option>Courier &amp; Logistics</option>
                        <option>Rent &amp; Utilities</option>
                        <option>Staff Payroll</option>
                     </select>
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Amount (LKR)</label>
                     <input type="number" min={1} value={expenseModal.data.amount} onChange={(e) => setExpenseModal({ ...expenseModal, data: { ...expenseModal.data, amount: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Vendor / Platform</label>
                  <input type="text" value={expenseModal.data.vendor} onChange={(e) => setExpenseModal({ ...expenseModal, data: { ...expenseModal.data, vendor: e.target.value } })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
               </div>
            </div>
         </ShopifyModal>

         <ShopifyModal
            open={payBillModal.open}
            onClose={() => setPayBillModal({ open: false, bill: null, amount: 0, method: 'Bank Transfer', reference: '' })}
            title={`Record Supplier Payment · ${payBillModal.bill?.billNumber || ''}`}
            footer={(
               <>
                  <button type="button" onClick={() => setPayBillModal({ open: false, bill: null, amount: 0, method: 'Bank Transfer', reference: '' })} className="px-3.5 py-2 rounded-lg border text-[12px]">Cancel</button>
                  <button type="button" onClick={handlePayBill} className="px-4 py-2 rounded-lg bg-[#008060] text-white text-[12px] font-semibold">Confirm Payout</button>
               </>
            )}
         >
            <div className="space-y-3">
               <div className="grid grid-cols-2 gap-3">
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Amount to Pay (LKR)</label>
                     <input type="number" min={1} value={payBillModal.amount} onChange={(e) => setPayBillModal({ ...payBillModal, amount: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
                  </div>
                  <div>
                     <label className="block text-[12px] font-medium mb-1">Payment Method</label>
                     <select value={payBillModal.method} onChange={(e) => setPayBillModal({ ...payBillModal, method: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg">
                        <option>Bank Transfer</option>
                        <option>Cash</option>
                        <option>Cheque</option>
                     </select>
                  </div>
               </div>
               <div>
                  <label className="block text-[12px] font-medium mb-1">Bank Slip / Reference ID</label>
                  <input type="text" value={payBillModal.reference} onChange={(e) => setPayBillModal({ ...payBillModal, reference: e.target.value })} className="w-full px-3 py-2 border border-[#D4D4D4] rounded-lg" />
               </div>
            </div>
         </ShopifyModal>

         <ConfirmDialog
            open={Boolean(deleteTarget)}
            onClose={() => setDeleteTarget(null)}
            onConfirm={async () => {
               await api.delete(`/enterprise/expenses/${deleteTarget._id}`);
               setDeleteTarget(null);
               loadAll();
            }}
            title="Delete Expense"
            message={`Remove "${deleteTarget?.title}"?`}
         />
      </div>
   );
}
