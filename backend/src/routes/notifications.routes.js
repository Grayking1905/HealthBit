const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/authenticate');
const notificationService = require('../services/notification.service');

router.get('/', authenticate, notificationService.getNotifications);
router.patch('/:id/read', authenticate, notificationService.markAsRead);

module.exports = router;
