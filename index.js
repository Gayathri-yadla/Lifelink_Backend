const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// Import Services
const { initSocket } = require('./services/socketService');

// Import Routes
const authRoutes = require('./routes/authRoutes');
const requestRoutes = require('./routes/requestRoutes');
const trackingRoutes = require('./routes/trackingRoutes');
const donorRoutes = require('./routes/donorRoutes');

const app = express();
const server = http.createServer(app);

// 1. Initialize Socket.IO with CORS
const io = new Server(server, {
    cors: {
        origin: process.env.CLIENT_URL || 'http://localhost:5173',
        methods: ['GET', 'POST', 'PUT'],
        credentials: true
    }
});

// Pass the `io` instance to our socket service
initSocket(io);

// 2. Middleware
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:3000'],
    credentials: true
}));

app.use(express.json());

// 3. Database Connection (MongoDB)
mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/lifelink')
.then(() => console.log('🟢 MongoDB Connected'))
.catch(err => console.error('🔴 MongoDB Connection Error:', err));

// 4. API Routes
app.use('/api/auth', authRoutes);
app.use('/api/request', requestRoutes); 
app.use('/api/tracking', trackingRoutes);
app.use('/api/donor', donorRoutes);

// 5. Start Server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`Waiting for emergency requests...`);
});