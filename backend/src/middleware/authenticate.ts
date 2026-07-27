/**
 * JWT Authentication Middleware
 * Source: docs/api.md §1 — Bearer JWT in Authorization header
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthPayload {
  userId: string;
  role: 'patient' | 'doctor';
}

// Extend Express Request to include auth payload
declare global {
  namespace Express {
    interface Request {
      auth?: AuthPayload;
    }
  }
}

const JWT_SECRET = process.env.JWT_SECRET || 'healthbit_dev_secret';

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({
      error: {
        code: 'TOKEN_INVALID',
        message: 'Missing or malformed Authorization header.',
      },
    });
    return;
  }

  const token = header.slice(7);

  try {
    const payload = jwt.verify(token, JWT_SECRET) as AuthPayload;
    req.auth = payload;
    next();
  } catch (err) {
    const isExpired = err instanceof jwt.TokenExpiredError;
    res.status(401).json({
      error: {
        code: isExpired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
        message: isExpired
          ? 'Token has expired. Please refresh.'
          : 'Invalid token.',
      },
    });
  }
}

/**
 * Generate access + refresh token pair for a user
 */
export function generateTokens(userId: string, role: 'patient' | 'doctor') {
  const accessToken = jwt.sign(
    { userId, role } satisfies AuthPayload,
    JWT_SECRET,
    { expiresIn: '24h' },
  );

  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'healthbit_refresh_secret';
  const refreshToken = jwt.sign(
    { userId, role } satisfies AuthPayload,
    refreshSecret,
    { expiresIn: '30d' },
  );

  return { accessToken, refreshToken };
}

/**
 * Verify a refresh token and return the payload
 */
export function verifyRefreshToken(token: string): AuthPayload {
  const refreshSecret = process.env.JWT_REFRESH_SECRET || 'healthbit_refresh_secret';
  return jwt.verify(token, refreshSecret) as AuthPayload;
}
