const { getRedisClient } = require('../config/redis');

/**
 * Cache middleware factory.
 * Caches the response of a route handler in Redis.
 *
 * Key format: todos:<userId>
 * @param {number} ttlSeconds  How long to cache (seconds). Default: 300 (5 min)
 */
const cacheMiddleware = (ttlSeconds = 300) => {
    return async (req, res, next) => {
        // We only cache for authenticated users (userId comes from authMiddleware)
        const userId = req.user?.userId;

        if (!userId) {
            return next(); // No user, skip caching
        }

        const cacheKey = `todos:${userId}`;

        try {
            const redis = getRedisClient();
            const cachedData = await redis.get(cacheKey);

            if (cachedData) {
                console.log(`🎯 [Redis] CACHE HIT  → key: ${cacheKey}`);
                return res.status(200).json(JSON.parse(cachedData));
            }

            console.log(` [Redis] CACHE MISS → key: ${cacheKey} — fetching from DB`);

            // Intercept res.json to store the response in Redis
            const originalJson = res.json.bind(res);
            res.json = async (data) => {
                // Only cache successful responses
                if (res.statusCode === 200 && data?.success) {
                    try {
                        await redis.setex(cacheKey, ttlSeconds, JSON.stringify(data));
                        console.log(` [Redis] Cached   → key: ${cacheKey} (TTL: ${ttlSeconds}s)`);
                    } catch (err) {
                        console.error('[Redis] Failed to cache response:', err.message);
                    }
                }
                return originalJson(data);
            };

            next();
        } catch (err) {
            // If Redis is down, degrade gracefully — just hit the DB
            console.error('[Redis] Cache middleware error (falling through to DB):', err.message);
            next();
        }
    };
};

module.exports = cacheMiddleware;
