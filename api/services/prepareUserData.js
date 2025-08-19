const { User, HealthProfile, WeightHistory, ActivityLog, WellnessScoreHistory } = require('../models');

/**
 * Formats user data into anonymized structure for AI input
 * @param {string} userId
 * @returns {Promise<object>} AI-ready user data
 */
async function formatForAI(userId) {
  const user = await User.findByPk(userId, {
    include: [
      { model: HealthProfile },
      { model: WeightHistory, limit: 10, order: [['timestamp', 'DESC']] },
      { model: ActivityLog, limit: 10, order: [['timestamp', 'DESC']] },
      { model: WellnessScoreHistory, limit: 10, order: [['timestamp', 'DESC']] }
    ]
  });

  if (!user) return null;

  const profile = user.HealthProfile;
  const weightHistory = user.WeightHistories || [];
  const activityLogs = user.ActivityLogs || [];
  const wellnessScores = user.WellnessScoreHistories || [];

  return {
    user_metrics: {
      current_state: {
        weight: weightHistory[0]?.weight || null,
        activity_level: profile?.activity_level || null,
        wellness_score: wellnessScores[0]?.score || null
      },
      target_state: {
        weight: profile?.target_value || null
      },
      preferences: [
        ...(profile?.dietary_preferences ? [profile.dietary_preferences] : []),
        ...(profile?.activity_target_days ? [`activity_days:${profile.activity_target_days}`] : [])
      ],
      trends: {
        recent_weights: weightHistory.map(w => w.weight),
        recent_activities: activityLogs.map(a => a.type),
        recent_scores: wellnessScores.map(s => s.score)
      }
    }
  };
}

module.exports = { formatForAI };
