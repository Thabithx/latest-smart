const express = require('express');
const router = express.Router();
const {
   getDiscounts,
   createDiscount,
   updateDiscount,
   deleteDiscount,
   validateDiscount,
   getAutomaticDiscounts
} = require('../controllers/discountController');
const { protect, admin } = require('../middleware/authMiddleware');

router.post('/validate', validateDiscount);
router.get('/automatic', getAutomaticDiscounts);

router.use(protect, admin);
router.route('/').get(getDiscounts).post(createDiscount);
router.route('/:id').put(updateDiscount).delete(deleteDiscount);

module.exports = router;
