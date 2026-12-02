const express = require('express');
const {
   createOrder,
   getMyOrders,
   getOrders,
   getGuestOrders,
   syncMyOrders,
   updateOrderStatus,
   updateOrderTracking,
   updateOrderAddress,
   batchUpdateOrderStatus,
   createAdminOrder,
   markOrderPaid,
   fulfillOrder,
   refundOrder,
   addOrderNote
} = require('../controllers/orderController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', createOrder);
router.get('/guest/:email', getGuestOrders);

router.use(protect);
router.put('/sync', syncMyOrders);

router.route('/')
   .get(admin, getOrders);

router.post('/admin/create', admin, createAdminOrder);
router.route('/myorders').get(getMyOrders);

router.route('/:id/status').put(admin, updateOrderStatus);
router.route('/batch-status').put(admin, batchUpdateOrderStatus);
router.route('/:id/tracking').put(admin, updateOrderTracking);
router.route('/:id/address').put(admin, updateOrderAddress);
router.route('/:id/mark-paid').put(admin, markOrderPaid);
router.route('/:id/fulfill').put(admin, fulfillOrder);
router.route('/:id/refund').post(admin, refundOrder);
router.route('/:id/note').post(admin, addOrderNote);

module.exports = router;
