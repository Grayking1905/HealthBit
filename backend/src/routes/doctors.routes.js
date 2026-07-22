const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/authenticate');
const doctorService = require('../services/doctor.service');

router.get('/me', authenticate, requireRole('doctor'), doctorService.getProfile);
router.patch('/me', authenticate, requireRole('doctor'), doctorService.updateProfile);
router.get('/me/patients', authenticate, requireRole('doctor'), doctorService.getPatients);
router.get('/me/alerts', authenticate, requireRole('doctor'), doctorService.getAlerts);

module.exports = router;
