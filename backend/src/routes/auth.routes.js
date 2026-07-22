const express = require('express');
const router = express.Router();
const authService = require('../services/auth.service');
const validateRequest = require('../middleware/validateRequest');
const { z } = require('zod');

router.post('/register', validateRequest(z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8),
    full_name: z.string(),
    date_of_birth: z.string().optional()
  })
})), authService.register);

router.post('/login', validateRequest(z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string()
  })
})), authService.login);

router.post('/refresh', validateRequest(z.object({
  body: z.object({
    refresh_token: z.string()
  })
})), authService.refresh);

router.post('/logout', authService.logout);

router.post('/forgot-password', validateRequest(z.object({
  body: z.object({
    email: z.string().email()
  })
})), authService.forgotPassword);

module.exports = router;
