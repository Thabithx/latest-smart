const User = require('../models/User');
const Order = require('../models/Order');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { createCollectionItem } = require('../services/enterpriseStore');

exports.getUsers = async (req, res) => {
   try {
      if (isDevStore()) {
         const data = devStore.getCustomers();
         return res.status(200).json({ success: true, count: data.length, data });
      }

      const [users, orders] = await Promise.all([
         User.find({ role: 'user' }).sort('-createdAt').lean(),
         Order.find({ status: { $ne: 'draft' } }).select('user email totalPrice createdAt orderNumber status orderItems shippingAddress').sort('-createdAt').lean()
      ]);

      const enriched = users.map((user) => {
         const userOrders = orders.filter(
            (o) => String(o.user || '') === String(user._id) || (o.email && o.email.toLowerCase() === user.email.toLowerCase())
         );
         const totalSpent = userOrders.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
         const lastCity = userOrders[0]?.shippingAddress?.city || user.shippingAddress?.city || '';
         const ordersCount = userOrders.length;
         return {
            ...user,
            city: lastCity,
            ordersCount,
            totalSpent,
            averageOrderValue: ordersCount > 0 ? Math.round(totalSpent / ordersCount) : 0,
            lastPurchaseAt: userOrders[0]?.createdAt || null,
            orders: userOrders.slice(0, 15)
         };
      });

      res.status(200).json({ success: true, count: enriched.length, data: enriched });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.createUser = async (req, res) => {
   try {
      if (isDevStore()) {
         const created = devStore.createCustomer(req.body);
         await createCollectionItem('activityLogs', {
            userId: req.user?.id,
            userName: req.user?.name || 'Admin',
            action: 'customer.create',
            entity: 'Customer',
            entityId: created._id,
            newValue: { email: created.email }
         });
         return res.status(201).json({ success: true, data: created });
      }
      const user = await User.create({
         name: req.body.name,
         email: req.body.email,
         phone: req.body.phone || '',
         password: req.body.password || `Temp#${Date.now().toString(36)}`,
         tags: req.body.tags || [],
         marketingConsent: Boolean(req.body.marketingConsent),
         shippingAddress: { address: req.body.address || '', city: req.body.city || '', phone: req.body.phone || '' }
      });
      res.status(201).json({ success: true, data: user });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.updateUser = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.updateCustomer(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Customer not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const updated = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
      if (!updated) return res.status(404).json({ success: false, message: 'Customer not found' });
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

exports.deleteUser = async (req, res) => {
   try {
      if (isDevStore()) {
         const deleted = devStore.deleteCustomer(req.params.id);
         if (!deleted) return res.status(404).json({ success: false, message: 'User not found' });
         return res.status(200).json({ success: true, data: {} });
      }
      const user = await User.findById(req.params.id);
      if (!user) return res.status(404).json({ success: false, message: 'User not found' });
      await user.deleteOne();
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
