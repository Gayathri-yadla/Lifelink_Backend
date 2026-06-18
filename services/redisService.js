const { createClient } = require('redis');

// Initialize Redis Client
const redisClient = createClient({
    url: process.env.REDIS_URL || 'redis://localhost:6379'
});

redisClient.on('error', (err) => console.error('Redis Client Error', err));
redisClient.connect().then(() => console.log('🟢 Redis Connected for Live Tracking'));

/**
 * Update a donor's live location in Redis.
 * Called continuously by the Donor's mobile/web app when they are "Online".
 */
const updateDonorLiveLocation = async (donorId, longitude, latitude) => {
    try {
        // GEOADD key longitude latitude member
        await redisClient.geoAdd('live_donors', {
            longitude: parseFloat(longitude),
            latitude: parseFloat(latitude),
            member: donorId.toString()
        });
        
        // Set an expiry for the user's online status (e.g., 15 mins).
        // If they stop pinging their location, they are removed from 'live' status.
        await redisClient.set(`donor_online:${donorId}`, 'true', { EX: 900 }); 
    } catch (error) {
        console.error('Redis GeoAdd Error:', error);
    }
};

/**
 * Find donors within a specific radius for an emergency.
 * This is blazing fast compared to MongoDB.
 */
const findNearbyLiveDonors = async (hospitalLong, hospitalLat, radiusKm) => {
    try {
        // GEORADIUS key longitude latitude radius m|km|ft|mi WITHDIST
        const nearbyDonors = await redisClient.geoRadius(
            'live_donors', 
            {
                longitude: parseFloat(hospitalLong),
                latitude: parseFloat(hospitalLat)
            },
            radiusKm, 
            'km', 
            {
                WITHDIST: true,
                SORT: 'ASC' // Pre-sort by raw distance
            }
        );
        
        return nearbyDonors;
    } catch (error) {
        console.error('Redis GeoRadius Error:', error);
        return [];
    }
};

/**
 * Remove donor from live map (e.g., they went offline or accepted a request)
 */
const removeDonorFromLiveMap = async (donorId) => {
    await redisClient.zRem('live_donors', donorId.toString());
};

module.exports = {
    updateDonorLiveLocation,
    findNearbyLiveDonors,
    removeDonorFromLiveMap
};