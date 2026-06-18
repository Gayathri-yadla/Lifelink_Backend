const DonorProfile = require('../models/Donormodel');

const updateLocation = async (req, res) => {
  try {
    const { longitude, latitude } = req.body;

    if (!longitude || !latitude) {
      return res.status(400).json({ message: "Coordinates (longitude, latitude) are required." });
    }

    // Update donor's location in their profile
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
    console.error("Tracking Error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = { updateLocation };