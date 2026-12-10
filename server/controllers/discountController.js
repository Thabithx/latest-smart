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

// Shared discount calculator for both percentage/fixed/free_shipping/buy_x_get_y
function evaluateDiscountEligibility(discount, subtotal = 0, items = []) {
   if (!discount || discount.status !== 'active') {
      return { valid: false, message: 'Invalid or inactive discount code' };
   }
   const now = new Date();
   if (discount.startsAt && new Date(discount.startsAt) > now) {
      return { valid: false, message: 'Discount campaign has not started yet' };
   }
   if (discount.endsAt && new Date(discount.endsAt) < now) {
      return { valid: false, message: 'Discount code has expired' };
   }
   if (discount.usageLimit > 0 && discount.usageCount >= discount.usageLimit) {
      return { valid: false, message: 'Discount usage limit reached' };
   }
   if (Number(subtotal) < Number(discount.minOrderAmount || 0)) {
      return {
         valid: false,
         message: `Minimum spend LKR ${Number(discount.minOrderAmount || 0).toLocaleString()} required`
      };
   }

   const totalQty = (items || []).reduce((s, i) => s + Number(i.qty || 1), 0);
   if (discount.minQuantity > 0 && items.length > 0 && totalQty < discount.minQuantity) {
      return { valid: false, message: `Minimum ${discount.minQuantity} item(s) required` };
   }

   // Filter eligible subtotal if product or collection targeting is set
   let eligibleSubtotal = Number(subtotal || 0);
   let eligibleItems = Array.isArray(items) ? items : [];
   if (eligibleItems.length > 0) {
      const prodIds = new Set((discount.eligibleProductIds || []).map(String));
      const colIds = new Set((discount.eligibleCollectionIds || []).map(String));
      if (prodIds.size > 0 || colIds.size > 0) {
         eligibleItems = eligibleItems.filter((it) => {
            const pId = String(it.product || it._id || '');
            const pCats = (it.categories || (it.category ? [it.category] : [])).map((c) => String(c?._id || c));
            return (prodIds.size > 0 && prodIds.has(pId)) || (colIds.size > 0 && pCats.some((c) => colIds.has(c)));
         });
         if (eligibleItems.length === 0) {
            return { valid: false, message: 'No items in cart qualify for this discount' };
         }
         eligibleSubtotal = eligibleItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.qty || 1), 0);
      }
   }

   let discountAmount = 0;
   if (discount.type === 'percentage') {
      discountAmount = Math.round((eligibleSubtotal * Number(discount.value || 0)) / 100);
   } else if (discount.type === 'fixed_amount') {
      discountAmount = Math.min(eligibleSubtotal, Number(discount.value || 0));
   } else if (discount.type === 'buy_x_get_y') {
      const buyX = Math.max(1, Number(discount.buyQty || 2));
      const getY = Math.max(1, Number(discount.getQty || 1));
      const groupSize = buyX + getY;
      const expandedUnits = [];
      for (const it of eligibleItems) {
         const q = Math.max(1, Number(it.qty || 1));
         for (let k = 0; k < q; k++) expandedUnits.push(Number(it.price || 0));
      }
      expandedUnits.sort((a, b) => a - b);
      const freeUnitsCount = Math.floor(expandedUnits.length / groupSize) * getY;
      discountAmount = expandedUnits.slice(0, freeUnitsCount).reduce((s, p) => s + p, 0);
   }

   return {
      valid: true,
      discount,
      discountAmount,
      freeShipping: discount.type === 'free_shipping'
   };
}

// @desc    Validate a discount code at checkout or draft order
// @route   POST /api/discounts/validate
// @access  Public
exports.validateDiscount = async (req, res) => {
   try {
      const { code, subtotal = 0, items = [] } = req.body;
      if (isDevStore()) {
         const normalized = String(code || '').trim().toUpperCase();
         const found = devStore.getDiscounts().find((d) => d.code === normalized);
         const result = evaluateDiscountEligibility(found, Number(subtotal), items);
         return res.status(result.valid ? 200 : 400).json({ success: result.valid, ...result });
      }

      const normalized = String(code || '').trim().toUpperCase();
      const discount = await Discount.findOne({ code: normalized, status: 'active' });
      const result = evaluateDiscountEligibility(discount, Number(subtotal), items);
      return res.status(result.valid ? 200 : 400).json({ success: result.valid, ...result });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @desc    List active automatic discounts
// @route   GET /api/discounts/automatic
// @access  Public
exports.getAutomaticDiscounts = async (req, res) => {
   try {
      const all = isDevStore() ? devStore.getDiscounts() : await Discount.find({ status: 'active', isAutomatic: true });
      const activeAuto = all.filter((d) => d.status === 'active' && d.isAutomatic);
      res.status(200).json({ success: true, data: activeAuto });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

exports.evaluateDiscountEligibility = evaluateDiscountEligibility;
