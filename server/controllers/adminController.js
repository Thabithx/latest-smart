const Order = require('../models/Order');
const User = require('../models/User');
const Product = require('../models/Product');
const Visit = require('../models/Visit');
const { isDevStore } = require('../config/database');
const { computeExtendedDashboard } = require('../services/enterpriseStore');

// @desc    Get admin dashboard stats (Shopify Home & Extended Enterprise Telemetry)
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getDashboardStats = async (req, res) => {
   try {
      const { range = 'all' } = req.query;

      if (isDevStore()) {
         const data = await computeExtendedDashboard(range);
         return res.status(200).json({ success: true, data });
      }

      let startDate = new Date(0);
      const now = new Date();

      if (range === 'today') {
         startDate = new Date(now.setHours(0, 0, 0, 0));
      } else if (range === 'week') {
         startDate = new Date(now.setDate(now.getDate() - 7));
      } else if (range === 'month') {
         startDate = new Date(now.setMonth(now.getMonth() - 1));
      } else if (range === '6month') {
         startDate = new Date(now.setMonth(now.getMonth() - 6));
      } else if (range === 'year') {
         startDate = new Date(now.setFullYear(now.getFullYear() - 1));
      }

      const [paidOrders, allRangeOrders, userCount, products, visitorCount, recentOrders] = await Promise.all([
         Order.find({
            createdAt: { $gte: startDate },
            isPaid: true,
            status: { $nin: ['cancelled', 'returned', 'draft'] }
         }),
         Order.find({
            createdAt: { $gte: startDate },
            status: { $ne: 'draft' }
         }),
         User.countDocuments({ role: 'user' }),
         Product.find({}).select('name images price salePrice stock variants status'),
         Visit.countDocuments({ createdAt: { $gte: startDate } }),
         Order.find({}).populate('user', 'name email').sort('-createdAt').limit(6)
      ]);

      const grossRevenue = paidOrders.reduce((acc, order) => acc + (order.totalPrice || 0), 0);
      const netSales = paidOrders.reduce((acc, order) => acc + Math.max(0, (order.totalPrice || 0) - (order.refundedAmount || 0)), 0);
      const averageOrderValue = paidOrders.length > 0 ? Math.round(grossRevenue / paidOrders.length) : 0;

      const inventoryOutflow = paidOrders.reduce((acc, order) => {
         return acc + order.orderItems.reduce((itemAcc, item) => itemAcc + item.qty, 0);
      }, 0);

      const fulfillmentNeededCount = await Order.countDocuments({
         status: { $nin: ['draft', 'delivered', 'completed', 'cancelled', 'returned'] }
      });
      const draftOrdersCount = await Order.countDocuments({ status: 'draft' });

      const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= 10).slice(0, 8);
      const conversionRate = visitorCount > 0 ? Number(((allRangeOrders.length / visitorCount) * 100).toFixed(2)) : 0;

      // Build 7-bucket time series for Shopify chart
      const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const buckets = dayLabels.map((label) => ({ label, revenue: 0, orders: 0 }));
      paidOrders.forEach((order) => {
         const d = new Date(order.createdAt);
         const dayIdx = (d.getDay() + 6) % 7;
         buckets[dayIdx].revenue += order.totalPrice || 0;
         buckets[dayIdx].orders += 1;
      });

      // Top selling products map
      const soldMap = new Map();
      paidOrders.forEach((order) => {
         (order.orderItems || []).forEach((item) => {
            const key = String(item.product || item.name);
            const cur = soldMap.get(key) || { _id: key, name: item.name, image: item.image, unitsSold: 0, revenue: 0 };
            cur.unitsSold += item.qty || 1;
            cur.revenue += (item.price || 0) * (item.qty || 1);
            soldMap.set(key, cur);
         });
      });
      const topProducts = Array.from(soldMap.values())
         .sort((a, b) => b.revenue - a.revenue)
         .slice(0, 5);

      const channelTotals = {};
      paidOrders.forEach((o) => {
         const ch = o.channel || 'Online Store';
         channelTotals[ch] = (channelTotals[ch] || 0) + (o.totalPrice || 0);
      });
      const channelBreakdown = Object.entries(channelTotals).map(([channel, amount]) => ({
         channel,
         amount,
         percent: grossRevenue > 0 ? Math.round((amount / grossRevenue) * 100) : 0
      }));

      const extended = await computeExtendedDashboard(range);
      res.status(200).json({
         success: true,
         data: {
            ...extended,
            range,
            grossRevenue,
            netSales,
            inventoryOutflow,
            clientRegistry: userCount,
            archiveMomentum: allRangeOrders.length,
            averageOrderValue,
            visitorCount,
            conversionRate,
            fulfillmentNeededCount,
            draftOrdersCount,
            lowStockCount: lowStockProducts.length,
            lowStockProducts,
            salesOverTime: buckets,
            topProducts,
            channelBreakdown,
            recentOrders
         }
      });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
