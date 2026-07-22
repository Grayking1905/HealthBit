const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const consentService = require('../services/consent.service');

router.get('/', authenticate, consentService.getConsents);
router.post('/', authenticate, consentService.updateConsents);

module.exports = router;
