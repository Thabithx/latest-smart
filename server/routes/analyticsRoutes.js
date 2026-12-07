const express = require('express');
const router = express.Router();
const { logVisit, trackEvent, getRecommendations } = require('../controllers/analyticsController');

router.post('/log-visit', logVisit);
router.post('/event', trackEvent);
router.get('/recommendations', getRecommendations);

module.exports = router;
