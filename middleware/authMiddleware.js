const jwt = require('jsonwebtoken');
const { getRedisClient } = require('../config/redis');

const authMiddleware = async (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({
                success: false,
                message: 'No token provided. Authorization denied.'
            });
        }

        // Extract token (Bearer TOKEN)
        const token = authHeader.split(' ')[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No token provided. Authorization denied.'
            });
        }

        // Verify token signature and expiry
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // ── Redis blacklist check ──────────────────────────────────────────────
        // If the user already logged out, this token is blacklisted in Redis.
        // We MUST check this AFTER jwt.verify() so we don't hit Redis for
        // tokens that are already expired/invalid.
        try {
            const redis = getRedisClient();
            const isBlacklisted = await redis.get(`blacklist:${token}`);

            if (isBlacklisted) {
                return res.status(401).json({
                    success: false,
                    message: 'Token has been invalidated. Please login again.'
                });
            }
        } catch (redisErr) {
            // If Redis is down, degrade gracefully — allow the request through.
            // This is a deliberate trade-off: availability > strict blacklisting
            // during Redis outages.
            console.error('[Redis] Blacklist check failed (degrading gracefully):', redisErr.message);
        }
        // ─────────────────────────────────────────────────────────────────────

        // Add user info to request object
        req.user = decoded;

        next();
    } catch (error) {
        console.error('Auth middleware error:', error.message);

        if (error.name === 'JsonWebTokenError') {
            return res.status(403).json({
                success: false,
                message: 'Invalid token. Authorization denied.'
            });
        }

        if (error.name === 'TokenExpiredError') {
            return res.status(403).json({
                success: false,
                message: 'Token expired. Please login again.'
            });
        }

        res.status(500).json({
            success: false,
            message: 'Server error during authentication.'
        });
    }
};

module.exports = authMiddleware;
