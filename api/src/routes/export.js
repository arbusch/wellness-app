// api/src/routes/export.js
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const db = require('../../models');

router.get('/', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    
    // Fetch all user data
    const [
      user,
      healthProfile,
      fitnessAssessments,
      activityLogs,
      weightHistory,
      wellnessScores,
      aiInsights
    ] = await Promise.all([
      db.User.findByPk(userId, {
        attributes: { exclude: ['password_hash', 'two_factor_secret'] }
      }),
      db.HealthProfile.findOne({ where: { user_id: userId } }),
      db.FitnessAssessment.findAll({ where: { user_id: userId } }),
      db.ActivityLog.findAll({ where: { user_id: userId }, order: [['date', 'DESC']] }),
      db.WeightHistory.findAll({ where: { user_id: userId }, order: [['date', 'DESC']] }),
      db.WellnessScoreHistory.findAll({ where: { user_id: userId }, order: [['date', 'DESC']] }),
      db.AIInsight ? db.AIInsight.findAll({ where: { user_id: userId }, order: [['generated_at', 'DESC']] }) : []
    ]);
    
    const exportData = {
      export_date: new Date().toISOString(),
      user_account: {
        email: user.email,
        email_verified: user.email_verified,
        setup_complete: user.setup_complete,
        privacy_consent_given: user.privacy_consent_given,
        privacy_consent_date: user.privacy_consent_date,
        data_sharing_preferences: user.data_sharing_preferences,
        account_created: user.createdAt
      },
      health_profile: healthProfile,
      fitness_assessments: fitnessAssessments,
      activity_logs: activityLogs,
      weight_history: weightHistory,
      wellness_scores: wellnessScores,
      ai_insights: aiInsights
    };
    
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="wellness-data-${Date.now()}.json"`);
    res.json(exportData);
  } catch (err) {
    console.error('Export error:', err);
    res.status(500).json({ error: 'Failed to export data' });
  }
});

module.exports = router;