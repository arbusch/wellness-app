const { WeightHistory } = require('../models');

exports.addWeight = async (req, res) => {
  try {
    const { weight_kg, date } = req.body;
    const user_id = req.user.id;

    const record = await WeightHistory.create({
      user_id,
      weight_kg,
      date: date || new Date()
    });

    res.status(201).json(record);
  } catch (err) {
    console.error('Error adding weight:', err);
    res.status(500).json({ error: 'Failed to add weight record' });
  }
};

exports.getWeightHistory = async (req, res) => {
  try {
    const user_id = req.user.id;

    const records = await WeightHistory.findAll({
      where: { user_id },
      order: [['date', 'DESC']]
    });

    res.json(records);
  } catch (err) {
    console.error('Error fetching weight history:', err);
    res.status(500).json({ error: 'Failed to fetch weight history' });
  }
};
