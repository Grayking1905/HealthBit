import mysql, { type Pool, type RowDataPacket } from 'mysql2/promise';

import { config } from '../config.js';

let pool: Pool | null = null;

async function createDatabaseIfNotExists(): Promise<void> {
  const connection = await mysql.createConnection({
    host: config.mysql.host,
    port: config.mysql.port,
    user: config.mysql.user,
    password: config.mysql.password,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${config.mysql.database}\`
       CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
    );
  } finally {
    await connection.end();
  }
}

async function initializeSchema(database: Pool): Promise<void> {
  await database.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash VARCHAR(255) NOT NULL,
      name VARCHAR(255) NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'patient',
      created_at VARCHAR(30) NOT NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await database.query(`
    CREATE TABLE IF NOT EXISTS health_records (
      client_record_id VARCHAR(255) NOT NULL,
      user_id VARCHAR(36) NOT NULL,
      metric_type VARCHAR(50) NOT NULL,
      category VARCHAR(50) NOT NULL,
      value DOUBLE NOT NULL,
      unit VARCHAR(50) NOT NULL,
      source VARCHAR(50) NOT NULL,
      device_id VARCHAR(255) NULL,
      start_time VARCHAR(30) NOT NULL,
      end_time VARCHAR(30) NULL,
      synced_at VARCHAR(30) NOT NULL,
      metadata_json JSON NULL,
      updated_at VARCHAR(30) NOT NULL,
      PRIMARY KEY (user_id, client_record_id),
      CONSTRAINT fk_health_records_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_health_records_user_metric (user_id, metric_type, start_time),
      INDEX idx_health_records_user_synced (user_id, synced_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function initDb(): Promise<void> {
  if (pool) {
    return;
  }

  try {
    await createDatabaseIfNotExists();

    pool = mysql.createPool({
      host: config.mysql.host,
      port: config.mysql.port,
      user: config.mysql.user,
      password: config.mysql.password,
      database: config.mysql.database,
      waitForConnections: true,
      connectionLimit: 10,
      namedPlaceholders: false,
    });

    await initializeSchema(pool);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown database error';
    throw new Error(
       
      `MySQL connection failed (${config.mysql.host}:${config.mysql.port}/${config.mysql.database}): ${message}. ` +
        'Ensure MySQL is running and credentials in backend/.env are correct.',
    );
  }
}

export function getPool(): Pool {
  if (!pool) {
    throw new Error('Database not initialized. Call initDb() first.');
  }

  return pool;
}

export interface StoredHealthRecord extends RowDataPacket {
  client_record_id: string;
  user_id: string;
  metric_type: string;
  category: string;
  value: number;
  unit: string;
  source: string;
  device_id: string | null;
  start_time: string;
  end_time: string | null;
  synced_at: string;
  metadata_json: string | Record<string, unknown> | null;
  updated_at: string;
}

export interface StoredUser extends RowDataPacket {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
  role: string;
  created_at: string;
}
