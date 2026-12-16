const express = require('express');
const {
   getProducts,
   getProduct,
   createProduct,
   updateProduct,
   deleteProduct,
   adjustInventory,
   bulkUpdateProducts,
   bulkSpreadsheetUpdate,
   importProducts,
   createProductReview,
   deleteProductReview,
   setFeaturedOrder
} = require('../controllers/productController');
const { protect, admin, optionalProtect } = require('../middleware/authMiddleware');

const router = express.Router();

router.route('/')
   .get(getProducts)
   .post(protect, admin, createProduct);

router.put('/featured-order', protect, admin, setFeaturedOrder);
router.patch('/bulk', protect, admin, bulkUpdateProducts);
router.patch('/bulk-edit', protect, admin, bulkSpreadsheetUpdate);
router.post('/import', protect, admin, importProducts);
router.patch('/:id/inventory', protect, admin, adjustInventory);

router.route('/:id')
   .get(getProduct)
   .put(protect, admin, updateProduct)
   .delete(protect, admin, deleteProduct);

router.route('/:id/reviews')
   .post(optionalProtect, createProductReview);

router.route('/:id/reviews/:reviewId')
   .delete(protect, admin, deleteProductReview);

module.exports = router;
