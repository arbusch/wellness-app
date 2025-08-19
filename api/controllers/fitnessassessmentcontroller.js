const { FitnessAssessment } = require('../models');

exports.createAssessment = async (req, res) => {
  try {
    const user_id = req.user.id;
    const assessment = await FitnessAssessment.create({ ...req.body, user_id });
    res.status(201).json(assessment);
  } catch (err) {
    console.error('Error creating assessment:', err);
    res.status(500).json({ error: 'Failed to create fitness assessment' });
  }
};

exports.getAssessments = async (req, res) => {
  try {
    const assessments = await FitnessAssessment.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']],
    });
    res.json(assessments);
  } catch (err) {
    console.error('Error fetching assessments:', err);
    res.status(500).json({ error: 'Failed to fetch fitness assessments' });
  }
};

exports.updateAssessment = async (req, res) => {
  try {
    const assessment = await FitnessAssessment.findOne({
      where: { id: req.params.id, user_id: req.user.id },
    });

    if (!assessment) return res.status(404).json({ error: 'Not found' });

    await assessment.update(req.body);
    res.json(assessment);
  } catch (err) {
    console.error('Error updating assessment:', err);
    res.status(500).json({ error: 'Failed to update fitness assessment' });
  }
};

exports.deleteAssessment = async (req, res) => {
  try {
    const rowsDeleted = await FitnessAssessment.destroy({
      where: { id: req.params.id, user_id: req.user.id },
    });

    if (!rowsDeleted) return res.status(404).json({ error: 'Not found' });

    res.json({ message: 'Assessment deleted' });
  } catch (err) {
    console.error('Error deleting assessment:', err);
    res.status(500).json({ error: 'Failed to delete fitness assessment' });
  }
};
