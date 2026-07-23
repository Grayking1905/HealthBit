import { getDb, type StoredHealthRecord } from '../db/index.js';
import type {
  DashboardMetrics,
  HealthRecordInput,
  SyncRecordsResult,
} from '../types/index.js';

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
    metadata: record.metadata_json
      ? (JSON.parse(record.metadata_json) as Record<
          string,
          string | number | boolean
        >)
      : undefined,
  };
}

export function syncHealthRecords(
  userId: string,
  records: HealthRecordInput[],
): SyncRecordsResult {
  const db = getDb();
  const syncedAt = new Date().toISOString();

  let accepted = 0;
  let updated = 0;
  let skipped = 0;
  const conflicts: SyncRecordsResult['conflicts'] = [];

  const findExisting = db.prepare(
    `SELECT * FROM health_records
     WHERE user_id = ? AND client_record_id = ?`,
  );

  const insertRecord = db.prepare(
    `INSERT INTO health_records (
      client_record_id, user_id, metric_type, category, value, unit, source,
      device_id, start_time, end_time, synced_at, metadata_json, updated_at
    ) VALUES (
      @client_record_id, @user_id, @metric_type, @category, @value, @unit, @source,
      @device_id, @start_time, @end_time, @synced_at, @metadata_json, @updated_at
    )`,
  );

  const updateRecord = db.prepare(
    `UPDATE health_records SET
      metric_type = @metric_type,
      category = @category,
      value = @value,
      unit = @unit,
      source = @source,
      device_id = @device_id,
      start_time = @start_time,
      end_time = @end_time,
      synced_at = @synced_at,
      metadata_json = @metadata_json,
      updated_at = @updated_at
     WHERE user_id = @user_id AND client_record_id = @client_record_id`,
  );

  const syncTransaction = db.transaction((incomingRecords: HealthRecordInput[]) => {
    for (const record of incomingRecords) {
      const existing = findExisting.get(userId, record.id) as
        | StoredHealthRecord
        | undefined;

      if (!existing) {
        insertRecord.run({
          client_record_id: record.id,
          user_id: userId,
          metric_type: record.metricType,
          category: record.category,
          value: record.value,
          unit: record.unit,
          source: record.source,
          device_id: record.deviceId ?? null,
          start_time: record.startTime,
          end_time: record.endTime ?? null,
          synced_at: record.syncedAt ?? syncedAt,
          metadata_json: serializeMetadata(record.metadata),
          updated_at: syncedAt,
        });
        accepted += 1;
        continue;
      }

      if (recordsMatch(existing, record)) {
        skipped += 1;
        continue;
      }

      const incomingSyncedAt = record.syncedAt ?? syncedAt;
      if (incomingSyncedAt >= existing.synced_at) {
        updateRecord.run({
          client_record_id: record.id,
          user_id: userId,
          metric_type: record.metricType,
          category: record.category,
          value: record.value,
          unit: record.unit,
          source: record.source,
          device_id: record.deviceId ?? null,
          start_time: record.startTime,
          end_time: record.endTime ?? null,
          synced_at: incomingSyncedAt,
          metadata_json: serializeMetadata(record.metadata),
          updated_at: syncedAt,
        });
        updated += 1;
      } else {
        conflicts.push({
          clientRecordId: record.id,
          reason: 'Server has a newer version of this record',
        });
        skipped += 1;
      }
    }
  });

  syncTransaction(records);

  return {
    accepted,
    updated,
    skipped,
    conflicts,
    syncedAt,
  };
}

export function getDashboardMetrics(userId: string): DashboardMetrics {
  const db = getDb();
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const todayIso = startOfToday.toISOString();

  const stepsRow = db
    .prepare(
      `SELECT value FROM health_records
       WHERE user_id = ? AND metric_type = 'steps' AND start_time >= ?
       ORDER BY start_time DESC LIMIT 1`,
    )
    .get(userId, todayIso) as { value: number } | undefined;

  const heartRow = db
    .prepare(
      `SELECT value FROM health_records
       WHERE user_id = ? AND metric_type = 'heart_rate'
       ORDER BY start_time DESC LIMIT 1`,
    )
    .get(userId) as { value: number } | undefined;

  const sleepRow = db
    .prepare(
      `SELECT value FROM health_records
       WHERE user_id = ? AND metric_type = 'sleep_duration'
       ORDER BY start_time DESC LIMIT 1`,
    )
    .get(userId) as { value: number } | undefined;

  const lastUpdatedRow = db
    .prepare(
      `SELECT MAX(synced_at) as last_synced FROM health_records WHERE user_id = ?`,
    )
    .get(userId) as { last_synced: string | null } | undefined;

  return {
    steps: stepsRow?.value ?? null,
    heartRate: heartRow?.value ?? null,
    sleepHours: sleepRow?.value ?? null,
    lastUpdated: lastUpdatedRow?.last_synced ?? null,
  };
}

export function getHealthRecords(
  userId: string,
  since?: string,
  limit = 100,
): ReturnType<typeof toHealthRecordResponse>[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(limit, 1), 500);

  const rows = since
    ? (db
        .prepare(
          `SELECT * FROM health_records
           WHERE user_id = ? AND synced_at > ?
           ORDER BY synced_at ASC
           LIMIT ?`,
        )
        .all(userId, since, safeLimit) as StoredHealthRecord[])
    : (db
        .prepare(
          `SELECT * FROM health_records
           WHERE user_id = ?
           ORDER BY synced_at DESC
           LIMIT ?`,
        )
        .all(userId, safeLimit) as StoredHealthRecord[]);

  return rows.map(toHealthRecordResponse);
}
