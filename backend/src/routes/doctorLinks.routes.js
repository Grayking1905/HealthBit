const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const doctorLinkService = require('../services/doctorLink.service');

router.get('/', authenticate, doctorLinkService.getLinks);
router.delete('/:id', authenticate, doctorLinkService.revokeLink);

module.exports = router;
