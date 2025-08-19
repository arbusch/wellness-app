require('dotenv').config();
const cors = require('cors');
const express = require('express');
const { Pool } = require('pg');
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


const app = express();
app.use(express.json());
app.use(cors());

// ─── Database Health Check ──────────────────────────────────────────────────────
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

// ─── Authentication Routes ──────────────────────────────────────────────────────
app.use('/auth', authRouter);

// ─── Health Profile CRUD ───────────────────────────────────────────────────────
app.use('/health-profile', healthProfileRouter);


// ─── Weight History Routes ──────────────────────────────────────────────────────
app.use('/weights', weightHistoryRouter);

// ─── Activity Log Routes ───────────────────────────────────────────────────────

app.use('/activities', activityLogRouter);

// ─── Wellness Score History Routes ──────────────────────────────────────────────

app.use('/wellness-scores', wellnessScoreRouter);

// ─── Health Calculators Routes ─────────────────────────────────────────────────
app.use('/health-calculators', healthCalculatorsRouter);

// ─── AI Insight Generation ─────────────────────────────────────────────────────
app.use('/ai', aiRoutes);

// ─── Health Summary ──────────────────────────────────────────────────────
app.use('/summary', summaryRouter);

// ─── Setup Routes ──────────────────────────────────────────────────────────────
app.use('/setup', setupRouter);


// ─── Protected Example Route ───────────────────────────────────────────────────
app.get('/profile', authMiddleware, async (req, res) => {
  // Example: fetch full HealthProfile for the logged-in user
  // const profile = await HealthProfile.findOne({ where: { user_id: req.user.id } });
  res.json({
    message: `Welcome, ${req.user.email}!`,
    userId: req.user.id
    // profile
  });
});

// ─── Start Server ───────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});