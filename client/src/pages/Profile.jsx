import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Package, User as UserIcon, ChevronRight, LogOut, X } from 'lucide-react';
import Meta from '../components/ui/Meta';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Input } from '../components/ui/Input';
import { SearchableSelect } from '../components/ui/SearchableSelect';
import { SRI_LANKA_LOCATIONS } from '../constants/sl-locations';

const OrderDetailsModal = ({ isOpen, onClose, order, user }) => {
   const dialogRef = useRef(null);

   useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;
      if (isOpen && order && !dialog.open) dialog.showModal();
      else if ((!isOpen || !order) && dialog.open) dialog.close();
   }, [isOpen, order]);

   if (!order) return null;

   const statuses = ['Pending', 'Processing', 'Packaged', 'Shipped', 'Out for Delivery', 'Delivered', 'Completed'];
   const currentStatusIndex = statuses.findIndex((s) => s.toLowerCase() === order.status.toLowerCase());

   return (
      <dialog
         ref={dialogRef}
         closedby="any"
         aria-labelledby="order-modal-title"
         onClose={onClose}
         onClick={(e) => { if (e.target === dialogRef.current) onClose(); }}
         className="bg-[#161616] text-white border border-white/20 w-[calc(100%-2rem)] max-w-3xl max-h-[88dvh] overflow-y-auto p-0 m-auto shadow-2xl"
      >
         <div className="sticky top-0 bg-[#1C1C1C] border-b border-white/15 p-5 sm:p-6 flex justify-between items-center z-10">
            <div>
               <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D71920]">Order Details</p>
               <h1 id="order-modal-title" className="text-xl font-black tracking-tight">
                  LS-{order._id.slice(-8).toUpperCase()}
               </h1>
               <p className="text-xs text-white/45 mt-0.5">
                  Placed {new Date(order.createdAt).toLocaleDateString()}
               </p>
            </div>
            <button
               type="button"
               autoFocus
               onClick={onClose}
               aria-label="Close order details"
               className="w-10 h-10 border border-white/15 flex items-center justify-center text-white/60 hover:text-white hover:bg-[#161616]"
            >
               <X size={20} />
            </button>
         </div>

         <div className="p-5 sm:p-8 space-y-8">
            <div className="space-y-4">
               <p className="text-xs font-bold uppercase tracking-wider text-white/50">Status: <span className="text-white">{order.status}</span></p>
               <div className="flex justify-between items-center gap-1 overflow-x-auto pb-2">
                  {statuses.map((status, i) => {
                     const isActive = i <= currentStatusIndex;
                     return (
                        <div key={status} className="flex flex-col items-center gap-2 min-w-[60px]">
                           <div className={`w-3 h-3 border ${isActive ? 'bg-[#D71920] border-[#D71920]' : 'bg-[#1C1C1C] border-white/25'}`} />
                           <span className={`text-[10px] font-semibold text-center ${isActive ? 'text-white' : 'text-white/35'}`}>
                              {status}
                           </span>
                        </div>
                     );
                  })}
               </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
               <div className="p-4 bg-[#1C1C1C] border border-white/15 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/45">Delivery Address</p>
                  <p className="text-sm font-bold text-white">{user.name}</p>
                  <p className="text-xs text-white/65 leading-relaxed">
                     {order.shippingAddress?.address}<br />
                     {order.shippingAddress?.city}
                  </p>
               </div>

               <div className="p-4 bg-[#1C1C1C] border border-white/15 space-y-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-white/45">Summary</p>
                  <div className="flex justify-between text-xs text-white/65">
                     <span>Payment</span>
                     <span className="text-white font-semibold">{order.paymentMethod || 'Standard'}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-white pt-2 border-t border-white/15">
                     <span>Total</span>
                     <span>LKR {order.totalPrice?.toLocaleString()}</span>
                  </div>
               </div>
            </div>

            <div className="space-y-3">
               <p className="text-xs font-bold uppercase tracking-wider text-white/45">Items</p>
               <div className="divide-y divide-white/10 border border-white/15 bg-[#1C1C1C]">
                  {order.orderItems?.map((item, i) => (
                     <div key={i} className="flex p-4 gap-4 items-center">
                        <div className="w-16 aspect-[3/4] bg-[#161616] border border-white/15 overflow-hidden shrink-0">
                           <img src={item.image} alt="" className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                           <p className="text-sm font-bold text-white truncate">{item.name}</p>
                           <p className="text-xs text-white/55 mt-0.5">Size: {item.size} · Qty: {item.qty}</p>
                        </div>
                        <p className="text-sm font-bold text-white">LKR {(item.price * item.qty).toLocaleString()}</p>
                     </div>
                  ))}
               </div>
            </div>
         </div>
      </dialog>
   );
};

