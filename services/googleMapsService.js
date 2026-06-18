const axios = require('axios');

/**
 * Calculates real-time traffic ETA between the hospital and eligible donors.
 * @param {Array} hospitalCoords - [longitude, latitude]
 * @param {Array} donors - Array of DonorProfile mongoose documents
 * @returns {Array} - Donors array mapped with ETA and distance data
 */
const getTrafficETA = async (hospitalCoords, donors) => {
    if (!donors || donors.length === 0) return [];
    
    if (!process.env.GOOGLE_MAPS_API_KEY) {
        console.warn("⚠️ Google Maps API Key missing. Falling back to mock ETA data.");
        return donors.map(donor => ({
            ...donor.toObject(),
            etaText: '10 mins (Mock)',
            durationSeconds: Math.floor(Math.random() * 1200) + 300, // 5 to 20 mins
            distanceText: '3.5 km (Mock)'
        }));
    }

    const [hospLng, hospLat] = hospitalCoords;
    const destination = `${hospLat},${hospLng}`;
    
    // Format origins for Google API (lat,lng|lat,lng|...)
    const origins = donors.map(d => {
        const [lng, lat] = d.homeLocation.coordinates; 
        return `${lat},${lng}`;
    }).join('|');

    try {
        const response = await axios.get(`https://maps.googleapis.com/maps/api/distancematrix/json`, {
            params: {
                origins: origins,
                destinations: destination,
                departure_time: 'now', // Required for traffic modeling
                key: process.env.GOOGLE_MAPS_API_KEY
            }
        });

        const elements = response.data.rows;

        // Map the Google API results back to our donor array
        return donors.map((donor, index) => {
            const result = elements[index].elements[0];
            const hasData = result.status === 'OK';
            
            return {
                ...donor.toObject(),
                etaText: hasData && result.duration_in_traffic ? result.duration_in_traffic.text : 'Unknown ETA',
                durationSeconds: hasData && result.duration_in_traffic ? result.duration_in_traffic.value : 999999,
                distanceText: hasData ? result.distance.text : 'Unknown Distance'
            };
        });
    } catch (error) {
        console.error('Google Maps API Error:', error.message);
        return donors.map(donor => ({ ...donor.toObject(), durationSeconds: 999999 }));
    }
};

module.exports = { getTrafficETA };