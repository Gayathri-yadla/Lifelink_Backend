const EmergencyRequest = require('../models/EmergencyRequestmodel');
const HospitalProfile = require('../models/Hospitalmodel');
const DonorProfile = require('../models/Donormodel');

const { findNearbyLiveDonors } = require('../services/redisService');
const { getTrafficETA } = require('../services/googleMapsService');
const { notifyDonors } = require('../services/socketService');

// @desc    Create emergency blood request & find initial donors
// @route   POST /api/request/create
// @access  Private (Hospital)
const createEmergencyRequest = async (req, res) => {
  try {
    // 1. Destructure payload to match EmergencyRequestModal.jsx structure
    const { 
      patientName, 
      bloodGroup, 
      unitsRequired, 
      urgencyLevel, 
      operationTime, 
      hospitalLocation 
    } = req.body;

    // 2. Validate coordinates from the nested object
    if (!hospitalLocation || !hospitalLocation.coordinates || hospitalLocation.coordinates.length !== 2) {
        return res.status(400).json({ message: "Emergency coordinates (longitude, latitude) are required." });
    }
    
    // hospitalLocation.coordinates is [lng, lat]
    const [longitude, latitude] = hospitalLocation.coordinates;
    const emergencyCoords = [parseFloat(longitude), parseFloat(latitude)];

    // 3. Determine Requester Name
    let requesterName = req.user.name; 
    if (req.user.role === 'Hospital') {
        const hospital = await HospitalProfile.findOne({ userId: req.user._id });
        if (hospital) requesterName = hospital.hospitalName;
    }

    // 4. Create the Request in MongoDB
    const newRequest = await EmergencyRequest.create({
      requesterId: req.user._id,
      requesterName: requesterName,
      patientName,
      bloodGroup,
      unitsRequired,
      urgencyLevel,
      operationTime, // Already converted to ISO string in the frontend
      location: { type: 'Point', coordinates: emergencyCoords },
      status: 'Searching',
      radiusTier: 3
    });

    // 5. Search Redis
    const nearbyDonors = await findNearbyLiveDonors(emergencyCoords[0], emergencyCoords[1], 3);
    
    const donorIds = nearbyDonors
        .map(d => (typeof d === 'object' ? d.member : d))
        .filter(id => id !== null);
    
    // 6. FILTER: Check Blood Group and Availability
    const eligibleDonors = await DonorProfile.find({
        userId: { $in: donorIds, $ne: req.user._id }, 
        bloodGroup: bloodGroup,
        isAvailable: true // Ensure this field exists in your schema
    }).populate('userId', 'name phone email');
    
    // 7. ETA & SORTING
    const donorsWithETA = await getTrafficETA(emergencyCoords, eligibleDonors);

    donorsWithETA.sort((a, b) => a.durationSeconds - b.durationSeconds);
    const topDonorsToPing = donorsWithETA.slice(0, 5);

    // 8. NOTIFY
    notifyDonors(topDonorsToPing, { ...newRequest.toObject(), hospitalName: requesterName });
    
    res.status(201).json({
      message: 'Emergency request active. Searching for donors.',
      requestId: newRequest._id,
      pingedDonorsCount: topDonorsToPing.length
    });

  } catch (error) {
    console.error("Controller Error:", error);
    res.status(500).json({ message: 'Server Error processing emergency request', error: error.message });
  }
};

const getMyRequests = async (req, res) => {
    try {
        const requests = await EmergencyRequest.find({ requesterId: req.user._id }).sort({ createdAt: -1 });
        res.status(200).json(requests);
    } catch (error) {
        res.status(500).json({ message: 'Server Error fetching requests', error: error.message });
    }
}
const getRadarData = async (req, res) => {
    try {
        const request = await EmergencyRequest.findById(req.params.requestId);
        
        if (!request) {
            return res.status(404).json({ message: "Emergency request not found" });
        }

        // Fetch donors who matched the criteria for this request
        // We will improve this filter as we build the "Accept" logic
        const donors = await DonorProfile.find({
            bloodGroup: request.bloodGroup
        }).populate('userId', 'name phone');
        
        res.status(200).json({ request, donors });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
module.exports = { createEmergencyRequest, getMyRequests,getRadarData };