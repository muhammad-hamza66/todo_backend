const { getRedisClient } = require('../config/redis');

/**
 * Deletes the Redis cache for a specific user's todos.
 * Call this after any create, update, or delete operation.
 *
 * @param {string} userId  The user's MongoDB ObjectId as string
 */
const invalidateUserTodosCache = async (userId) => {
    if (!userId) return;

    const cacheKey = `todos:${userId}`;

    try {
        const redis = getRedisClient();
        const deleted = await redis.del(cacheKey);

        if (deleted) {
            console.log(`  [Redis] Cache invalidated → key: ${cacheKey}`);
        } else {
            console.log(`ℹ  [Redis] Cache key not found (nothing to invalidate) → key: ${cacheKey}`);
        }
    } catch (err) {
        // Non-critical — log but do NOT throw (don't break the API response)
        console.error('[Redis] Failed to invalidate cache:', err.message);
    }
};

module.exports = { invalidateUserTodosCache };
