const nodemailer = require('nodemailer');

let io;

// Configure Nodemailer Transporter
// Ensure you add EMAIL_USER and EMAIL_PASS to your .env file
const transporter = nodemailer.createTransport({
    service: 'gmail', // You can change this to SendGrid, SES, etc.
    auth: {
        user: process.env.EMAIL_USER || 'your-email@gmail.com',
        pass: process.env.EMAIL_PASS || 'your-app-password'
    }
});

/**
 * Initializes the Socket.IO instance and sets up connection listeners.
 * Called once from server.js.
 */
const initSocket = (socketIoInstance) => {
    io = socketIoInstance;
    
    io.on('connection', (socket) => {
        console.log(`🔌 New client connected: ${socket.id}`);

        // Donors join a room using their MongoDB User ID
        socket.on('join_user_room', (userId) => {
            socket.join(userId);
            console.log(`User ${userId} joined their personal notification room.`);
        });

        socket.on('disconnect', () => {
            console.log(`🔌 Client disconnected: ${socket.id}`);
        });
    });
};

/**
 * Emits the emergency request to specific matched donors via Socket and Email.
 */
const notifyDonors = (sortedDonors, requestData) => {
    if (!io) {
        console.warn('Socket.io not initialized. Proceeding with email notifications only.');
    }

    sortedDonors.forEach(async (donor) => {
        const messageBody = `URGENT: ${requestData.bloodGroup} needed! You are approx ${donor.etaText} away.`;

        // 1. Emit live Socket.IO alert (if user is currently online)
        if (io) {
            io.to(donor.userId._id.toString()).emit('emergency_alert', {
                requestId: requestData._id,
                hospitalName: requestData.hospitalName,
                bloodGroup: requestData.bloodGroup,
                unitsRequired: requestData.unitsRequired,
                urgencyLevel: requestData.urgencyLevel,
                eta: donor.etaText,
                distance: donor.distanceText,
                message: messageBody
            });
        }

        // 2. Dispatch fallback Email via Nodemailer
        // Assumes donor.userId was populated and contains the user's email address
        if (donor.userId && donor.userId.email) {
            try {
                await transporter.sendMail({
                    from: `"LifeLink Emergency" <${process.env.EMAIL_USER || 'noreply@lifelink.com'}>`,
                    to: donor.userId.email,
                    subject: `URGENT: Blood Type ${requestData.bloodGroup} Needed at ${requestData.hospitalName}`,
                    html: `
                        <div style="font-family: Arial, sans-serif; padding: 20px; border: 1px solid #ff4d4d; border-radius: 8px;">
                            <h2 style="color: #ff4d4d;">Emergency Blood Request</h2>
                            <p><strong>Hospital:</strong> ${requestData.hospitalName}</p>
                            <p><strong>Blood Group Needed:</strong> <span style="font-size: 1.2em; font-weight: bold; color: #cc0000;">${requestData.bloodGroup}</span></p>
                            <p><strong>Units Required:</strong> ${requestData.unitsRequired}</p>
                            <p><strong>Urgency:</strong> ${requestData.urgencyLevel}</p>
                            <p><strong>Your ETA:</strong> ${donor.etaText}</p>
                            <hr style="border-top: 1px solid #eee; my: 15px;" />
                            <p>${messageBody}</p>
                            <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}/requests/${requestData._id}" 
                               style="display: inline-block; padding: 10px 20px; margin-top: 15px; background-color: #ff4d4d; color: white; text-decoration: none; border-radius: 5px; font-weight: bold;">
                               View Request & Respond
                            </a>
                        </div>
                    `
                });
                console.log(`✉️ Email alert sent to ${donor.userId.email}`);
            } catch (emailError) {
                console.error(`Failed to send email to ${donor.userId.email}:`, emailError);
            }
        }
    });
    
    console.log(`📢 Alerts dispatched to ${sortedDonors.length} donors.`);
};

module.exports = { initSocket, notifyDonors };