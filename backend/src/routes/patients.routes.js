const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const patientService = require('../services/patient.service');

router.get('/me', authenticate, patientService.getProfile);
router.patch('/me', authenticate, patientService.updateProfile);
router.post('/me/export', authenticate, patientService.exportData);
router.delete('/me', authenticate, patientService.deleteAccount);

module.exports = router;
