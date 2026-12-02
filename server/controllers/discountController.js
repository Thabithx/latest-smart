const Discount = require('../models/Discount');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');

// @desc    Get all discount codes (Admin)
// @route   GET /api/discounts
// @access  Private/Admin
exports.getDiscounts = async (req, res) => {
   try {
      if (isDevStore()) {
         const data = devStore.getDiscounts();
         return res.status(200).json({ success: true, count: data.length, data });
      }
      const discounts = await Discount.find().sort('-createdAt');
      res.status(200).json({ success: true, count: discounts.length, data: discounts });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Create a discount code
// @route   POST /api/discounts
// @access  Private/Admin
exports.createDiscount = async (req, res) => {
   try {
      if (isDevStore()) {
         const data = devStore.createDiscount(req.body);
         return res.status(201).json({ success: true, data });
      }
      const discount = await Discount.create(req.body);
      res.status(201).json({ success: true, data: discount });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Update a discount code
// @route   PUT /api/discounts/:id
// @access  Private/Admin
exports.updateDiscount = async (req, res) => {
   try {
      if (isDevStore()) {
         const updated = devStore.updateDiscount(req.params.id, req.body);
         if (!updated) return res.status(404).json({ success: false, message: 'Discount not found' });
         return res.status(200).json({ success: true, data: updated });
      }
      const discount = await Discount.findByIdAndUpdate(req.params.id, req.body, {
         new: true,
         runValidators: true
      });
      if (!discount) return res.status(404).json({ success: false, message: 'Discount not found' });
      res.status(200).json({ success: true, data: discount });
   } catch (err) {
      res.status(400).json({ success: false, message: err.message });
   }
};

// @desc    Delete a discount code
// @route   DELETE /api/discounts/:id
// @access  Private/Admin
exports.deleteDiscount = async (req, res) => {
   try {
      if (isDevStore()) {
         const ok = devStore.deleteDiscount(req.params.id);
         if (!ok) return res.status(404).json({ success: false, message: 'Discount not found' });
         return res.status(200).json({ success: true, data: {} });
      }
      const discount = await Discount.findById(req.params.id);
      if (!discount) return res.status(404).json({ success: false, message: 'Discount not found' });
      await discount.deleteOne();
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    Validate a discount code at checkout or draft order
// @route   POST /api/discounts/validate
// @access  Public
exports.validateDiscount = async (req, res) => {
   try {
      const { code, subtotal = 0 } = req.body;
      if (isDevStore()) {
         const result = devStore.validateDiscount(code, Number(subtotal));
         return res.status(result.valid ? 200 : 400).json({ success: result.valid, ...result });
      }

      const normalized = String(code || '').trim().toUpperCase();
      const discount = await Discount.findOne({ code: normalized, status: 'active' });
      if (!discount) {
         return res.status(400).json({ success: false, valid: false, message: 'Invalid or inactive discount code' });
      }
      if (discount.usageLimit > 0 && discount.usageCount >= discount.usageLimit) {
         return res.status(400).json({ success: false, valid: false, message: 'Discount usage limit reached' });
      }
      if (Number(subtotal) < discount.minOrderAmount) {
         return res.status(400).json({
            success: false,
            valid: false,
            message: `Minimum spend LKR ${discount.minOrderAmount.toLocaleString()} required`
         });
      }

      let discountAmount = 0;
      if (discount.type === 'percentage') {
         discountAmount = Math.round((Number(subtotal) * discount.value) / 100);
      } else if (discount.type === 'fixed_amount') {
         discountAmount = Math.min(Number(subtotal), discount.value);
      }

      res.status(200).json({ success: true, valid: true, discount, discountAmount });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};
