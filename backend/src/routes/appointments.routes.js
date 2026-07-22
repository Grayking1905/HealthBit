const express = require('express');
const router = express.Router();
const { authenticate, requireRole } = require('../middleware/authenticate');
const appointmentService = require('../services/appointment.service');

router.get('/', authenticate, appointmentService.getAppointments);
router.post('/', authenticate, requireRole('doctor'), appointmentService.createAppointment);

module.exports = router;
