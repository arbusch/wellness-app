// api/src/routes/healthCalculators.js
const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const { 
  HealthProfile, 
  WeightHistory, 
  ActivityLog, 
  WellnessScoreHistory 
} = require('../../models');
const { 
  calculateBMI, 
  classifyBMI, 
  calculateWellnessScore: calculateWellnessScoreService 
} = require('../../services/healthCalculators');
const { calculateWellnessScore } = require('../../services/progressCalculators');

// GET /health-calculators/current
// Returns current BMI and wellness calculations
router.get('/current', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get profile for height
    const profile = await HealthProfile.findOne({ where: { user_id: userId } });
    if (!profile) {
      return res.status(404).json({ error: 'Health profile not found' });
    }

    // Get most recent weight (from WeightHistory or profile)
    const latestWeight = await WeightHistory.findOne({
      where: { user_id: userId },
      order: [['date', 'DESC']]
    });

    const currentWeight = latestWeight ? 
      parseFloat(latestWeight.weight_kg) : 
      parseFloat(profile.weight_kg);

    const height = parseFloat(profile.height_cm);

    if (!currentWeight || !height) {
      return res.json({ 
        bmi: null, 
        bmiClass: 'Unknown',
        message: 'Missing height or weight data' 
      });
    }

    // Calculate BMI with current weight
    const bmi = calculateBMI(currentWeight, height);
    const bmiClass = classifyBMI(bmi);

    // Also update the profile with current weight if it's different
    if (profile.weight_kg !== currentWeight) {
      await profile.update({ weight_kg: currentWeight });
    }

    // Calculate wellness score
    const wellnessData = await calculateWellnessScore(userId);

    res.json({
      bmi,
      bmiClass,
      currentWeight,
      height,
      ...wellnessData
    });
  } catch (err) {
    console.error('Error calculating health metrics:', err);
    res.status(500).json({ error: 'Failed to calculate health metrics' });
  }
});

// POST /health-calculators/recalculate
// Force recalculation of all metrics
router.post('/recalculate', authMiddleware, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Get latest data
    const profile = await HealthProfile.findOne({ where: { user_id: userId } });
    const latestWeight = await WeightHistory.findOne({
      where: { user_id: userId },
      order: [['date', 'DESC']]
    });

    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    const currentWeight = latestWeight ? 
      parseFloat(latestWeight.weight_kg) : 
      parseFloat(profile.weight_kg);

    // Update profile with latest weight
    if (currentWeight && profile.weight_kg !== currentWeight) {
      await profile.update({ weight_kg: currentWeight });
    }

    // Recalculate wellness score and save to history
    const wellnessData = await calculateWellnessScore(userId);
    
    if (wellnessData.wellnessScore !== null) {
      await WellnessScoreHistory.create({
        user_id: userId,
        score: wellnessData.wellnessScore,
        date: new Date(),
        component_breakdown: wellnessData.components
      });
    }

    res.json({ 
      success: true, 
      message: 'Metrics recalculated',
      wellnessScore: wellnessData.wellnessScore,
      bmi: currentWeight && profile.height_cm ? 
        calculateBMI(currentWeight, profile.height_cm) : null
    });
  } catch (err) {
    console.error('Recalculation error:', err);
    res.status(500).json({ error: 'Failed to recalculate metrics' });
  }
});

module.exports = router;