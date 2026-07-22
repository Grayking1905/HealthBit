const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const healthQueryService = require('../services/healthQuery.service');

router.get('/records', authenticate, healthQueryService.getRecords);
router.get('/summary', authenticate, healthQueryService.getSummary);

module.exports = router;
