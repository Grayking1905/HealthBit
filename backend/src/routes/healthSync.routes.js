const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const healthSyncService = require('../services/healthSync.service');

router.post('/', authenticate, healthSyncService.syncRecords);

module.exports = router;
