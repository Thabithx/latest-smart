import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Mail, MapPin, Shield, X, UserMinus } from 'lucide-react';
import api from '../../services/api';
import { cn } from '../../utils/cn';

const AdminUsers = () => {
   const navigate = useNavigate();
   const [customers, setCustomers] = useState([]);
   const [loading, setLoading] = useState(true);
   const [searchTerm, setSearchTerm] = useState('');
   const [selectedCustomer, setSelectedCustomer] = useState(null);

   const fetchCustomers = async () => {
      setLoading(true);
      try {
         const res = await api.get('/users');
         setCustomers(res.data?.data || []);
      } catch (err) {
         console.error('Error fetching customers:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchCustomers();
   }, []);

   const handleDelete = async (e, id) => {
      e.stopPropagation();
      if (!window.confirm('Remove this customer account?')) return;
      try {
         await api.delete(`/users/${id}`);
         setCustomers((prev) => prev.filter((c) => c._id !== id));
         if (selectedCustomer?._id === id) setSelectedCustomer(null);
      } catch (err) {
         alert('Delete failed: ' + (err.response?.data?.message || err.message));
      }
   };

   const filtered = customers.filter((c) => {
      const q = searchTerm.toLowerCase();
      return (
         (c.name || '').toLowerCase().includes(q) ||
         (c.email || '').toLowerCase().includes(q) ||
         (c.city || '').toLowerCase().includes(q)
      );
   });

   return (
      <div className="space-y-5 pb-16">
         <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
               <h1 className="text-xl font-semibold text-[#1A1A1A]">Customers</h1>
               <p className="text-xs text-[#616161] mt-0.5">
                  View registered client profiles, locations, order frequency, and lifetime spend.
               </p>
            </div>
            <span className="px-3 py-1.5 rounded-lg bg-white border border-[#DCDCDC] text-xs font-medium text-[#303030]">
               {customers.length} customers
            </span>
         </div>

         <div className="bg-white border border-[#E3E3E3] rounded-xl overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <div className="px-4 py-3 border-b border-[#EFEFEF] flex items-center justify-between">
               <span className="text-xs text-[#616161]">Showing {filtered.length} profiles</span>
               <div className="relative w-64">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C9196]" />
                  <input
                     type="search"
                     placeholder="Search name, email, city..."
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                     className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#DCDCDC] text-xs"
                  />
               </div>
            </div>

            <div className="overflow-x-auto">
               <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-[#FAFAFA] text-[#616161] border-b border-[#EFEFEF]">
                     <tr>
                        <th className="px-4 py-3 font-medium">Customer name</th>
                        <th className="px-3 py-3 font-medium">Email</th>
                        <th className="px-3 py-3 font-medium">Location</th>
                        <th className="px-3 py-3 font-medium">Orders</th>
                        <th className="px-3 py-3 font-medium text-right">Amount spent</th>
                        <th className="px-4 py-3 font-medium text-right">Role</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F1F1]">
                     {loading ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">Loading customers...</td></tr>
                     ) : filtered.length === 0 ? (
                        <tr><td colSpan="6" className="py-12 text-center text-[#6D7175]">No customers found.</td></tr>
                     ) : (
                        filtered.map((c) => (
                           <tr
                              key={c._id}
                              onClick={() => setSelectedCustomer(c)}
                              className="hover:bg-[#FAFAFA] cursor-pointer"
                           >
                              <td className="px-4 py-3">
                                 <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full bg-[#1A1A1A] text-white text-[10px] font-semibold flex items-center justify-center shrink-0">
                                       {(c.name || 'U').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                                    </div>
                                    <span className="font-medium text-[#1A1A1A]">{c.name}</span>
                                 </div>
                              </td>
                              <td className="px-3 py-3 text-[#616161]">{c.email}</td>
                              <td className="px-3 py-3 text-[#616161]">{c.city || 'Sri Lanka'}</td>
                              <td className="px-3 py-3 text-[#303030]">{c.ordersCount || 0} orders</td>
                              <td className="px-3 py-3 text-right font-semibold text-[#1A1A1A] tabular-nums">
                                 LKR {Number(c.totalSpent || 0).toLocaleString()}
                              </td>
                              <td className="px-4 py-3 text-right">
                                 <div className="inline-flex items-center gap-2">
                                    <span className={cn(
                                       "px-2 py-0.5 rounded-full text-[11px] font-medium capitalize",
                                       c.role === 'admin' ? 'bg-slate-900 text-white' : 'bg-[#EBEBEB] text-[#303030]'
                                    )}>
                                       {c.role || 'user'}
                                    </span>
                                    {c.role !== 'admin' && (
                                       <button
                                          type="button"
                                          onClick={(e) => handleDelete(e, c._id)}
                                          className="p-1 rounded hover:bg-rose-50 text-[#8C9196] hover:text-rose-600"
                                          title="Remove customer"
                                       >
                                          <UserMinus size={13} />
                                       </button>
                                    )}
                                 </div>
                              </td>
                           </tr>
                        ))
                     )}
                  </tbody>
               </table>
            </div>
         </div>

         {/* Customer Detail Slide-Over */}
         {selectedCustomer && (
            <div className="fixed inset-0 z-[105] bg-black/50 flex justify-end" onClick={() => setSelectedCustomer(null)}>
               <div
                  className="w-full max-w-md h-full bg-white border-l border-[#DCDCDC] shadow-2xl overflow-y-auto p-6 space-y-6"
                  onClick={(e) => e.stopPropagation()}
               >
                  <div className="flex items-start justify-between">
                     <div>
                        <h2 className="text-lg font-semibold text-[#1A1A1A]">{selectedCustomer.name}</h2>
                        <p className="text-xs text-[#616161] flex items-center gap-1 mt-1">
                           <Mail size={12} /> {selectedCustomer.email}
                        </p>
                        {selectedCustomer.city && (
                           <p className="text-xs text-[#616161] flex items-center gap-1 mt-0.5">
                              <MapPin size={12} /> {selectedCustomer.city}
                           </p>
                        )}
                     </div>
                     <button type="button" onClick={() => setSelectedCustomer(null)} className="p-1 rounded hover:bg-[#F6F6F7]">
                        <X size={18} />
                     </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                     <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E3E3E3]">
                        <p className="text-[11px] text-[#616161]">Amount spent</p>
                        <p className="text-base font-semibold text-[#1A1A1A] mt-1 tabular-nums">
                           LKR {Number(selectedCustomer.totalSpent || 0).toLocaleString()}
                        </p>
                     </div>
                     <div className="p-4 rounded-xl bg-[#FAFAFA] border border-[#E3E3E3]">
                        <p className="text-[11px] text-[#616161]">Orders</p>
                        <p className="text-base font-semibold text-[#1A1A1A] mt-1">
                           {selectedCustomer.ordersCount || 0}
                        </p>
                     </div>
                  </div>

                  <div className="space-y-3">
                     <h3 className="text-xs font-semibold text-[#1A1A1A] flex items-center gap-1.5">
                        <Shield size={13} /> Order History
                     </h3>
                     {(selectedCustomer.orders || []).length === 0 ? (
                        <p className="text-xs text-[#6D7175]">No completed orders recorded yet.</p>
                     ) : (
                        <div className="border border-[#E3E3E3] rounded-xl divide-y divide-[#F1F1F1]">
                           {selectedCustomer.orders.map((ord) => (
                              <div
                                 key={ord._id}
                                 onClick={() => navigate(`/admin/orders?open=${ord._id}`)}
                                 className="p-3.5 flex items-center justify-between text-xs hover:bg-[#FAFAFA] cursor-pointer transition-colors"
                              >
                                 <div>
                                    <p className="font-semibold text-[#1A1A1A]">
                                       {ord.orderNumber || `#LS-${ord._id.slice(-4).toUpperCase()}`}
                                    </p>
                                    <p className="text-[11px] text-[#6D7175]">
                                       {new Date(ord.createdAt).toLocaleDateString()} · {ord.status}
                                    </p>
                                 </div>
                                 <span className="font-semibold text-[#1A1A1A] tabular-nums">
                                    LKR {Number(ord.totalPrice || 0).toLocaleString()}
                                 </span>
                              </div>
                           ))}
                        </div>
                     )}
                  </div>
               </div>
            </div>
         )}
      </div>
   );
};

export default AdminUsers;
