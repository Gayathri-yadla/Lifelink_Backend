const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/Usermodel');
const DonorProfile = require('../models/Donormodel');
const HospitalProfile = require('../models/Hospitalmodel');

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'lifelink_super_secret_key', {
    expiresIn: '30d',
  });
};

// @desc    Register new user (Donor or Hospital)
// @route   POST /api/auth/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone, role, profileData } = req.body;

    // 1. Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // 2. Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // 3. Create base User record
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      phone,
      role,
    });

    // 4. Create role-specific profile linked to the User
    if (role === 'Donor') {
      await DonorProfile.create({
        userId: user._id,
        bloodGroup: profileData.bloodGroup,
        age: profileData.age,
        weight: profileData.weight,
        city: profileData.city,
        homeLocation: profileData.homeLocation // { type: 'Point', coordinates: [lng, lat] }
      });
    } else if (role === 'Hospital') {
      await HospitalProfile.create({
        userId: user._id,
        hospitalName: profileData.hospitalName,
        registrationNumber: profileData.registrationNumber,
        contactPerson: profileData.contactPerson,
        city: profileData.city,
        location: profileData.location
      });
    }

    // 5. Send success response with Token
    res.status(201).json({
      _id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      token: generateToken(user._id),
    });

  } catch (error) {
    res.status(500).json({ message: 'Server Error during registration', error: error.message });
  }
};

// @desc    Authenticate a user
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check for user email
    const user = await User.findOne({ email });

    // Validate password
    if (user && (await bcrypt.compare(password, user.password))) {
      res.json({
        _id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateToken(user._id),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error during login', error: error.message });
  }
};

module.exports = {
  registerUser,
  loginUser,
};