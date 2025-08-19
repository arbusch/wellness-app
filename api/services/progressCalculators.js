// api/services/progressCalculators.js
const { ActivityLog, HealthProfile, WeightHistory } = require('../models');
const { Op } = require('sequelize');

/**
 * Calculate weight goal progress as a percentage (0-100)
 * @param {number} currentWeight
 * @param {number} targetWeight
 * @param {number} startingWeight
 * @returns {number} progressPercent
 */

function calculateWeightProgress(currentWeight, targetWeight, startingWeight) {
  console.log('calculateWeightProgress:', { currentWeight, targetWeight, startingWeight });
  if (!currentWeight || !targetWeight || !startingWeight) return 0;

  const totalChangeNeeded = Math.abs(startingWeight - targetWeight);
  const actualChange = Math.abs(startingWeight - currentWeight);

  if (totalChangeNeeded === 0) return 100;

  let progress = (actualChange / totalChangeNeeded) * 100;
  progress = Math.min(Math.max(progress, 0), 100);
  console.log('Progress calculated:', progress);
  return progress;
}



/**
 * Calculate habit consistency as % of target days met last week
 * @param {number} userId
 * @param {number} targetActivityDays (e.g., 5 days/week)
 * @returns {Promise<number>} consistencyPercent (0-100)
 */
async function calculateHabitConsistency(userId, targetActivityDays) {
  if (!userId || !targetActivityDays) return 0;

  const today = new Date();
  const lastWeekStart = new Date(today);
  lastWeekStart.setDate(today.getDate() - 7);

  const activities = await ActivityLog.findAll({
    where: {
      user_id: userId,
      date: {
        [Op.gte]: lastWeekStart,
      }
    }
  });

  const activeDays = new Set(activities.map(a => a.date.toISOString().split('T')[0])).size;

  const consistency = Math.min((activeDays / targetActivityDays) * 100, 100);

  return consistency;
}

/**
 * Helper to find the most recent weight for a user (falls back to health profile weight_kg)
 */
async function getCurrentWeightKg(userId) {
  // try WeightHistory
  const weights = await WeightHistory.findAll({
    where: { user_id: userId },
    order: [['date', 'DESC']],
    limit: 1
  });

  if (weights && weights.length) {
    return Number(weights[0].weight_kg);
  }

  // fallback to HealthProfile
  const profile = await HealthProfile.findOne({ where: { user_id: userId } });
  if (profile && profile.weight_kg) return Number(profile.weight_kg);

  return null;
}

/**
 * Calculate a combined wellness score and return components.
 * weights: you can adjust how much each component contributes.
 *
 * Returns { wellnessScore: number (0-100), components: { weightProgress, habitConsistency } }
 */
async function calculateWellnessScore(userId) {
  if (!userId) return { wellnessScore: 0, components: {} };

  const profile = await HealthProfile.findOne({ where: { user_id: userId } });
  if (!profile) {
    // no profile, cannot compute weight progress, but can still return habit consistency if activityTargetDays exists
    const habitConsistency = await calculateHabitConsistency(userId, 3); // default target 3
    const wellnessScore = Math.round(habitConsistency * 0.6);
    return {
      wellnessScore,
      components: {
        weightProgress: null,
        habitConsistency
      }
    };
  }

  // Weight progress
  const targetWeight = profile.target_value ? Number(profile.target_value) : null;
  const startingWeight = profile.starting_weight_kg ? Number(profile.starting_weight_kg) : null;
  const currentWeight = await getCurrentWeightKg(userId);

  let weightProgress = 0;
  if (currentWeight && targetWeight && startingWeight) {
    weightProgress = calculateWeightProgress(currentWeight, targetWeight, startingWeight);
  }

  const targetActivityDays = profile.activity_target_days !== null && profile.activity_target_days !== undefined ? profile.activity_target_days : 3;
  const habitConsistency = await calculateHabitConsistency(userId, targetActivityDays);

  // Combine components with simple weights (example: 60% weightProgress, 40% habitConsistency)
  // If weightProgress is null, shift weights
  let wellnessScore = 0;
  if (weightProgress === 0) {
    // no weight data — base on habit only
    wellnessScore = Math.round(habitConsistency);
  } else {
    wellnessScore = Math.round((weightProgress * 0.6) + (habitConsistency * 0.4));
  }

  // clamp 0-100
  wellnessScore = Math.min(Math.max(wellnessScore, 0), 100);

  return {
    wellnessScore,
    components: {
      weightProgress,
      habitConsistency
    }
  };
}

module.exports = {
  calculateWeightProgress,
  calculateHabitConsistency,
  calculateWellnessScore
};
