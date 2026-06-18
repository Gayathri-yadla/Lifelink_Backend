const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');
const { getDonorProfile, toggleAvailability } = require('../controllers/donorResponseController');

// Existing Profile route
router.get('/profile', protect, authorize('Donor'), getDonorProfile);

// NEW: Toggle Availability route
router.put('/toggle-availability', protect, authorize('Donor'), toggleAvailability);

module.exports = router;