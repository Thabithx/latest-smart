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
   cancelFulfillment,
   updateFulfillmentTracking,
   refundOrder,
   addOrderNote,
   updateOrderStaffNote,
   archiveOrder,
   updateOrderTags,
   duplicateOrder,
   sendOrderInvoice,
   voidOrder,
   assignOrderStaff,
   editOrderItems,
   editOrderTimelineNote,
   deleteOrderTimelineNote
} = require('../controllers/orderController');
const { protect, admin, optionalProtect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/', optionalProtect, createOrder);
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
router.route('/:id/fulfillments/:fulfillmentId/cancel').put(admin, cancelFulfillment);
router.route('/:id/fulfillments/:fulfillmentId/tracking').put(admin, updateFulfillmentTracking);
router.route('/:id/refund').post(admin, refundOrder);
router.route('/:id/note').post(admin, addOrderNote).put(admin, updateOrderStaffNote);
router.route('/:id/archive').put(admin, archiveOrder);
router.route('/:id/tags').put(admin, updateOrderTags);
router.route('/:id/duplicate').post(admin, duplicateOrder);
router.route('/:id/send-invoice').post(admin, sendOrderInvoice);
router.route('/:id/void').put(admin, voidOrder);
router.route('/:id/assign').put(admin, assignOrderStaff);
router.route('/:id/items').put(admin, editOrderItems);
router.route('/:id/note/:noteId').put(admin, editOrderTimelineNote).delete(admin, deleteOrderTimelineNote);

module.exports = router;
