import React, { useState, useEffect, useRef } from 'react';
import { Bell, X, Check, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

export function NotificationBell() {
   const { token, user } = useAuth();
   const navigate = useNavigate();
   const [isOpen, setIsOpen] = useState(false);
   const [notifications, setNotifications] = useState([]);
   const [unreadCount, setUnreadCount] = useState(0);
   const [loading, setLoading] = useState(false);
   const dropdownRef = useRef(null);

   useEffect(() => {
      if (token && user) {
         fetchNotifications();
      }
   }, [token, user]);

   useEffect(() => {
      const handleClickOutside = (event) => {
         if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
            setIsOpen(false);
         }
      };

      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
   }, []);

   const fetchNotifications = async () => {
      setLoading(true);
      try {
         const res = await api.get('/notifications');
         if (res.data.success) {
            setNotifications(res.data.data);
            setUnreadCount(res.data.unreadCount);
         }
      } catch {
         setNotifications([]);
      } finally {
         setLoading(false);
      }
   };

   const markAsRead = async (notificationId) => {
      try {
         await api.put(`/notifications/${notificationId}/read`);
         setNotifications(notifications.map(n =>
            n._id === notificationId ? { ...n, isRead: true } : n
         ));
         setUnreadCount(prev => Math.max(0, prev - 1));
      } catch (error) {
         console.error('Error marking notification as read:', error);
      }
   };

   const markAllAsRead = async () => {
      try {
         await api.put('/notifications/read-all');
         setNotifications(notifications.map(n => ({ ...n, isRead: true })));
         setUnreadCount(0);
      } catch (error) {
         console.error('Error marking all as read:', error);
      }
   };

   const deleteNotification = async (notificationId) => {
      try {
         await api.delete(`/notifications/${notificationId}`);
         const deletedNotif = notifications.find(n => n._id === notificationId);
         setNotifications(notifications.filter(n => n._id !== notificationId));
         if (deletedNotif && !deletedNotif.isRead) {
            setUnreadCount(prev => Math.max(0, prev - 1));
         }
      } catch (error) {
         console.error('Error deleting notification:', error);
      }
   };

   const handleNotificationClick = (notification) => {
      markAsRead(notification._id);
      setIsOpen(false);

      if (notification.type === 'order_status') {
         navigate('/profile');
      } else if (notification.type === 'contact_reply') {
         navigate('/contact');
      }
   };

   if (!token || !user) return null;

   return (
      <div className="relative" ref={dropdownRef}>
         <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            aria-expanded={isOpen}
            className="w-11 h-11 flex items-center justify-center text-white/80 hover:text-white transition-colors relative hover:bg-[#161616] border border-transparent hover:border-white/15"
         >
            <Bell size={19} strokeWidth={1.75} />
            {unreadCount > 0 && (
               <span className="absolute top-1.5 right-1.5 text-[10px] font-bold min-w-[16px] h-4 px-1 flex items-center justify-center bg-[#D71920] text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
               </span>
            )}
         </button>

         {isOpen && (
            <div className="fixed md:absolute right-4 md:right-0 top-16 md:top-full mt-2 w-[calc(100vw-2rem)] md:w-[380px] max-h-[75vh] bg-[#161616] border border-white/20 shadow-2xl z-[200] overflow-hidden">
               <div className="p-4 border-b border-white/15 flex justify-between items-center bg-[#1C1C1C]">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-white">Notifications</h3>
                  <div className="flex items-center gap-3">
                     {unreadCount > 0 && (
                        <button
                           type="button"
                           onClick={markAllAsRead}
                           className="text-[11px] font-semibold text-white/70 hover:text-white flex items-center gap-1"
                        >
                           <Check size={12} />
                           Mark all read
                        </button>
                     )}
                     <button type="button" onClick={() => setIsOpen(false)} aria-label="Close notifications" className="text-white/60 hover:text-white p-1">
                        <X size={16} />
                     </button>
                  </div>
               </div>

               <div className="max-h-[420px] overflow-y-auto divide-y divide-white/10">
                  {loading ? (
                     <div className="p-8 text-center">
                        <p className="text-xs text-white/50">Loading...</p>
                     </div>
                  ) : notifications.length === 0 ? (
                     <div className="p-8 text-center">
                        <Bell size={28} className="mx-auto mb-3 text-white/25" />
                        <p className="text-xs text-white/50">No notifications yet</p>
                     </div>
                  ) : (
                     notifications.map((notification) => (
                        <div
                           key={notification._id}
                           className={`p-4 hover:bg-white/5 transition-colors cursor-pointer group ${!notification.isRead ? 'bg-[#D71920]/10' : ''}`}
                           onClick={() => handleNotificationClick(notification)}
                        >
                           <div className="flex justify-between items-start gap-2 mb-1">
                              <h4 className="text-xs font-bold text-white">{notification.title}</h4>
                              {!notification.isRead && (
                                 <span className="w-2 h-2 bg-[#D71920] flex-shrink-0 mt-1" />
                              )}
                           </div>
                           <p className="text-xs text-white/70 leading-relaxed mb-2">{notification.message}</p>
                           <div className="flex justify-between items-center">
                              <p className="text-[10px] text-white/40">
                                 {new Date(notification.createdAt).toLocaleDateString()}
                              </p>
                              <button
                                 type="button"
                                 aria-label="Delete notification"
                                 onClick={(e) => {
                                    e.stopPropagation();
                                    deleteNotification(notification._id);
                                 }}
                                 className="p-1 text-white/40 hover:text-[#D71920] transition-colors"
                              >
                                 <Trash2 size={13} />
                              </button>
                           </div>
                        </div>
                     ))
                  )}
               </div>

               {notifications.length > 0 && (
                  <div className="p-3 border-t border-white/15 bg-[#1C1C1C] text-center">
                     <button
                        type="button"
                        onClick={() => {
                           setIsOpen(false);
                           navigate('/profile');
                        }}
                        className="text-xs font-bold text-white hover:text-[#D71920] transition-colors"
                     >
                        View All in Account
                     </button>
                  </div>
               )}
            </div>
         )}
      </div>
   );
}
