const express = require('express');
const { getLaunches, createLaunch, updateLaunch, deleteLaunch } = require('../controllers/launchController');
const { protect, admin } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, admin);
router.route('/').get(getLaunches).post(createLaunch);
router.route('/:id').put(updateLaunch).delete(deleteLaunch);

module.exports = router;
