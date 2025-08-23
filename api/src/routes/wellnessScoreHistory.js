// api/src/routes/wellnessScoreHistory.js
const express = require('express');
const auth = require('../middleware/auth');
const { calculateWellnessScore } = require('../../services/progressCalculators');
const { WellnessScoreHistory } = require('../../models');

const router = express.Router();

/**
 * GET /wellness-scores/calc
 * Returns computed wellness score and components for the authenticated user.
 */
router.get('/calc', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await calculateWellnessScore(userId);
    
    // Also save the calculated score to history
    if (result.wellnessScore !== null) {
      await WellnessScoreHistory.create({
        user_id: userId,
        score: result.wellnessScore,
        date: new Date(),
        component_breakdown: result.components
      });
    }
    
    return res.json(result);
  } catch (err) {
    console.error('Error calculating wellness score:', err);
    return res.status(500).json({ error: 'Failed to calculate wellness score' });
  }
});

/**
 * GET /wellness-scores/history
 * Returns wellness score history for the authenticated user
 */
router.get('/history', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 30, period } = req.query;
    
    const where = { user_id: userId };
    
    // Add date filtering if period specified
    if (period) {
      const now = new Date();
      let startDate = new Date();
      
      switch(period) {
        case 'week':
          startDate.setDate(now.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(now.getMonth() - 1);
          break;
        case 'year':
          startDate.setFullYear(now.getFullYear() - 1);
          break;
      }
      
      where.date = { 
        [require('sequelize').Op.gte]: startDate 
      };
    }
    
    const history = await WellnessScoreHistory.findAll({
      where,
      order: [['date', 'DESC']],
      limit: parseInt(limit)
    });
    
    return res.json(history);
  } catch (err) {
    console.error('Error fetching wellness history:', err);
    return res.status(500).json({ error: 'Failed to fetch wellness history' });
  }
});

module.exports = router;