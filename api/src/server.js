// api/src/server.js
require('dotenv').config();
const cors = require('cors');
const express = require('express');
const { Pool } = require('pg');
const rateLimit = require('express-rate-limit');
const passport = require('../config/passport');
const authRouter = require('./routes/auth');
const healthProfileRouter = require('./routes/healthProfile');
const authMiddleware = require('./middleware/auth');
const weightHistoryRouter = require('./routes/weightHistory');
const activityLogRouter = require('./routes/activityLog');
const wellnessScoreRouter = require('./routes/wellnessScoreHistory');
const healthCalculatorsRouter = require('./routes/healthCalculators');
const aiRoutes = require('./routes/ai');
const summaryRouter = require('./routes/summary');
const setupRouter = require('./routes/setup');
const exportRouter = require('./routes/export');
const mealPlanningRoutes = require('./routes/mealPlanning');
const authOauthRouter = require('./routes/authOAuth');
const assistantRouter = require('./routes/assistant');


const app = express();
app.use(express.json());
app.use(cors({
  origin: process.env.FRONTEND_BASE_URL || 'http://localhost:3000',
  credentials: true
}));

// Initialize passport
app.use(passport.initialize());

// ─── Rate Limiting ─────────────────────────────────────────────────────────────────
// General rate limit: 200 requests per minute per IP
const generalLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 200,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  // Remove custom keyGenerator to use default (which handles IPv6 properly)
});

// Strict rate limit for AI endpoints: 10 requests per minute
const aiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 10,
  message: 'AI rate limit exceeded. Please wait before making more requests.',
  standardHeaders: true,
  legacyHeaders: false,
  // FIXED: Use default keyGenerator or properly handle IPv6
  // If you need user-based limiting, do it in the route handler instead
});

// Auth rate limit: 10 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: 'Too many authentication attempts. Please try again later.',
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  // Use default IP-based limiting
});

// Apply general rate limit to all routes
app.use(generalLimiter);

// ─── Database Health Check ─────────────────────────────────────────────────────────
const pool = new Pool({
  host:     process.env.DB_HOST,
  port:     +process.env.DB_PORT,
  user:     process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (err) {
    console.error('Health check failed:', err);
    res.status(500).json({ ok: false });
  }
});

// ─── Authentication Routes (with auth rate limit) ─────────────────────────────────
app.use('/auth/login', authLimiter);
app.use('/auth/register', authLimiter);
app.use('/auth', authRouter);
app.use('/auth', authOauthRouter);

// ─── Health Profile CRUD ──────────────────────────────────────────────────────────
app.use('/health-profile', healthProfileRouter);

// ─── Weight History Routes ────────────────────────────────────────────────────────
app.use('/weights', weightHistoryRouter);

// ─── Activity Log Routes ──────────────────────────────────────────────────────────
app.use('/activities', activityLogRouter);

// ─── Wellness Score History Routes ────────────────────────────────────────────────
app.use('/wellness-scores', wellnessScoreRouter);

// ─── Health Calculators Routes ────────────────────────────────────────────────────
app.use('/health-calculators', healthCalculatorsRouter);

// ─── AI Insight Generation (with AI rate limit) ──────────────────────────────────
app.use('/ai/insight', aiLimiter);
app.use('/ai', aiRoutes);

// ─── Health Summary ───────────────────────────────────────────────────────────────
app.use('/summary', summaryRouter);

// ─── Setup Routes ─────────────────────────────────────────────────────────────────
app.use('/setup', setupRouter);

// ─── Data Export ──────────────────────────────────────────────────────────────────
app.use('/export', exportRouter);

// ─── Meal Planning Routes - NOW WITH /api PREFIX ─────────────────────────────────
app.use('/api/meal-planning', mealPlanningRoutes);
app.use('/meal-planning', mealPlanningRoutes);

// AI Assistant routes
app.use('/api/assistant', assistantRouter);


// ─── Protected Example Route ──────────────────────────────────────────────────────
app.get('/profile', authMiddleware, async (req, res) => {
  res.json({
    message: `Welcome, ${req.user.email}!`,
    userId: req.user.id
  });
});

// ─── Error Handler ────────────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ─── Start Server ─────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;