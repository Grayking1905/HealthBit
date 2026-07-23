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

healthRouter.post('/records/sync', (request, response) => {
  const { records } = request.body as { records?: unknown };
  const validation = validateHealthRecords(records);

  if (!validation.valid) {
    response.status(400).json({ error: validation.error });
    return;
  }

  const result = syncHealthRecords(request.user!.sub, validation.records);
  response.json(result);
});

healthRouter.get('/dashboard', (request, response) => {
  const metrics = getDashboardMetrics(request.user!.sub);
  response.json(metrics);
});

healthRouter.get('/records', (request, response) => {
  const since =
    typeof request.query.since === 'string' ? request.query.since : undefined;
  const limit =
    typeof request.query.limit === 'string'
      ? Number.parseInt(request.query.limit, 10)
      : 100;

  const records = getHealthRecords(request.user!.sub, since, limit);
  response.json({ records });
});
