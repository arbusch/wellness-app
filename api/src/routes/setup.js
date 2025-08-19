// api/src/routes/setup.js
const express = require('express');
const auth = require('../middleware/auth');
const { getProfile, updateProfile } = require('../../controllers/setupController');
const router = express.Router();

router.get('/', auth, getProfile);         // GET /setup
router.post('/', auth, updateProfile);     // POST /setup

module.exports = router;
