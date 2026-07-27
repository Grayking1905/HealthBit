/**
 * Server Entry Point
 */

import dotenv from 'dotenv';
dotenv.config();

import { app } from './app';

const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

app.listen(PORT, () => {
  console.log(`[HealthBit API] Server running on http://localhost:${PORT}`);
  console.log(`[HealthBit API] Health check: http://localhost:${PORT}/api/v1/health`);
});
