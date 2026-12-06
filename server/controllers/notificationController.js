const Notification = require('../models/Notification');
const { isDevStore } = require('../config/database');

const devNotifications = [
   {
      _id: 'notif-admin-1',
      user: 'dev-admin-1',
      isAdminAlert: true,
      type: 'new_order',
      title: 'New Paid Order #LS-1005',
      message: 'Kaveesha Perera placed an order for LKR 10,700 via Koko Pay — awaiting packing & Fadar dispatch.',
      targetUrl: '/admin/orders?open=6751a0000000000000001005',
      isRead: false,
      createdAt: new Date().toISOString()
   },
   {
      _id: 'notif-admin-2',
      user: 'dev-admin-1',
      isAdminAlert: true,
      type: 'low_stock',
      title: 'Low Stock Alert',
      message: 'Atelier Camp-Collar Overshirt (Size S) has only 5 units remaining.',
      targetUrl: '/admin/inventory',
      isRead: false,
      createdAt: new Date(Date.now() - 3600000).toISOString()
   }
];

exports.createNotification = async (userId, type, title, message, relatedId = null, relatedModel = null, extra = {}) => {
   if (isDevStore()) {
      const created = {
         _id: `notif-${Date.now().toString(36)}`,
         user: userId || 'dev-admin-1',
         isAdminAlert: Boolean(extra.isAdminAlert),
         type,
         title,
         message,
         targetUrl: extra.targetUrl || '',
         relatedId,
         relatedModel: relatedModel || '',
         isRead: false,
         createdAt: new Date().toISOString()
      };
      devNotifications.unshift(created);
      return created;
   }
   try {
      const notification = new Notification({
         user: userId,
         isAdminAlert: Boolean(extra.isAdminAlert),
         type,
         title,
         message,
         targetUrl: extra.targetUrl || '',
         relatedId,
         relatedModel
      });
      await notification.save();
      return notification;
   } catch (error) {
      console.error('Create notification error:', error);
      throw error;
   }
};

exports.getNotifications = async (req, res) => {
   try {
      const { unreadOnly, adminOnly } = req.query;
      if (isDevStore()) {
         let list = adminOnly === 'true'
            ? devNotifications.filter((n) => n.isAdminAlert || n.user === req.user.id)
            : devNotifications.filter((n) => n.user === req.user.id || (req.user.role !== 'user' && n.isAdminAlert));
         if (unreadOnly === 'true') list = list.filter((n) => !n.isRead);
         const unreadCount = list.filter((n) => !n.isRead).length;
         return res.status(200).json({ success: true, count: list.length, unreadCount, data: list });
      }

      const filter = adminOnly === 'true'
         ? { $or: [{ isAdminAlert: true }, { user: req.user.id }] }
         : { user: req.user.id };
      if (unreadOnly === 'true') filter.isRead = false;

      const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(80);
      const unreadCount = await Notification.countDocuments({ ...filter, isRead: false });

      res.status(200).json({
         success: true,
         count: notifications.length,
         unreadCount,
         data: notifications
      });
   } catch (error) {
      res.status(500).json({ success: false, message: 'Failed to fetch notifications', error: error.message });
   }
};

exports.markAsRead = async (req, res) => {
   try {
      if (isDevStore()) {
         const found = devNotifications.find((n) => n._id === req.params.id);
         if (!found) return res.status(404).json({ success: false, message: 'Notification not found' });
         found.isRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
         return res.status(200).json({ success: true, data: found });
      }
      const notification = await Notification.findById(req.params.id);
      if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
      notification.isRead = req.body?.isRead !== undefined ? Boolean(req.body.isRead) : true;
      await notification.save();
      res.status(200).json({ success: true, data: notification });
   } catch (error) {
      res.status(500).json({ success: false, message: error.message });
   }
};

exports.markAllAsRead = async (req, res) => {
   try {
      if (isDevStore()) {
         devNotifications.forEach((n) => { n.isRead = true; });
         return res.status(200).json({ success: true, message: 'All notifications marked as read' });
      }
      await Notification.updateMany({ $or: [{ user: req.user.id }, { isAdminAlert: true }], isRead: false }, { isRead: true });
      res.status(200).json({ success: true, message: 'All notifications marked as read' });
   } catch (error) {
      res.status(500).json({ success: false, message: error.message });
   }
};

exports.deleteNotification = async (req, res) => {
   try {
      if (isDevStore()) {
         const idx = devNotifications.findIndex((n) => n._id === req.params.id);
         if (idx === -1) return res.status(404).json({ success: false, message: 'Notification not found' });
         devNotifications.splice(idx, 1);
         return res.status(200).json({ success: true, message: 'Notification deleted' });
      }
      const notification = await Notification.findById(req.params.id);
      if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
      await notification.deleteOne();
      res.status(200).json({ success: true, message: 'Notification deleted' });
   } catch (error) {
      res.status(500).json({ success: false, message: error.message });
   }
};

exports.clearReadNotifications = async (req, res) => {
   try {
      if (isDevStore()) {
         for (let i = devNotifications.length - 1; i >= 0; i -= 1) {
            if (devNotifications[i].isRead) devNotifications.splice(i, 1);
         }
         return res.status(200).json({ success: true, message: 'Read notifications cleared' });
      }
      await Notification.deleteMany({ $or: [{ user: req.user.id }, { isAdminAlert: true }], isRead: true });
      res.status(200).json({ success: true, message: 'Read notifications cleared' });
   } catch (error) {
      res.status(500).json({ success: false, message: error.message });
   }
};
