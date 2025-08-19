// api/src/routes/wellnessScoreHistory.js
const express = require('express');
const auth = require('../middleware/auth');
const { calculateWellnessScore } = require('../../services/progressCalculators');

const router = express.Router();

/**
 * GET /wellness-scores/calc
 * Returns computed wellness score and components for the authenticated user.
 */
router.get('/calc', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await calculateWellnessScore(userId);
    return res.json(result);
  } catch (err) {
    console.error('Error calculating wellness score:', err);
    return res.status(500).json({ error: 'Failed to calculate wellness score' });
  }
});

module.exports = router;
