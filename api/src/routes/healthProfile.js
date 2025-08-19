// api/src/routes/healthProfile.js
const express = require('express');
const { HealthProfile, User } = require('../../models');
const auth = require('../middleware/auth');

const router = express.Router();

/**
 * Helpers
 */
function parseDecimal(value) {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  if (Number.isFinite(num)) return num;
  return null;
}

function validateProfileFields(fields) {
  const errors = [];

  const height = fields.height_cm;
  const weight = fields.weight_kg;
  const activity_target_days = fields.activity_target_days;

  if (height !== undefined && height !== null) {
    if (typeof height !== 'number' || Number.isNaN(height) || height <= 0 || height > 300) {
      errors.push('height_cm must be a positive number (cm) and reasonable (<=300).');
    }
  }

  if (weight !== undefined && weight !== null) {
    if (typeof weight !== 'number' || Number.isNaN(weight) || weight <= 0 || weight > 635) {
      // 635kg ~ 1400lb very large upper bound
      errors.push('weight_kg must be a positive number (kg) and reasonable (<=635).');
    }
  }

  if (activity_target_days !== undefined && activity_target_days !== null) {
    if (!Number.isInteger(activity_target_days) || activity_target_days < 0 || activity_target_days > 7) {
      errors.push('activity_target_days must be an integer between 0 and 7.');
    }
  }

  return errors;
}

/**
 * POST /health-profile
 * Create a new profile for the authenticated user.
 */
router.post('/', auth, async (req, res) => {
  try {
    // Normalize: allow strings from frontend; parse to numbers
    const payload = {
      user_id: req.user.id,
      birthdate: req.body.birthdate || null,
      gender: req.body.gender || null,
      height_cm: req.body.height_cm ? parseDecimal(req.body.height_cm) : null,
      weight_kg: req.body.weight_kg ? parseDecimal(req.body.weight_kg) : null,
      occupation: req.body.occupation || null,
      activity_level: req.body.activity_level || null,
      dietary_preferences: Array.isArray(req.body.dietary_preferences) ? req.body.dietary_preferences : (req.body.dietary_preferences ? [req.body.dietary_preferences] : null),
      dietary_restrictions: Array.isArray(req.body.dietary_restrictions) ? req.body.dietary_restrictions : (req.body.dietary_restrictions ? [req.body.dietary_restrictions] : null),
      goal_type: req.body.goal_type || null,
      target_value: req.body.target_value ? parseDecimal(req.body.target_value) : null,
      starting_weight_kg: req.body.starting_weight_kg ? parseDecimal(req.body.starting_weight_kg) : null,
      activity_target_days: req.body.activity_target_days !== undefined ? parseInt(req.body.activity_target_days, 10) : undefined,
    };

    if (payload.weight_kg === null) {
  return res.status(400).json({ error: 'weight_kg is required.' });
}

if (payload.starting_weight_kg === null) {
  payload.starting_weight_kg = payload.weight_kg;
}

if (payload.target_value === null) {
  return res.status(400).json({ error: 'target_value (goal target) is required.' });
}

if (!payload.goal_type) {
  return res.status(400).json({ error: 'goal_type is required.' });
}

    // Validate ranges & types
    const errors = validateProfileFields(payload);
    if (errors.length) {
      return res.status(400).json({ error: 'Invalid input', details: errors });
    }

    // If profile exists, prevent duplicate creation
    const existing = await HealthProfile.findOne({ where: { user_id: req.user.id } });
    if (existing) {
      return res.status(409).json({ error: 'Health profile already exists. Use PUT to update.' });
    }

    const created = await HealthProfile.create(payload);
    return res.status(201).json(created);
  } catch (err) {
    console.error('Create profile error:', err);
    return res.status(500).json({ error: 'Could not create profile' });
  }
});

/**
 * GET /health-profile
 */
router.get('/', auth, async (req, res) => {
  try {
    const profile = await HealthProfile.findOne({
      where: { user_id: req.user.id }
    });
    if (!profile) return res.status(404).json({ error: 'Not found' });
    return res.json(profile);
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Could not fetch profile' });
  }
});

/**
 * PUT /health-profile
 * Update an existing profile for the authenticated user.
 * Only provided fields are updated.
 */
router.put('/', auth, async (req, res) => {
  try {
    const updates = {};
    if (req.body.birthdate !== undefined) updates.birthdate = req.body.birthdate || null;
    if (req.body.gender !== undefined) updates.gender = req.body.gender || null;
    if (req.body.height_cm !== undefined) updates.height_cm = req.body.height_cm ? parseDecimal(req.body.height_cm) : null;
    if (req.body.weight_kg !== undefined) updates.weight_kg = req.body.weight_kg ? parseDecimal(req.body.weight_kg) : null;
    if (req.body.occupation !== undefined) updates.occupation = req.body.occupation || null;
    if (req.body.activity_level !== undefined) updates.activity_level = req.body.activity_level || null;
    if (req.body.dietary_preferences !== undefined) updates.dietary_preferences = Array.isArray(req.body.dietary_preferences) ? req.body.dietary_preferences : (req.body.dietary_preferences ? [req.body.dietary_preferences] : null);
    if (req.body.dietary_restrictions !== undefined) updates.dietary_restrictions = Array.isArray(req.body.dietary_restrictions) ? req.body.dietary_restrictions : (req.body.dietary_restrictions ? [req.body.dietary_restrictions] : null);
    if (req.body.goal_type !== undefined) updates.goal_type = req.body.goal_type || null;
    if (req.body.target_value !== undefined) updates.target_value = req.body.target_value ? parseDecimal(req.body.target_value) : null;
    if (req.body.starting_weight_kg !== undefined) updates.starting_weight_kg = req.body.starting_weight_kg ? parseDecimal(req.body.starting_weight_kg) : null;
    if (req.body.activity_target_days !== undefined) updates.activity_target_days = req.body.activity_target_days !== null ? parseInt(req.body.activity_target_days, 10) : null;

    // Validate
    const errors = validateProfileFields(updates);
    if (errors.length) {
      return res.status(400).json({ error: 'Invalid input', details: errors });
    }

    const [count] = await HealthProfile.update(updates, {
      where: { user_id: req.user.id }
    });

    if (!count) return res.status(404).json({ error: 'Not found' });

    const updated = await HealthProfile.findOne({ where: { user_id: req.user.id } });
    return res.json(updated);
  } catch (err) {
    console.error('Update profile error:', err);
    return res.status(500).json({ error: 'Could not update profile' });
  }
});

/**
 * DELETE /health-profile
 */
router.delete('/', auth, async (req, res) => {
  try {
    const deleted = await HealthProfile.destroy({
      where: { user_id: req.user.id }
    });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    return res.status(204).send();
  } catch (err) {
    console.error('Delete profile error:', err);
    return res.status(500).json({ error: 'Could not delete profile' });
  }
});

module.exports = router;
