const EmergencyRequest = require('../models/EmergencyRequestmodel');
const HospitalProfile = require('../models/Hospitalmodel');
const DonorProfile = require('../models/Donormodel');

const { findNearbyLiveDonors } = require('../services/redisService');
const { getTrafficETA } = require('../services/googleMapsService');
const { notifyDonors } = require('../services/socketService');

// @desc    Create emergency blood request & find initial donors
// @route   POST /api/request/create
// @access  Private (Hospital & Donor)
const createEmergencyRequest = async (req, res) => {
  try {
    const { patientName, bloodGroup, unitsRequired, urgencyLevel,operationTime, longitude, latitude } = req.body;

    // 1. Validate incoming GPS coordinates
    if (!longitude || !latitude) {
        return res.status(400).json({ message: "Emergency coordinates (longitude, latitude) are required." });
    }
    const emergencyCoords = [parseFloat(longitude), parseFloat(latitude)];

    // 2. Determine Requester Name dynamically
    let requesterName = req.user.name; // Default to the User's name
    if (req.user.role === 'Hospital') {
        const hospital = await HospitalProfile.findOne({ userId: req.user._id });
        if (hospital) requesterName = hospital.hospitalName;
    }

    // 3. Create the Request in MongoDB
    const newRequest = await EmergencyRequest.create({
      requesterId: req.user._id,
      requesterName: requesterName,
      patientName,
      bloodGroup,
      unitsRequired,
      urgencyLevel,
      operationTime,
      location: { type: 'Point', coordinates: emergencyCoords },
      status: 'Searching',
      radiusTier: 3
    });

    // 4. Search Redis using the dynamically provided emergency coordinates
    const nearbyDonors = await findNearbyLiveDonors(emergencyCoords[0], emergencyCoords[1], 3);
    console.log("📍 Raw Redis Output:", nearbyDonors);

    const donorIds = nearbyDonors.map(d => d.member || d.value || (typeof d === 'string' ? d : null)).filter(id => id !== null);
    
    // 5. FILTER: Check Blood Group, Availability
    // (Ensure we don't ping the user who is actually requesting the blood!)
    const eligibleDonors = await DonorProfile.find({
        _id: { $in: donorIds }, 
        userId: { $ne: req.user._id }, // Exclude the requester themselves
        bloodGroup: bloodGroup,
        isAvailable: true
    }).populate('userId', 'name phone email fcmToken');
    
    console.log("👤 Mongo Found Profiles:", eligibleDonors.length);

    // 6. ETA & SORTING
    const donorsWithETA = await getTrafficETA(emergencyCoords, eligibleDonors);

    donorsWithETA.sort((a, b) => {
        if (a.durationSeconds !== b.durationSeconds) return a.durationSeconds - b.durationSeconds; 
        return b.reliabilityScore - a.reliabilityScore;
    });

    const topDonorsToPing = donorsWithETA.slice(0, 5);

    // 7. NOTIFY (Passing requesterName instead of hospitalName so the email reads correctly)
    notifyDonors(topDonorsToPing, { ...newRequest.toObject(), hospitalName: requesterName });
    
    res.status(201).json({
      message: 'Emergency request active. Searching for donors.',
      requestId: newRequest._id,
      pingedDonorsCount: topDonorsToPing.length,
      pingedDonors: topDonorsToPing.map(d => ({ donorId: d._id, name: d.userId.name, eta: d.etaText }))
    });

  } catch (error) {
    res.status(500).json({ message: 'Server Error processing emergency request', error: error.message });
  }
};

// @desc    Get all active requests created by the logged-in user
// @route   GET /api/request/my-requests
// @access  Private (Hospital & Donor)
const getMyRequests = async (req, res) => {
    try {
        const requests = await EmergencyRequest.find({ requesterId: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Server Error fetching requests', error: error.message });
    }
}

module.exports = { createEmergencyRequest, getMyRequests };