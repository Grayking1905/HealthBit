/**
 * Auth Routes
 * Source: docs/api.md §2 — Register, Login, Refresh, Me
 */

import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { authenticate, generateTokens, verifyRefreshToken } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';
import { registerSchema, loginSchema, refreshSchema } from '../lib/validation';

const router = Router();

// ── POST /auth/register ─────────────────────────────────────────────────────────
router.post('/register', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'One or more fields are invalid.', 
        parsed.error.issues.map(i => ({ field: String(i.path[0]), issue: i.message }))
      );
    }

    const { email, password, full_name, date_of_birth } = parsed.data;

    // Check if email already exists
    const existing = await prisma.patient.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists.');
    }

    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10);
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const patient = await prisma.patient.create({
      data: {
        email,
        passwordHash,
        fullName: full_name,
        dateOfBirth: date_of_birth ? new Date(date_of_birth) : undefined,
      },
    });

    const { accessToken, refreshToken } = generateTokens(patient.id, 'patient');

    res.status(201).json({
      patient: {
        id: patient.id,
        email: patient.email,
        full_name: patient.fullName,
        date_of_birth: patient.dateOfBirth,
        created_at: patient.createdAt,
      },
      access_token: accessToken,
      refresh_token: refreshToken,
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /auth/login ────────────────────────────────────────────────────────────
router.post('/login', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'One or more fields are invalid.',
        parsed.error.issues.map(i => ({ field: String(i.path[0]), issue: i.message }))
      );
    }

    const { email, password } = parsed.data;

    const patient = await prisma.patient.findUnique({ where: { email } });
    if (!patient) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const valid = await bcrypt.compare(password, patient.passwordHash);
    if (!valid) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }

    const { accessToken, refreshToken } = generateTokens(patient.id, 'patient');

    // Log the login in audit_log
    await prisma.auditLog.create({
      data: {
        actorId: patient.id,
        actorType: 'patient',
        action: 'login',
        resourceType: 'patient',
        resourceId: patient.id,
      },
    });

    res.json({
      access_token: accessToken,
      refresh_token: refreshToken,
      role: 'patient',
      user: {
        id: patient.id,
        email: patient.email,
        name: patient.fullName,
        role: 'patient',
      },
      // Kept for backward compatibility with existing mobile AuthContext
      token: accessToken,
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /auth/refresh ──────────────────────────────────────────────────────────
router.post('/refresh', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = refreshSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Refresh token is required.');
    }

    const payload = verifyRefreshToken(parsed.data.refresh_token);
    const { accessToken } = generateTokens(payload.userId, payload.role);

    res.json({ access_token: accessToken });
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError(401, 'TOKEN_INVALID', 'Invalid or expired refresh token.'));
  }
});

// ── GET /auth/me ────────────────────────────────────────────────────────────────
router.get('/me', authenticate, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patient = await prisma.patient.findUnique({
      where: { id: req.auth!.userId },
    });

    if (!patient) {
      throw new AppError(404, 'NOT_FOUND', 'User not found.');
    }

    res.json({
      user: {
        id: patient.id,
        email: patient.email,
        name: patient.fullName,
        role: 'patient',
      },
    });
  } catch (err) {
    next(err);
  }
});

export { router as authRoutes };
