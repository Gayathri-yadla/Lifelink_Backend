const User = require('../models/Usermodel');
const DonorProfile = require('../models/Donormodel');
const HospitalProfile = require('../models/Hospitalmodel');
const EmergencyRequest = require('../models/EmergencyRequestmodel');
const nodemailer = require('nodemailer');

// @desc    Delete user account, clean up associated data, and send termination email
// @route   DELETE /api/admin/users/:id
// @access  Private (Admin Only)
const deleteUserAndNotify = async (req, res) => {
  try {
    const userId = req.params.id;

    // 1. Find the user first (we need their email and role before we delete them)
    const userToDelete = await User.findById(userId);
    if (!userToDelete) {
      return res.status(404).json({ message: 'User not found.' });
    }

    // Security Check: Prevent the Admin from accidentally deleting themselves
    if (userToDelete.role === 'Admin') {
      return res.status(403).json({ message: 'Cannot delete an Admin account.' });
    }

    // 2. Set up Nodemailer to send the termination alert
    // (Ensure you have EMAIL_USER and EMAIL_PASS in your .env file)
    const transporter = nodemailer.createTransport({
      service: 'gmail', 
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userToDelete.email,
      subject: 'Account Termination Notice - LifeLink',
      html: `
        <div style="font-family: Arial, sans-serif; color: #333;">
          <h2 style="color: #d9534f;">Account Terminated</h2>
          <p>Dear ${userToDelete.name},</p>
          <p>Your account on LifeLink has been permanently deactivated by our administration team due to a violation of our terms of service or detection of fraudulent activity.</p>
          <p>If you believe this was a mistake, please reply to this email to contact support.</p>
          <br/>
          <p>Regards,</p>
          <p><strong>The LifeLink Security Team</strong></p>
        </div>
      `
    };

    // Send the email BEFORE deleting, otherwise the email string is lost
    await transporter.sendMail(mailOptions);

    // 3. Cascading Delete: Remove their associated profiles based on their role
    if (userToDelete.role === 'Donor') {
      await DonorProfile.findOneAndDelete({ userId: userId });
      // Optional: Remove them from any active emergency requests they accepted
      await EmergencyRequest.updateMany(
        { acceptedDonorId: userId },
        { $set: { status: 'Searching', acceptedDonorId: null } }
      );
    } else if (userToDelete.role === 'Hospital') {
      await HospitalProfile.findOneAndDelete({ userId: userId });
      // Delete all emergency requests created by this fake hospital
      await EmergencyRequest.deleteMany({ requesterId: userId });
    }

    // 4. Finally, delete the core User record
    await User.findByIdAndDelete(userId);

    res.status(200).json({ 
      message: 'User successfully deleted, associated data cleared, and termination email sent.' 
    });

  } catch (error) {
    console.error('🔴 Admin Delete Error:', error);
    res.status(500).json({ message: 'Server error during deletion process.', error: error.message });
  }
};

module.exports = { deleteUserAndNotify };