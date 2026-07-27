import type { NextFunction, Request, Response } from 'express';

import { verifyToken } from '../services/authService.js';

export function requireAuth(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const header = request.headers.authorization;

  if (!header?.startsWith('Bearer ')) {
    response.status(401).json({ error: 'Authentication required' });
    return;
  }

  const token = header.slice('Bearer '.length);

  try {
    request.user = verifyToken(token);
    next();
  } catch {
    response.status(401).json({ error: 'Invalid or expired token' });
  }
}
