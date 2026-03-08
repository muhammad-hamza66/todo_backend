const Redis = require('ioredis');

let client;

const connectRedis = () => {
    const redisUrl = process.env.REDIS_URL || 'redis://127.0.0.1:6379';

    client = new Redis(redisUrl, {
        // Auto-reconnect with exponential backoff
        retryStrategy(times) {
            const delay = Math.min(times * 100, 3000); // max 3 seconds
            console.log(`⏳ Redis reconnecting... attempt #${times} (delay: ${delay}ms)`);
            return delay;
        },
        maxRetriesPerRequest: 3,
        lazyConnect: false,
    });

    client.on('connect', () => {
        console.log('✅ Redis connected successfully');
    });

    client.on('ready', () => {
        console.log('🚀 Redis client is ready to accept commands');
    });

    client.on('error', (err) => {
        console.error('❌ Redis connection error:', err.message);
    });

    client.on('close', () => {
        console.warn('⚠️  Redis connection closed');
    });

    client.on('reconnecting', () => {
        console.log('🔄 Redis reconnecting...');
    });

    return client;
};

const getRedisClient = () => {
    if (!client) {
        throw new Error('Redis client not initialized. Call connectRedis() first.');
    }
    return client;
};

module.exports = { connectRedis, getRedisClient };
