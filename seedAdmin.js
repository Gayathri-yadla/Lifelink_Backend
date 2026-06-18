// backend/seedAdmin.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import your User model
const User = require('./models/Usermodel');

const seedSuperAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('🟢 Connected to MongoDB for seeding...');

        // Check if admin already exists to prevent duplicates
        const existingAdmin = await User.findOne({ email: 'admin@lifelink.com' });
        if (existingAdmin) {
            console.log('⚠️ Admin account already exists!');
            process.exit(0);
        }

        // Hash the password securely
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('SuperSecretPassword123!', salt);

        // Inject the Admin directly into the DB
        await User.create({
            name: 'System Administrator',
            email: 'admin@lifelink.com', // The official company email
            password: hashedPassword,
            phone: '0000000000',
            role: 'Admin'
        });

        console.log('✅ Super Admin successfully created!');
        process.exit(0);

    } catch (error) {
        console.error('🔴 Error seeding admin:', error);
        process.exit(1);
    }
};

seedSuperAdmin();