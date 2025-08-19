const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const controller = require('../../controllers/fitnessAssessment');

router.use(auth);

router.post('/', controller.createAssessment);
router.get('/', controller.getAssessments);
router.put('/:id', controller.updateAssessment);
router.delete('/:id', controller.deleteAssessment);

module.exports = router;
