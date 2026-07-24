import { Router } from 'express';

import { requireAuth } from '../middleware/auth.js';
import {
  getUserById,
  loginUser,
  registerUser,
} from '../services/authService.js';

export const authRouter = Router();

authRouter.post('/register', async (request, response, next) => {
  try {
    const { email, password, name } = request.body as {
      email?: string;
      password?: string;
      name?: string;
    };

    if (!email || !password) {
      response.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const result = await registerUser(email, password, name);
    response.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (request, response, next) => {
  try {
    const { email, password } = request.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      response.status(400).json({ error: 'Email and password are required' });
      return;
    }

    const result = await loginUser(email, password);
    response.json(result);
  } catch (error) {
    next(error);
  }
});

authRouter.get('/me', requireAuth, async (request, response) => {
  const user = await getUserById(request.user!.sub);

  if (!user) {
    response.status(404).json({ error: 'User not found' });
    return;
  }

  response.json({ user });
});
