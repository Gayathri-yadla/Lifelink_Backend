const mongoose=require('mongoose')

const notificationSchema = new mongoose.Schema({
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'EmergencyRequest' }, // Optional: null if it's a general system message
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // Usually the Hospital or Admin ID
  receiverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, // The Donor receiving the alert
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['Emergency_Alert', 'Request_Update', 'System_Message', 'Reminder'], required: true },
  isRead: { type: Boolean, default: false }
}, 
{ timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);