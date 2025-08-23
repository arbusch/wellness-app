// api/src/middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');

// General API rate limiter - 200 requests per minute (was 60)
// This allows normal navigation without issues
const generalLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 200, // Increased from 60 to 200 for normal navigation
  message: 'Too many requests from this IP/user, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    // Use userId if authenticated, otherwise use IP
    return req.user?.id || req.ip;
  },
  skip: (req) => {
    // Skip rate limiting for static assets and health checks
    return req.path === '/health' || req.path.startsWith('/static');
  }
});

// Strict limiter for AI endpoints - 10 requests per minute (unchanged)
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: 'AI endpoint rate limit exceeded. Please wait before requesting more insights.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});

// Auth endpoints limiter - 10 attempts per 15 minutes (increased from 5)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10, // Increased from 5 to be less restrictive
  message: 'Too many authentication attempts. Please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = req.body?.email || '';
    return `${email}_${req.ip}`;
  }
});

// Password reset limiter - 3 attempts per hour (unchanged)
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  message: 'Too many password reset attempts.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    const email = req.body?.email || '';
    return `reset_${email}_${req.ip}`;
  }
});

// Data export limiter - 10 exports per hour (increased from 5)
const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: 'Export rate limit exceeded.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.user?.id || req.ip;
  }
});

// Aggressive limiter for abuse patterns only
const abuseLimiter = rateLimit({
  windowMs: 10 * 1000, // 10 seconds
  max: 50, // 50 requests per 10 seconds
  message: 'Abuse pattern detected. Please slow down.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip; // Always by IP for abuse
  }
});

module.exports = {
  generalLimiter,
  aiLimiter,
  authLimiter,
  passwordResetLimiter,
  exportLimiter,
  abuseLimiter
};