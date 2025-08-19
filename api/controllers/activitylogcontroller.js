// api/controllers/activitylogcontroller.js
const { ActivityLog } = require('../models');
const { Op } = require('sequelize');

/**
 * Normalize a date to YYYY-MM-DD string (server timezone / UTC).
 * We store full Date in DB, but dedupe by date-only.
 */
function normalizeDateToISODate(input) {
  if (!input) return new Date().toISOString().split('T')[0];
  const d = new Date(input);
  // convert to ISO date string (YYYY-MM-DD)
  return d.toISOString().split('T')[0];
}

exports.logActivity = async (req, res) => {
  try {
    const { activity_type, duration_min } = req.body;
    const rawDate = req.body.date;
    const user_id = req.user.id;

    if (!activity_type) {
      return res.status(400).json({ error: 'activity_type is required' });
    }

    // Validate duration
    const duration = duration_min !== undefined ? Number(duration_min) : null;
    if (duration !== null && (!Number.isFinite(duration) || duration < 0 || duration > 24 * 60)) {
      return res.status(400).json({ error: 'duration_min must be a non-negative number (minutes)' });
    }

    const dateISO = normalizeDateToISODate(rawDate);

    // Duplicate check: same user, activity_type, and date (date-only)
    const existing = await ActivityLog.findOne({
      where: {
        user_id,
        activity_type,
        // ensure date lies between start and end of dateISO day (to cover time zone).
        date: {
          [Op.gte]: new Date(`${dateISO}T00:00:00.000Z`),
          [Op.lt]: new Date(`${dateISO}T23:59:59.999Z`)
        }
      }
    });

    if (existing) {
      return res.status(409).json({ error: 'Duplicate activity entry for this date and activity type' });
    }

    const entryDate = rawDate ? new Date(rawDate) : new Date();

    const entry = await ActivityLog.create({
      user_id,
      activity_type,
      duration_min: duration,
      date: entryDate
    });

    return res.status(201).json(entry);
  } catch (err) {
    console.error('Error logging activity:', err);
    return res.status(500).json({ error: 'Failed to log activity' });
  }
};

exports.getActivityHistory = async (req, res) => {
  try {
    const user_id = req.user.id;

    const records = await ActivityLog.findAll({
      where: { user_id },
      order: [['date', 'DESC']]
    });

    return res.json(records);
  } catch (err) {
    console.error('Error fetching activity history:', err);
    return res.status(500).json({ error: 'Failed to fetch activity history' });
  }
};
