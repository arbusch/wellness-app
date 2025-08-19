const express = require('express');
const router = express.Router();
const controller = require('../../controllers/weighthistorycontroller');
const auth = require('../middleware/auth');

router.post('/', auth, controller.addWeight);
router.get('/', auth, controller.getWeightHistory);

module.exports = router;
