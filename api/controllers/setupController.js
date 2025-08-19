// api/controllers/setupController.js
const { HealthProfile, User } = require('../models');

function parseNumber(value) {
  if (value === '' || value === undefined || value === null) return null;
  const parsed = parseFloat(value);
  return isNaN(parsed) ? null : parsed;
}

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    const profile = await HealthProfile.findOne({ where: { user_id: req.user.id } });

    res.json({
      profile,
      setupComplete: user?.setup_complete || false,
    });
  } catch (err) {
    console.error('getProfile error:', err);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const {
      height_cm,
      weight_kg,
      starting_weight_kg,
      target_value,
      activity_target_days,
      goal_type,
      last_step
    } = req.body;

    const userId = req.user.id;

    const normalizedData = {
      height_cm: parseNumber(height_cm),
      weight_kg: parseNumber(weight_kg),
      starting_weight_kg: parseNumber(starting_weight_kg) || parseNumber(weight_kg),
      target_value: parseNumber(target_value) || parseNumber(weight_kg),
      activity_target_days: parseNumber(activity_target_days) || 3,
      goal_type: goal_type || "weight_loss",
    };

    if (normalizedData.height_cm == null || normalizedData.weight_kg == null) {
      console.warn(`User ${userId} missing required fields:`, normalizedData);
      return res.status(400).json({ error: 'Height and weight are required' });
    }

    let profile = await HealthProfile.findOne({ where: { user_id: userId } });
    if (profile) {
      await profile.update(normalizedData);
    } else {
      profile = await HealthProfile.create({
        user_id: userId,
        ...normalizedData
      });
    }

    let setupComplete = false;
    if (last_step) {
      await User.update({ setup_complete: true }, { where: { id: userId } });
      setupComplete = true;
    }

    res.json({
      profile,
      setupComplete
    });
  } catch (err) {
    console.error('updateProfile error:', err);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};
