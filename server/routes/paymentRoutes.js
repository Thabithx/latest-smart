const express = require('express');
const router = express.Router();
const {
   getPaymentConfig,
   initiatePayHerePayment,
   initiateKokoPayment,
   payHereNotify,
   kokoNotify,
   completeSandboxPayment,
   getPaymentOrderStatus
} = require('../controllers/paymentController');

router.get('/config', getPaymentConfig);
router.get('/status/:orderId', getPaymentOrderStatus);
router.post('/payhere/initiate', initiatePayHerePayment);
router.post('/payhere/notify', payHereNotify);
router.post('/koko/initiate', initiateKokoPayment);
router.post('/koko/notify', kokoNotify);
router.post('/dev-complete', completeSandboxPayment);

module.exports = router;
