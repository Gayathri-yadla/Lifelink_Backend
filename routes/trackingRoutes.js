const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMIddleware');
const { updateLocation } = require('../controllers/donorResponseController');

// Donor continuously posts location updates here
router.post('/update', protect, authorize('Donor'), updateLocation);

module.exports = router;