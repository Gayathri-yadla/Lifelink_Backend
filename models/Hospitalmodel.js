const mongoose = require('mongoose')

const hospitalProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  hospitalName: { type: String, required: true },
  registrationNumber: { type: String, required: true },
  contactPerson: { type: String, required: true },
  city: { type: String, required: true },
  location: {
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  }
});
hospitalProfileSchema.index({ location: '2dsphere' });

module.exports=mongoose.model('HospitalProfile',hospitalProfileSchema)