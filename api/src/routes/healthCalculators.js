const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const healthCalculatorController = require('../../controllers/healthCalculatorController');

router.get('/', authMiddleware, healthCalculatorController.getHealthCalculations);

module.exports = router;
