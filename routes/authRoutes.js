const express = require('express');
const router = express.Router();
const { registerUser, loginUser } = require('../controllers/authController');

// Standard REST API Routes for Authentication
router.post('/register', registerUser);
router.post('/login', loginUser);

module.exports = router;