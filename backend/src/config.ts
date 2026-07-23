import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const config = {
  port: Number(process.env.PORT ?? 3000),
  jwtSecret: process.env.JWT_SECRET ?? 'dev-healthbit-secret-change-in-production',
  databasePath:
    process.env.DATABASE_PATH ??
    path.join(__dirname, '..', 'data', 'health.db'),
};
