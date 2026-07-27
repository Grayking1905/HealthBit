/**
 * Health Sources Routes
 * Source: docs/api.md §4 — Register, List, Disconnect sources
 */

import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';
import { createSourceSchema } from '../lib/validation';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ── POST /health/sources ────────────────────────────────────────────────────────
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = createSourceSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid request body.',
        parsed.error.issues.map(i => ({ field: String(i.path[0]), issue: i.message }))
      );
    }

    const patientId = req.auth!.userId;
    const { platform, provider_name } = parsed.data;

    // Check for duplicate active source on the same platform
    const existing = await prisma.healthSource.findFirst({
      where: { patientId, platform, isActive: true },
    });
    if (existing) {
      // Return existing source instead of error — idempotent
      res.status(200).json({
        id: existing.id,
        platform: existing.platform,
        provider_name: existing.providerName,
        connected_at: existing.connectedAt,
        last_synced_at: existing.lastSyncedAt,
        is_active: existing.isActive,
        already_existed: true,
      });
      return;
    }

    const source = await prisma.healthSource.create({
      data: {
        patientId,
        platform,
        providerName: provider_name,
      },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        actorId: patientId,
        actorType: 'patient',
        action: 'register_source',
        resourceType: 'health_source',
        resourceId: source.id,
      },
    });

    res.status(201).json({
      id: source.id,
      platform: source.platform,
      provider_name: source.providerName,
      connected_at: source.connectedAt,
      last_synced_at: source.lastSyncedAt,
      is_active: source.isActive,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /health/sources ─────────────────────────────────────────────────────────
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patientId = req.auth!.userId;

    const sources = await prisma.healthSource.findMany({
      where: { patientId, isActive: true },
      orderBy: { connectedAt: 'desc' },
    });

    res.json({
      sources: sources.map(s => ({
        id: s.id,
        platform: s.platform,
        provider_name: s.providerName,
        connected_at: s.connectedAt,
        last_synced_at: s.lastSyncedAt,
        is_active: s.isActive,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ── DELETE /health/sources/:id ──────────────────────────────────────────────────
router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patientId = req.auth!.userId;
    const sourceId = req.params.id;

    const source = await prisma.healthSource.findFirst({
      where: { id: sourceId, patientId },
    });

    if (!source) {
      throw new AppError(404, 'NOT_FOUND', 'Source not found.');
    }

    await prisma.healthSource.update({
      where: { id: sourceId },
      data: { isActive: false },
    });

    // Audit log
    await prisma.auditLog.create({
      data: {
        actorId: patientId,
        actorType: 'patient',
        action: 'disconnect_source',
        resourceType: 'health_source',
        resourceId: sourceId,
      },
    });

    res.json({ message: 'Source disconnected.' });
  } catch (err) {
    next(err);
  }
});

export { router as healthSourcesRoutes };
