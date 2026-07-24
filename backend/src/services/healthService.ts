import type { PoolConnection } from 'mysql2/promise';

import { getPool, type StoredHealthRecord } from '../db/index.js';
import type {
  DashboardMetrics,
  HealthRecordInput,
  SyncRecordsResult,
} from '../types/index.js';

function parseMetadataJson(
  metadataJson: StoredHealthRecord['metadata_json'],
): Record<string, string | number | boolean> | undefined {
  if (!metadataJson) {
    return undefined;
  }

  if (typeof metadataJson === 'object') {
    return metadataJson as Record<string, string | number | boolean>;
  }

  return JSON.parse(metadataJson) as Record<string, string | number | boolean>;
}

function recordsMatch(
  existing: StoredHealthRecord,
  incoming: HealthRecordInput,
): boolean {
  return (
    existing.metric_type === incoming.metricType &&
    existing.category === incoming.category &&
    existing.value === incoming.value &&
    existing.unit === incoming.unit &&
    existing.source === incoming.source &&
    existing.start_time === incoming.startTime &&
    (existing.end_time ?? null) === (incoming.endTime ?? null)
  );
}

function serializeMetadata(
  metadata?: Record<string, string | number | boolean>,
): string | null {
  return metadata ? JSON.stringify(metadata) : null;
}

function toHealthRecordResponse(record: StoredHealthRecord) {
  return {
    id: record.client_record_id,
    metricType: record.metric_type,
    category: record.category,
    value: record.value,
    unit: record.unit,
    source: record.source,
    deviceId: record.device_id ?? undefined,
    startTime: record.start_time,
    endTime: record.end_time ?? undefined,
    syncedAt: record.synced_at,
    metadata: parseMetadataJson(record.metadata_json),
  };
}

async function findExistingRecord(
  connection: PoolConnection,
  userId: string,
  clientRecordId: string,
): Promise<StoredHealthRecord | undefined> {
  const [rows] = await connection.query<StoredHealthRecord[]>(
    `SELECT * FROM health_records
     WHERE user_id = ? AND client_record_id = ?
     LIMIT 1`,
    [userId, clientRecordId],
  );

  return rows[0];
}

export async function syncHealthRecords(
  userId: string,
  records: HealthRecordInput[],
): Promise<SyncRecordsResult> {
  const pool = getPool();
  const connection = await pool.getConnection();
  const syncedAt = new Date().toISOString();

  let accepted = 0;
  let updated = 0;
  let skipped = 0;
  const conflicts: SyncRecordsResult['conflicts'] = [];

  try {
    await connection.beginTransaction();

    for (const record of records) {
      const existing = await findExistingRecord(connection, userId, record.id);

      if (!existing) {
        await connection.query(
          `INSERT INTO health_records (
            client_record_id, user_id, metric_type, category, value, unit, source,
            device_id, start_time, end_time, synced_at, metadata_json, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            record.id,
            userId,
            record.metricType,
            record.category,
            record.value,
            record.unit,
            record.source,
            record.deviceId ?? null,
            record.startTime,
            record.endTime ?? null,
            record.syncedAt ?? syncedAt,
            serializeMetadata(record.metadata),
            syncedAt,
          ],
        );
        accepted += 1;
        continue;
      }

      if (recordsMatch(existing, record)) {
        skipped += 1;
        continue;
      }

      const incomingSyncedAt = record.syncedAt ?? syncedAt;
      if (incomingSyncedAt >= existing.synced_at) {
        await connection.query(
          `UPDATE health_records SET
            metric_type = ?,
            category = ?,
            value = ?,
            unit = ?,
            source = ?,
            device_id = ?,
            start_time = ?,
            end_time = ?,
            synced_at = ?,
            metadata_json = ?,
            updated_at = ?
           WHERE user_id = ? AND client_record_id = ?`,
          [
            record.metricType,
            record.category,
            record.value,
            record.unit,
            record.source,
            record.deviceId ?? null,
            record.startTime,
            record.endTime ?? null,
            incomingSyncedAt,
            serializeMetadata(record.metadata),
            syncedAt,
            userId,
            record.id,
          ],
        );
        updated += 1;
      } else {
        conflicts.push({
          clientRecordId: record.id,
          reason: 'Server has a newer version of this record',
        });
        skipped += 1;
      }
    }

    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }

  return {
    accepted,
    updated,
    skipped,
    conflicts,
    syncedAt,
  };
}

export async function getDashboardMetrics(
  userId: string,
): Promise<DashboardMetrics> {
  const pool = getPool();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayIso = startOfToday.toISOString();

  const [[stepsRows], [heartRows], [sleepRows], [lastUpdatedRows]] =
    await Promise.all([
      pool.query<Array<{ value: number } & StoredHealthRecord>>(
        `SELECT value FROM health_records
         WHERE user_id = ? AND metric_type = 'steps' AND start_time >= ?
         ORDER BY start_time DESC LIMIT 1`,
        [userId, todayIso],
      ),
      pool.query<Array<{ value: number } & StoredHealthRecord>>(
        `SELECT value FROM health_records
         WHERE user_id = ? AND metric_type = 'heart_rate'
         ORDER BY start_time DESC LIMIT 1`,
        [userId],
      ),
      pool.query<Array<{ value: number } & StoredHealthRecord>>(
        `SELECT value FROM health_records
         WHERE user_id = ? AND metric_type = 'sleep_duration'
         ORDER BY start_time DESC LIMIT 1`,
        [userId],
      ),
      pool.query<Array<{ last_synced: string | null } & StoredHealthRecord>>(
        `SELECT MAX(synced_at) as last_synced FROM health_records WHERE user_id = ?`,
        [userId],
      ),
    ]);

  return {
    steps: stepsRows[0]?.value ?? null,
    heartRate: heartRows[0]?.value ?? null,
    sleepHours: sleepRows[0]?.value ?? null,
    lastUpdated: lastUpdatedRows[0]?.last_synced ?? null,
  };
}

export async function getHealthRecords(
  userId: string,
  since?: string,
  limit = 100,
): Promise<ReturnType<typeof toHealthRecordResponse>[]> {
  const pool = getPool();
  const safeLimit = Math.min(Math.max(limit, 1), 500);

  const [rows] = since
    ? await pool.query<StoredHealthRecord[]>(
        `SELECT * FROM health_records
         WHERE user_id = ? AND synced_at > ?
         ORDER BY synced_at ASC
         LIMIT ?`,
        [userId, since, safeLimit],
      )
    : await pool.query<StoredHealthRecord[]>(
        `SELECT * FROM health_records
         WHERE user_id = ?
         ORDER BY synced_at DESC
         LIMIT ?`,
        [userId, safeLimit],
      );

  return rows.map(toHealthRecordResponse);
}
