const mongoose = require('mongoose');

const emergencyRequestSchema = new mongoose.Schema({
  requesterId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requesterName: { type: String, required: true },
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  unitsRequired: { type: Number, required: true },
  urgencyLevel: { type: String, enum: ['Standard', 'High', 'Critical'], required: true },
  operationTime: { type: Date, required: true },
  location: { 
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], required: true } 
  },
  status: { type: String, enum: ['Searching', 'Matched', 'In-Transit', 'Completed', 'Cancelled'], default: 'Searching' },
  acceptedDonorId: { type: mongoose.Schema.Types.ObjectId, ref: 'DonorProfile', default: null },
  radiusTier: { type: Number, default: 3 }, 
  createdAt: { type: Date, default: Date.now, expires: 86400 } 
});

emergencyRequestSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('EmergencyRequest', emergencyRequestSchema);