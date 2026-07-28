/**
 * Health Query Routes — Read endpoints
 * Source: docs/api.md §6 — Records + Summary
 */

import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { authenticate } from '../middleware/authenticate';
import { AppError } from '../middleware/errorHandler';
import { recordsQuerySchema, summaryQuerySchema } from '../lib/validation';

const router = Router();

router.use(authenticate);

// ── GET /health/records ─────────────────────────────────────────────────────────
router.get('/records', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = recordsQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters.',
        parsed.error.issues.map(i => ({ field: String(i.path[0]), issue: i.message }))
      );
    }

    const patientId = req.auth!.userId;
    const { metric_type, from, to, page, page_size } = parsed.data;

    const skip = (page - 1) * page_size;

    const [records, totalCount] = await Promise.all([
      prisma.healthRecord.findMany({
        where: {
          patientId,
          metricType: metric_type,
          recordedAt: {
            gte: new Date(from),
            lte: new Date(to),
          },
        },
        include: {
          source: {
            select: { platform: true, providerName: true },
          },
        },
        orderBy: { recordedAt: 'desc' },
        skip,
        take: page_size,
      }),
      prisma.healthRecord.count({
        where: {
          patientId,
          metricType: metric_type,
          recordedAt: {
            gte: new Date(from),
            lte: new Date(to),
          },
        },
      }),
    ]);

    res.json({
      records: records.map(r => ({
        id: r.id,
        metric_type: r.metricType,
        value: Number(r.value),
        unit: r.unit,
        recorded_at: r.recordedAt.toISOString(),
        source: {
          platform: r.source.platform,
          provider_name: r.source.providerName,
        },
      })),
      page,
      page_size,
      total_count: totalCount,
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /health/summary ─────────────────────────────────────────────────────────
router.get('/summary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = summaryQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Invalid query parameters.',
        parsed.error.issues.map(i => ({ field: String(i.path[0]), issue: i.message }))
      );
    }

    const patientId = req.auth!.userId;
    const { period, metric_type } = parsed.data;

    // Compute date range based on period
    const now = new Date();
    let fromDate: Date;
    switch (period) {
      case 'day':
        fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        break;
      case 'week':
        fromDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case 'month':
        fromDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '3months':
        fromDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
    }

    const whereClause: Record<string, unknown> = {
      patientId,
      recordedAt: { gte: fromDate, lte: now },
    };
    if (metric_type) {
      whereClause.metricType = metric_type;
    }

    // Use Prisma groupBy for aggregation
    const aggregations = await prisma.healthRecord.groupBy({
      by: ['metricType', 'unit'],
      where: whereClause as any,
      _avg: { value: true },
      _min: { value: true },
      _max: { value: true },
      _count: { value: true },
    });

    res.json({
      period,
      summaries: aggregations.map(agg => ({
        metric_type: agg.metricType,
        avg_value: agg._avg.value ? Number(agg._avg.value) : null,
        min_value: agg._min.value ? Number(agg._min.value) : null,
        max_value: agg._max.value ? Number(agg._max.value) : null,
        record_count: agg._count.value,
        unit: agg.unit,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ── GET /health/dashboard ───────────────────────────────────────────────────────
// Convenience endpoint for the mobile app home screen
router.get('/dashboard', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const patientId = req.auth!.userId;
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const sevenDaysAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Fetch today's steps, latest heart rate, latest sleep, and 7-day histories
    const [stepsAgg, latestHeart, latestSleep, stepHistoryRecords, caloriesHistoryRecords] = await Promise.all([
      prisma.healthRecord.aggregate({
        where: {
          patientId,
          metricType: 'steps',
          recordedAt: { gte: startOfDay },
        },
        _sum: { value: true },
      }),
      prisma.healthRecord.findFirst({
        where: { patientId, metricType: 'heart_rate' },
        orderBy: { recordedAt: 'desc' },
      }),
      prisma.healthRecord.findFirst({
        where: { patientId, metricType: 'sleep_duration' },
        orderBy: { recordedAt: 'desc' },
      }),
      prisma.healthRecord.findMany({
        where: { patientId, metricType: 'steps', recordedAt: { gte: sevenDaysAgo } },
        orderBy: { recordedAt: 'asc' },
      }),
      prisma.healthRecord.findMany({
        where: { patientId, metricType: 'calories_burned', recordedAt: { gte: sevenDaysAgo } },
        orderBy: { recordedAt: 'asc' },
      }),
    ]);

    const stepHistory = stepHistoryRecords.map(r => ({
      date: r.recordedAt.toISOString(),
      value: Number(r.value),
    }));

    const caloriesHistory = caloriesHistoryRecords.map(r => ({
      date: r.recordedAt.toISOString(),
      value: Number(r.value),
    }));

    res.json({
      steps: stepsAgg._sum.value ? Number(stepsAgg._sum.value) : null,
      stepHistory,
      caloriesHistory,
      heartRate: latestHeart ? Number(latestHeart.value) : null,
      sleepHours: latestSleep ? Number(latestSleep.value) : null,
      lastUpdated: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

export { router as healthQueryRoutes };
