const EmergencyRequest = require('../models/EmergencyRequestmodel');
const HospitalProfile = require('../models/Hospitalmodel');
const DonorProfile = require('../models/Donormodel');

const { updateDonorLiveLocation, removeDonorFromLiveMap } = require('../services/redisService');
// Assuming io is accessible or we create a helper in socketService to get it
const { getIo } = require('../services/socketService'); // We will assume a getIo export or use a standard event emitter

// @desc    Accept an emergency request
// @route   PUT /api/request/accept/:id
// @access  Private (Donor Only)
const acceptRequest = async (req, res) => {
    try {
        const requestId = req.params.id;
        const donorId = req.user._id;

        // 1. Check if request is still available
        const request = await EmergencyRequest.findById(requestId);
        if (!request) return res.status(404).json({ message: 'Request not found' });
        if (request.status !== 'Searching') {
            return res.status(400).json({ message: 'This request has already been accepted or fulfilled.' });
        }

        // 2. Find Donor Profile
        const donor = await DonorProfile.findOne({ userId: donorId }).populate('userId', 'name phone');
        if (!donor) return res.status(404).json({ message: 'Donor profile not found' });

        // 3. Update Request Status
        request.status = 'In-Transit';
        request.acceptedDonorId = donor._id;
        await request.save();

        // 4. Update Donor Status (Remove from available pool temporarily)
        donor.isAvailable = false;
        await donor.save();
        await removeDonorFromLiveMap(donor._id); // Take them off the generic live map so they aren't pinged for new emergencies

        // 5. Notify Hospital via Socket that a donor is on the way
        // In a real app, you would export a `getIo()` function from socketService.js to emit this
        // io.to(request.hospitalId.toString()).emit('donor_accepted', { donorName: donor.userId.name, phone: donor.userId.phone });

        res.status(200).json({
            message: 'Successfully accepted request. Live tracking activated.',
            request: request
        });

    } catch (error) {
        res.status(500).json({ message: 'Server error while accepting request', error: error.message });
    }
};

// @desc    Update Donor Live Location (Pinged every 10-15 seconds by Donor App)
// @route   POST /api/tracking/update
// @access  Private (Donor Only)

const updateLocation = async (req, res) => {
  try {
    const { longitude, latitude } = req.body;

    if (!longitude || !latitude) {
      return res.status(400).json({ message: "Coordinates are required." });
    }

    // Update the donor's location in the database
    const updatedDonor = await DonorProfile.findOneAndUpdate(
      { userId: req.user._id },
      { 
        homeLocation: { 
          type: 'Point', 
          coordinates: [parseFloat(longitude), parseFloat(latitude)] 
        } 
      },
      { new: true }
    );

    if (!updatedDonor) {
      return res.status(404).json({ message: "Donor profile not found." });
    }

    res.status(200).json({ message: "Location updated successfully." });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getDonorProfile = async (req, res) => {
    try {
        const donor = await DonorProfile.findOne({ userId: req.user._id }).populate('userId', 'name');
        res.status(200).json(donor);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const toggleAvailability = async (req, res) => {
    const donor = await DonorProfile.findOne({ userId: req.user._id });
    donor.isAvailable = !donor.isAvailable;
    await donor.save();
    res.json({ isAvailable: donor.isAvailable });
};
module.exports = { getDonorProfile, acceptRequest, updateLocation ,toggleAvailability};