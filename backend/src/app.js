const express = require('express');
const cors = require('cors');
const { port } = require('../config/env');
const { migrate } = require('./db/pool');
const errorHandler = require('./middleware/errorHandler');
const { initScheduler } = require('./jobs/scheduler');

// Route imports
const authRoutes = require('./routes/auth.routes');
const patientsRoutes = require('./routes/patients.routes');
const healthSourcesRoutes = require('./routes/healthSources.routes');
const healthSyncRoutes = require('./routes/healthSync.routes');
const healthQueryRoutes = require('./routes/healthQuery.routes');
const consentsRoutes = require('./routes/consents.routes');
const notificationsRoutes = require('./routes/notifications.routes');
const doctorLinksRoutes = require('./routes/doctorLinks.routes');
const doctorsRoutes = require('./routes/doctors.routes');
const appointmentsRoutes = require('./routes/appointments.routes');
const aiRoutes = require('./routes/ai.routes');
const doctorService = require('./services/doctor.service');
const { authenticate, requireRole } = require('./middleware/authenticate');

const app = express();

// Global middleware
app.use(cors());
app.use(express.json({ limit: '5mb' })); // Generous limit for batch sync payloads

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── Routes ──────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientsRoutes);
app.use('/api/health/sources', healthSourcesRoutes);
app.use('/api/health/sync', healthSyncRoutes);
app.use('/api/health', healthQueryRoutes);
app.use('/api/consents', consentsRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/doctor-links', doctorLinksRoutes);
app.use('/api/doctors', doctorsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/ai', aiRoutes);

// Doctor dashboard (special route: /api/patients/:id/dashboard)
app.get('/api/patients/:id/dashboard',
  authenticate,
  requireRole('doctor'),
  doctorService.getPatientDashboard
);

// Centralized error handler (must be last)
app.use(errorHandler);

// ─── Startup ─────────────────────────────────────────────
async function start() {
  try {
    // Run DB migrations
    await migrate();
    console.log('Database migrations complete.');

    // Initialize background job scheduler (non-blocking)
    // initScheduler(); // Disabled: Requires Redis, which causes ECONNREFUSED crashes if unavailable

    app.listen(port, '0.0.0.0', () => {
      console.log(`\nHealthBit API server running on http://0.0.0.0:${port}`);
      console.log(`Health check: http://localhost:${port}/api/health\n`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

start();

module.exports = app;
