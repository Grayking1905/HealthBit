/**
 * Health Sync Routes — THE CORE INGESTION ENDPOINT
 * Source: docs/prd.md §5.3, §5.10.3 — Idempotent batch upsert
 *         docs/api.md §5 — POST /health/sync contract
 */

import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';
import { syncBatchSchema, validateMetricRange } from '../lib/validation';

const router = Router();

router.use(authenticate);

interface RejectedRecord {
  metric_type: string;
  recorded_at: string;
  reason: string;
}

// ── POST /health/sync ───────────────────────────────────────────────────────────
// Request flow (from PRD §5.10.3):
//   Mobile app → POST /health/sync → authenticate → validate → idempotent upsert
//   → update last_synced_at → audit log → 200 { inserted, skipped, rejected }
router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = syncBatchSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid sync payload.',
        parsed.error.issues.map(i => ({ field: String(i.path.join('.')), issue: i.message }))
      );
    }

    const patientId = req.auth!.userId;
    const { source_id, records } = parsed.data;

    // Verify source exists and belongs to this patient
    const source = await prisma.healthSource.findFirst({
      where: { id: source_id, patientId, isActive: true },
    });
    if (!source) {
      throw new AppError(404, 'NOT_FOUND', 'Health source not found or not owned by you.');
    }

    // ── Step 1: Validate each record's value range ──────────────────────────────
    const validRecords: Array<{
      metric_type: string;
      value: number;
      unit: string;
      recorded_at: string;
      raw_payload?: unknown;
    }> = [];
    const rejected: RejectedRecord[] = [];

    for (const record of records) {
      // Reject future timestamps
      const recordedDate = new Date(record.recorded_at);
      if (recordedDate.getTime() > Date.now() + 60 * 60 * 1000) { // 1 hour grace
        rejected.push({
          metric_type: record.metric_type,
          recorded_at: record.recorded_at,
          reason: 'FUTURE_TIMESTAMP',
        });
        continue;
      }

      // Check plausible value range
      const rangeError = validateMetricRange(record.metric_type, record.value);
      if (rangeError) {
        rejected.push({
          metric_type: record.metric_type,
          recorded_at: record.recorded_at,
          reason: rangeError,
        });
        continue;
      }

      validRecords.push(record);
    }

    // ── Step 2: Batch insert with skipDuplicates ────────────────────────────────
    // This is the idempotent upsert: UNIQUE(patient_id, source_id, metric_type, recorded_at)
    // means re-pushed data is silently skipped — exactly as PRD §5.3 specifies.
    let insertedCount = 0;

    if (validRecords.length > 0) {
      const result = await prisma.healthRecord.createMany({
        data: validRecords.map(r => ({
          patientId,
          sourceId: source_id,
          metricType: r.metric_type,
          value: r.value,
          unit: r.unit,
          recordedAt: new Date(r.recorded_at),
          rawPayload: r.raw_payload ?? undefined,
        })),
        skipDuplicates: true, // ON CONFLICT DO NOTHING
      });

      insertedCount = result.count;
    }

    const skippedDuplicates = validRecords.length - insertedCount;

    // ── Step 3: Update last_synced_at on the source ─────────────────────────────
    await prisma.healthSource.update({
      where: { id: source_id },
      data: { lastSyncedAt: new Date() },
    });

    // ── Step 4: Audit log ───────────────────────────────────────────────────────
    await prisma.auditLog.create({
      data: {
        actorId: patientId,
        actorType: 'patient',
        action: 'sync',
        resourceType: 'health_record',
        resourceId: source_id,
      },
    });

    // ── Step 5: Return result ───────────────────────────────────────────────────
    res.json({
      inserted: insertedCount,
      skipped_duplicates: skippedDuplicates,
      rejected,
      synced_at: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export { router as healthSyncRoutes };
