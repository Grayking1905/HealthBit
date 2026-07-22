const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/authenticate');
const aiService = require('../services/ai.service');

router.get('/health-score', authenticate, aiService.getHealthScore);
router.get('/reports', authenticate, requireRole('doctor'), aiService.getReports);

module.exports = router;
