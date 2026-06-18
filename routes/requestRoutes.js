const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

const { createEmergencyRequest, getMyRequests,getRadarData } = require('../controllers/requestController');
const { acceptRequest } = require('../controllers/donorResponseController');

// 🚨 ALLOW BOTH ROLES to create and view requests
router.post('/create', protect, authorize('Hospital', 'Donor'), createEmergencyRequest);
router.get('/my-requests', protect, authorize('Hospital', 'Donor'), getMyRequests); 
// Add this to your route file
router.get('/radar/:requestId', protect, authorize('Hospital', 'Donor'), getRadarData);
// Donors responding to requests
router.put('/accept/:id', protect, authorize('Donor'), acceptRequest);

module.exports = router;