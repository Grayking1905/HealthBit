/**
 * Express App Assembly
 * Source: docs/prd.md §5.10.2
 */

import express from 'express';
import cors from 'cors';
import { errorHandler } from './middleware/errorHandler';
import { authRoutes } from './routes/auth.routes';
import { healthSourcesRoutes } from './routes/healthSources.routes';
import { healthSyncRoutes } from './routes/healthSync.routes';
import { healthQueryRoutes } from './routes/healthQuery.routes';

const app = express();

// ── Global middleware ───────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json({ limit: '5mb' })); // large batch syncs can be big

// ── Health check ────────────────────────────────────────────────────────────────
app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Routes ──────────────────────────────────────────────────────────────────────
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/health/sources', healthSourcesRoutes);
app.use('/api/v1/health/sync', healthSyncRoutes);
app.use('/api/v1/health', healthQueryRoutes);

// ── Error handler (must be last) ────────────────────────────────────────────────
app.use(errorHandler);

export { app };
