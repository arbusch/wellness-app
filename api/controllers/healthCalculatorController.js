const {
  calculateBMI,
  classifyBMI,
  calculateWellnessScore,
} = require('../services/healthCalculators');

const {
  calculateWeightProgress,
  calculateHabitConsistency,
} = require('../services/progressCalculators');

const { HealthProfile } = require('../models');

exports.getHealthCalculations = async (req, res) => {
  try {
    const userId = req.user.id;
    const profile = await HealthProfile.findOne({ where: { user_id: userId } });
    if (!profile) return res.status(404).json({ error: 'Health profile not found' });

    const bmi = calculateBMI(profile.weight_kg, profile.height_cm);
    const bmiClass = classifyBMI(bmi);

    // Calculate real progress & habits
    const weightProgressPercent = calculateWeightProgress(
      parseFloat(profile.weight_kg),
      parseFloat(profile.target_value),
      parseFloat(profile.starting_weight_kg) || parseFloat(profile.weight_kg) // fallback if no starting weight saved
    );

    const habitConsistencyPercent = await calculateHabitConsistency(
      userId,
      parseInt(profile.activity_level) || 3 // Assuming activity_level stores weekly target days; else adapt
    );

    const wellnessScore = calculateWellnessScore({
      bmi,
      activityLevel: profile.activity_level, // you may adjust this param if needed
      progressPercent: weightProgressPercent,
      habitConsistency: habitConsistencyPercent,
    });

    res.json({
      bmi,
      bmiClass,
      wellnessScore,
      details: {
        weightProgressPercent,
        habitConsistencyPercent,
      },
    });
  } catch (err) {
    console.error('Error calculating health metrics:', err);
    res.status(500).json({ error: 'Failed to calculate health metrics' });
  }
};
