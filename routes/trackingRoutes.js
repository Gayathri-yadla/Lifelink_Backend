const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { updateLocation } = require('../controllers/trackingController');

// Donor posts location updates here
router.post('/update', protect, authorize('Donor'), updateLocation);

module.exports = router;