export function Profile() {
   const [orders, setOrders] = useState([]);
   const [loading, setLoading] = useState(true);
   const [selectedOrder, setSelectedOrder] = useState(null);
   const [isModalOpen, setIsModalOpen] = useState(false);
   const [activeTab, setActiveTab] = useState('orders');
   const [searchParams] = useSearchParams();
   const { user, token, guestEmail, guestOrderIds, setGuestProfile, logout, updateUser, clearGuestProfile } = useAuth();

   const [editData, setEditData] = useState({
      name: user?.name || '',
      email: user?.email || '',
      shippingAddress: {
         address: user?.shippingAddress?.address || '',
         city: user?.shippingAddress?.city || '',
         postalCode: user?.shippingAddress?.postalCode || '',
         phone: user?.shippingAddress?.phone || ''
      }
   });
   const [updating, setUpdating] = useState(false);
   const [manualEmail, setManualEmail] = useState('');
   const [manualRef, setManualRef] = useState('');
   const [lookupError, setLookupError] = useState('');
   const [lookingUp, setLookingUp] = useState(false);
   const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });

   const fetchOrders = async (page = 1) => {
      setLoading(true);
      try {
         if (token) {
            if (guestEmail) {
               try {
                  await api.put('/orders/sync', { email: guestEmail, orderIds: guestOrderIds });
                  clearGuestProfile();
               } catch {
                  // Ignore guest sync failure
               }
            }
            const res = await api.get(`/orders/myorders?page=${page}&limit=10`);
            setOrders(res.data.data || []);
            setPagination({
               page: res.data.page || 1,
               pages: res.data.pages || 1,
               total: res.data.count || 0
            });
         } else if (guestEmail && guestOrderIds.length > 0) {
            const res = await api.get(`/orders/guest/${encodeURIComponent(guestEmail)}?ids=${guestOrderIds.join(',')}`);
            setOrders(res.data.data || []);
         } else {
            setOrders([]);
         }
      } catch (err) {
         console.error('Error fetching orders:', err);
      } finally {
         setLoading(false);
      }
   };

   useEffect(() => {
      fetchOrders();
   }, [token, guestEmail, guestOrderIds]);

   useEffect(() => {
      const orderId = searchParams.get('order');
      if (orderId && orders.length > 0) {
         const order = orders.find((o) => o._id === orderId);
         if (order) {
            setSelectedOrder(order);
            setIsModalOpen(true);
         }
      }
   }, [searchParams, orders]);

   const handleManualIdentity = async (e) => {
      e.preventDefault();
      const email = manualEmail.trim();
      const ref = manualRef.trim();
      if (!email || !ref) return;
      setLookupError('');
      setLookingUp(true);
      try {
         const res = await api.get(`/orders/guest/${encodeURIComponent(email)}?ref=${encodeURIComponent(ref)}`);
         const found = res.data.data || [];
         if (!found.length) {
            setLookupError('No order found with that email and order number.');
            return;
         }
         setGuestProfile(email, found.map((o) => o._id));
      } catch (err) {
         setLookupError(err.response?.data?.message || 'Could not look up that order. Please try again.');
      } finally {
         setLookingUp(false);
      }
   };

   const handleUpdateProfile = async (e) => {
      e.preventDefault();
      setUpdating(true);
      try {
         const res = await api.put('/auth/profile', editData);
         if (res.data.success) {
            updateUser(res.data);
            alert('Profile updated.');
         }
      } catch (err) {
         alert(err.response?.data?.message || 'Update failed.');
      } finally {
         setUpdating(false);
      }
   };

   const profileUser = user || { name: 'Guest Client', email: guestEmail };
   const isAnonymous = !user && (!guestEmail || guestOrderIds.length === 0);

   return (
      <div className="min-h-screen bg-[#1C1C1C] text-white py-10 sm:py-16 px-4 sm:px-8">
         <Meta title="My Account" noindex />

         <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <aside className="lg:col-span-4 space-y-6">
               <div className="bg-[#161616] border border-white/15 p-6 space-y-6">
                  <div className="flex items-center gap-4">
                     <div className="w-14 h-14 bg-[#D71920] text-white flex items-center justify-center text-xl font-black shrink-0">
                        {profileUser.name ? profileUser.name[0].toUpperCase() : 'U'}
                     </div>
                     <div className="min-w-0">
                        <h1 className="text-lg font-extrabold text-white truncate">{profileUser.name}</h1>
                        <p className="text-xs text-white/55 truncate">{profileUser.email || 'Not signed in'}</p>
                     </div>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-white/15">
                     {[
                        { id: 'orders', icon: Package, label: 'Orders' },
                        ...(user ? [{ id: 'settings', icon: UserIcon, label: 'Account Details' }] : [])
                     ].map((item) => (
                        <button
                           type="button"
                           key={item.id}
                           onClick={() => setActiveTab(item.id)}
                           className={`w-full flex items-center justify-between px-4 py-3 text-xs font-bold uppercase tracking-wider border transition-colors ${
                              activeTab === item.id
                                 ? 'bg-[#D71920] text-white border-[#D71920]'
                                 : 'bg-[#1C1C1C] text-white/70 border-white/15 hover:text-white'
                           }`}
                        >
                           <span className="flex items-center gap-2.5"><item.icon size={15} /> {item.label}</span>
                           <ChevronRight size={14} />
                        </button>
                     ))}

                     {user ? (
                        <button
                           type="button"
                           onClick={logout}
                           className="w-full flex items-center gap-2.5 px-4 py-3 border border-transparent text-xs font-bold uppercase tracking-wider text-white/60 hover:text-[#D71920] hover:bg-white/5 transition-colors"
                        >
                           <LogOut size={15} /> Sign Out
                        </button>
                     ) : isAnonymous ? (
                        <div className="pt-4 space-y-4">
                           <p className="text-xs text-white/60 leading-relaxed">
                              Track a guest order with the email and order number from your confirmation, or sign in to your account.
                           </p>
                           <form onSubmit={handleManualIdentity} className="space-y-3">
                              <Input
                                 type="email"
                                 value={manualEmail}
                                 onChange={(e) => setManualEmail(e.target.value)}
                                 placeholder="Checkout email address"
                                 required
                              />
                              <Input
                                 type="text"
                                 value={manualRef}
                                 onChange={(e) => setManualRef(e.target.value)}
                                 placeholder="Order number (e.g. LS-1A2B)"
                                 required
                              />
                              {lookupError && <p className="text-xs text-[#D71920]">{lookupError}</p>}
                              <button type="submit" disabled={lookingUp} className="btn-brand w-full disabled:opacity-60">
                                 {lookingUp ? 'Searching...' : 'Find Order'}
                              </button>
                           </form>
                           <Link to="/login" className="btn-brand-outline w-full">Sign In / Register</Link>
                        </div>
                     ) : (
                        <div className="pt-4 space-y-3">
                           <Link to="/login" className="btn-brand w-full">Sign In & Sync Orders</Link>
                           <button type="button" onClick={clearGuestProfile} className="w-full text-xs text-white/50 hover:text-white py-2">
                              Switch Email
                           </button>
                        </div>
                     )}
                  </div>
               </div>
            </aside>

            <div className="lg:col-span-8 space-y-6">
               {activeTab === 'orders' ? (
                  <>
                     <div className="flex justify-between items-end pb-4 border-b border-white/15">
                        <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Order History</h2>
                        <span className="text-xs font-semibold text-white/50">{pagination.total || orders.length} orders</span>
                     </div>

                     {loading ? (
                        <div className="py-16 text-center text-xs font-bold uppercase tracking-widest text-white/45 animate-pulse">
                           Loading orders...
                        </div>
                     ) : orders.length === 0 ? (
                        <div className="bg-[#161616] border border-white/15 p-12 text-center space-y-4">
                           <p className="text-base font-bold text-white">No orders found</p>
                           <p className="text-xs text-white/55">When you place an order, it will appear here with live tracking.</p>
                           <Link to="/products" className="btn-brand">Shop Collection</Link>
                        </div>
                     ) : (
                        <div className="space-y-3">
                           {orders.map((order) => (
                              <button
                                 type="button"
                                 key={order._id}
                                 onClick={() => {
                                    setSelectedOrder(order);
                                    setIsModalOpen(true);
                                 }}
                                 className="w-full text-left bg-[#161616] border border-white/15 hover:border-white/40 p-4 sm:p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-colors"
                              >
                                 <div className="flex items-center gap-4">
                                    <div className="flex -space-x-3">
                                       {order.orderItems?.slice(0, 3).map((item, i) => (
                                          <div key={i} className="w-12 aspect-[3/4] bg-[#1C1C1C] border border-white/20 overflow-hidden">
                                             <img src={item.image} alt="" className="w-full h-full object-cover" />
                                          </div>
                                       ))}
                                    </div>
                                    <div>
                                       <p className="text-xs font-bold uppercase tracking-wider text-white/45">
                                          LS-{order._id.slice(-8).toUpperCase()}
                                       </p>
                                       <p className="text-sm font-bold text-white mt-0.5">
                                          {order.orderItems?.length || 0} items · LKR {order.totalPrice?.toLocaleString()}
                                       </p>
                                    </div>
                                 </div>

                                 <div className="flex items-center gap-3 self-end sm:self-center">
                                    <span className={`px-3 py-1 text-[11px] font-bold uppercase tracking-wider border ${
                                       order.status?.toLowerCase() === 'delivered'
                                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                          : 'bg-[#1C1C1C] text-white border-white/20'
                                    }`}>
                                       {order.status}
                                    </span>
                                    <ChevronRight size={16} className="text-white/40" />
                                 </div>
                              </button>
                           ))}
                        </div>
                     )}
                  </>
               ) : (
                  <div className="bg-[#161616] border border-white/15 p-6 sm:p-8 space-y-6">
                     <h2 className="text-2xl font-black tracking-tight border-b border-white/15 pb-4">Account Settings</h2>
                     <form onSubmit={handleUpdateProfile} className="space-y-4 max-w-lg">
                        <Input
                           id="prof-name"
                           label="Full Name"
                           value={editData.name}
                           onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                           required
                        />
                        <Input
                           id="prof-email"
                           label="Email Address"
                           type="email"
                           value={editData.email}
                           readOnly
                           className="opacity-50 cursor-not-allowed"
                        />
                        <Input
                           id="prof-address"
                           label="Default Street Address"
                           value={editData.shippingAddress.address}
                           onChange={(e) => setEditData({ ...editData, shippingAddress: { ...editData.shippingAddress, address: e.target.value } })}
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                           <div className="space-y-2">
                              <label htmlFor="prof-city" className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-white/70">
                                 City
                              </label>
                              <SearchableSelect
                                 id="prof-city"
                                 name="city"
                                 placeholder="Select City / Area"
                                 options={SRI_LANKA_LOCATIONS}
                                 value={editData.shippingAddress.city}
                                 onChange={(e) => setEditData((prev) => ({
                                    ...prev,
                                    shippingAddress: { ...prev.shippingAddress, city: e.target.value }
                                 }))}
                              />
                           </div>
                           <Input
                              id="prof-phone"
                              label="Phone"
                              value={editData.shippingAddress.phone}
                              onChange={(e) => setEditData((prev) => ({
                                 ...prev,
                                 shippingAddress: { ...prev.shippingAddress, phone: e.target.value }
                              }))}
                           />
                        </div>
                        <button type="submit" disabled={updating} className="btn-brand w-full">
                           {updating ? 'Saving...' : 'Save Changes'}
                        </button>
                     </form>
                  </div>
               )}
            </div>
         </div>

         <OrderDetailsModal
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            order={selectedOrder}
            user={profileUser}
         />
      </div>
   );
}
