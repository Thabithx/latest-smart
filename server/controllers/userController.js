const User = require('../models/User');
const Order = require('../models/Order');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');

// @desc    Get all customers with order metrics (Shopify Customers)
// @route   GET /api/users
// @access  Private/Admin
exports.getUsers = async (req, res) => {
   try {
      if (isDevStore()) {
         const data = devStore.getCustomers();
         return res.status(200).json({ success: true, count: data.length, data });
      }

      const [users, orders] = await Promise.all([
         User.find().sort('-createdAt').lean(),
         Order.find({ status: { $ne: 'draft' } }).select('user email totalPrice createdAt orderNumber status orderItems shippingAddress').sort('-createdAt').lean()
      ]);

      const enriched = users.map((user) => {
         const userOrders = orders.filter(
            (o) => String(o.user || '') === String(user._id) || (o.email && o.email.toLowerCase() === user.email.toLowerCase())
         );
         const totalSpent = userOrders.reduce((sum, o) => sum + Number(o.totalPrice || 0), 0);
         const lastCity = userOrders[0]?.shippingAddress?.city || user.shippingAddress?.city || '';
         return {
            ...user,
            city: lastCity,
            ordersCount: userOrders.length,
            totalSpent,
            orders: userOrders.slice(0, 10)
         };
      });

      res.status(200).json({
         success: true,
         count: enriched.length,
         data: enriched
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private/Admin
exports.deleteUser = async (req, res) => {
   try {
      if (isDevStore()) {
         const deleted = devStore.deleteCustomer(req.params.id);
         if (!deleted) return res.status(404).json({ success: false, message: 'User not found' });
         return res.status(200).json({ success: true, data: {} });
      }

      const user = await User.findById(req.params.id);
      if (!user) {
         return res.status(404).json({ success: false, message: 'User not found' });
      }

      await user.deleteOne();

      res.status(200).json({
         success: true,
         data: {}
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
