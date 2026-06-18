const mongoose = require('mongoose')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true }, // Hashed
  phone: { type: String, required: true },
  role: { type: String, enum: ['Donor', 'Hospital', 'Admin'], required: true },
  fcmToken: { type: String } // For mobile push notifications if added later
}, 
{ timestamps: true });

module.exports=mongoose.model("User",userSchema)