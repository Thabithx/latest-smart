const Launch = require('../models/Launch');
const Product = require('../models/Product');
const { isDevStore } = require('../config/database');
const devStore = require('../devStore');
const { clearProductCache } = require('../utils/productCache');

function fail(message, statusCode = 400) {
   return Object.assign(new Error(message), { statusCode });
}

function readLaunch(body) {
   const name = String(body.name || '').trim();
   const line = String(body.line || '').trim();
   const startsAt = new Date(body.startsAt);
   const endsAt = new Date(body.endsAt);
   if (!name) throw fail('Give the launch a name.');
   if (!body.startsAt || !body.endsAt || Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) {
      throw fail('Choose the first and last day.');
   }
   if (endsAt <= startsAt) throw fail('The last day must be after the first day.');
   if (!Array.isArray(body.productIds)) throw fail('Choose the pieces in this launch.');
   return { launch: { name, line, startsAt, endsAt }, productIds: [...new Set(body.productIds.map(String))] };
}

const sendError = (res, err) => {
   const duplicate = err.code === 11000;
   res.status(err.statusCode || 400).json({ success: false, message: duplicate ? 'Another launch already has this name.' : err.message });
};

// Exactly these pieces belong to the launch afterwards; any it had before go back to being sold normally
async function setPieces(launchId, productIds) {
   await Product.updateMany({ _id: { $in: productIds } }, { $set: { launch: launchId } });
   await Product.updateMany({ launch: launchId, _id: { $nin: productIds } }, { $set: { launch: null } });
   clearProductCache();
}

// @route   GET /api/launches (staff only, so upcoming names stay private)
exports.getLaunches = async (req, res) => {
   try {
      const data = isDevStore() ? devStore.getLaunches() : await Launch.find().sort({ startsAt: -1 }).lean();
      res.status(200).json({ success: true, data });
   } catch (err) {
      res.status(500).json({ success: false, message: err.message });
   }
};

// @route   POST /api/launches
exports.createLaunch = async (req, res) => {
   try {
      const { launch, productIds } = readLaunch(req.body);
      if (isDevStore()) return res.status(201).json({ success: true, data: devStore.saveLaunch(null, launch, productIds) });
      const created = await Launch.create(launch);
      await setPieces(created._id, productIds);
      res.status(201).json({ success: true, data: created });
   } catch (err) {
      sendError(res, err);
   }
};

// @route   PUT /api/launches/:id
exports.updateLaunch = async (req, res) => {
   try {
      const { launch, productIds } = readLaunch(req.body);
      const updated = isDevStore()
         ? devStore.saveLaunch(req.params.id, launch, productIds)
         : await Launch.findByIdAndUpdate(req.params.id, launch, { new: true, runValidators: true });
      if (!updated) throw fail('Launch not found', 404);
      if (!isDevStore()) await setPieces(updated._id, productIds);
      res.status(200).json({ success: true, data: updated });
   } catch (err) {
      sendError(res, err);
   }
};

// @route   DELETE /api/launches/:id
exports.deleteLaunch = async (req, res) => {
   try {
      // Deleting it with pieces inside would quietly put a closed launch back on sale
      const pieces = isDevStore()
         ? devStore.getProducts({ status: 'all' }).filter((p) => p.launch?._id === req.params.id).length
         : await Product.countDocuments({ launch: req.params.id });
      if (pieces > 0) throw fail(`Take its ${pieces} ${pieces === 1 ? 'piece' : 'pieces'} out first. Pieces outside a launch go back on sale.`);
      const removed = isDevStore() ? devStore.deleteLaunch(req.params.id) : await Launch.findByIdAndDelete(req.params.id);
      if (!removed) throw fail('Launch not found', 404);
      res.status(200).json({ success: true, data: {} });
   } catch (err) {
      sendError(res, err);
   }
};
