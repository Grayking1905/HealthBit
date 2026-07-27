import { Router } from 'express';

import { requireAuth } from '../middleware/auth.js';
import {
  getDashboardMetrics,
  getHealthRecords,
  syncHealthRecords,
} from '../services/healthService.js';
import { validateHealthRecords } from '../utils/validateHealthRecords.js';

export const healthRouter = Router();

healthRouter.use(requireAuth);

healthRouter.post('/records/sync', async (request, response, next) => {
  try {
    const { records } = request.body as { records?: unknown };
    const validation = validateHealthRecords(records);

    if (!validation.valid) {
      response.status(400).json({ error: validation.error });
      return;
    }

    const result = await syncHealthRecords(
      request.user!.sub,
      validation.records,
    );
    response.json(result);
  } catch (error) {
    next(error);
  }
});

healthRouter.get('/dashboard', async (request, response, next) => {
  try {
    const metrics = await getDashboardMetrics(request.user!.sub);
    response.json(metrics);
  } catch (error) {
    next(error);
  }
});

healthRouter.get('/records', async (request, response, next) => {
  try {
    const since =
      typeof request.query.since === 'string' ? request.query.since : undefined;
    const limit =
      typeof request.query.limit === 'string'
        ? Number.parseInt(request.query.limit, 10)
        : 100;

    const records = await getHealthRecords(request.user!.sub, since, limit);
    response.json({ records });
  } catch (error) {
    next(error);
  }
});
