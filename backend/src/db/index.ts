import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

import { config } from '../config.js';

let db: Database.Database | null = null;

function ensureDatabaseDirectory(databasePath: string): void {
  const directory = path.dirname(databasePath);
  if (!fs.existsSync(directory)) {
    fs.mkdirSync(directory, { recursive: true });
  }
}

function initializeSchema(database: Database.Database): void {
  database.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT,
      role TEXT NOT NULL DEFAULT 'patient',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS health_records (
      client_record_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      metric_type TEXT NOT NULL,
      category TEXT NOT NULL,
      value REAL NOT NULL,
      unit TEXT NOT NULL,
      source TEXT NOT NULL,
      device_id TEXT,
      start_time TEXT NOT NULL,
      end_time TEXT,
      synced_at TEXT NOT NULL,
      metadata_json TEXT,
      updated_at TEXT NOT NULL,
      PRIMARY KEY (user_id, client_record_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_health_records_user_metric
      ON health_records(user_id, metric_type, start_time DESC);

    CREATE INDEX IF NOT EXISTS idx_health_records_user_synced
      ON health_records(user_id, synced_at DESC);
  `);
}

export function getDb(): Database.Database {
  if (!db) {
    ensureDatabaseDirectory(config.databasePath);
    db = new Database(config.databasePath);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initializeSchema(db);
  }

  return db;
}

export interface StoredHealthRecord {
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
  metadata_json: string | null;
  updated_at: string;
}

export interface StoredUser {
  id: string;
  email: string;
  password_hash: string;
  name: string | null;
  role: string;
  created_at: string;
}
