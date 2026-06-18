const mongoose=require('mongoose')

const donorProfileSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'], required: true },
  age: { type: Number, required: true },
  weight: { type: Number, required: true },
  city: { type: String, required: true },
  // MongoDB GeoJSON for static home/work location (fallback if live tracking is off)
  homeLocation: { 
    type: { type: String, default: 'Point' },
    coordinates: { type: [Number], required: true } // [longitude, latitude]
  },
  isAvailable: { type: Boolean, default: true },
  emailAlertsEnabled: { type: Boolean, default: true },
  whatsappAlertsEnabled: { type: Boolean, default: true },
  reliabilityScore: { type: Number, default: 100 }, // Drops if they accept but don't show up
  lastDonationDate: { type: Date },
  totalDonations: { type: Number, default: 0 }
});
donorProfileSchema.index({ homeLocation: '2dsphere' });

module.exports=mongoose.model("DonorProfile",donorProfileSchema)