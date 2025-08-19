const { WellnessScoreHistory } = require('../models');

exports.addScore = async (req, res) => {
  try {
    const { score, date, component_breakdown } = req.body;
    const user_id = req.user.id;

    const entry = await WellnessScoreHistory.create({
      user_id,
      score,
      date: date || new Date(),
      component_breakdown
    });

    res.status(201).json(entry);
  } catch (err) {
    console.error('Error adding score:', err);
    res.status(500).json({ error: 'Failed to add score' });
  }
};

exports.getScoreHistory = async (req, res) => {
  try {
    const user_id = req.user.id;

    const records = await WellnessScoreHistory.findAll({
      where: { user_id },
      order: [['date', 'DESC']]
    });

    res.json(records);
  } catch (err) {
    console.error('Error fetching score history:', err);
    res.status(500).json({ error: 'Failed to fetch score history' });
  }
};
