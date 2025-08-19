const express = require('express');
const router = express.Router();
const controller = require('../../controllers/activitylogcontroller');
const auth = require('../middleware/auth');

router.post('/', auth, controller.logActivity);
router.get('/', auth, controller.getActivityHistory);

module.exports = router;
