const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema({
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requesterName: { type: String, required: true }, // Could be "City Hospital" or "John Doe"
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  unitsRequired: { type: Number, required: true },
  urgencyLevel: { type: String, enum: ['Standard', 'High', 'Critical'], required: true },
  operationTime: { type: Date, required: true }, // 🚨 NEW FIELD ADDED
  location: { // The exact GPS pin of the emergency
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  status: { type: String, enum: ['Searching', 'Matched', 'In-Transit', 'Completed', 'Cancelled'], default: 'Searching' },
  acceptedDonorId: { type: mongoose.Schema.Types.ObjectId, ref: 'DonorProfile', default: null },
  radiusTier: { type: Number, default: 3 }, 
  createdAt: { type: Date, default: Date.now, expires: 86400 } 
});

// Adding a geospatial index so we can potentially search requests on a map later!
emergencyRequestSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('EmergencyRequest', emergencyRequestSchema);