const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/authMiddleware');

// Only someone with the exact 'Admin' role can hit these endpoints
router.use(protect, authorize('Admin'));

// 1. View Statistics & Activity
router.get('/stats', getPlatformStats); 

// 2. Manage Users
router.get('/users', getAllUsers); 

// 3. Delete Fake Account & Notify
router.delete('/users/:id', deleteUserAndNotify); 

module.exports = router;