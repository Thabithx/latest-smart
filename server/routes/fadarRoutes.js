const express = require('express');
const {
   getFadarConfig,
   createFadarParcel,
   batchCreateFadarParcels
} = require('../controllers/fadarController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/config', protect, admin, getFadarConfig);
router.post('/create-parcel', protect, admin, createFadarParcel);
router.post('/batch-create', protect, admin, batchCreateFadarParcels);

module.exports = router;
