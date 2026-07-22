const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const healthSourceService = require('../services/healthSource.service');

router.post('/', authenticate, healthSourceService.registerSource);
router.get('/', authenticate, healthSourceService.listSources);
router.delete('/:id', authenticate, healthSourceService.disconnectSource);

module.exports = router;
