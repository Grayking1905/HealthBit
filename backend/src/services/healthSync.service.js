const db = require('../db/pool');
const { validateRecord, normalizeUnit } = require('./validation.service');

/**
 * POST /health/sync — idempotent batch upsert of health records
 * Source: docs/api.md §5, docs/prd.md §5.3, §5.10.3
 */
exports.syncRecords = async (req, res, next) => {
  try {
    const { source_id, records } = req.body;
    const patientId = req.user.id;

    // Verify source belongs to this patient
    const sourceCheck = await db.query(
      'SELECT id FROM health_sources WHERE id = $1 AND patient_id = $2 AND is_active = true',
      [source_id, patientId]
    );
    if (sourceCheck.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Unknown or inactive source_id.' }
      });
    }

    let inserted = 0;
    let skippedDuplicates = 0;
    const rejected = [];

    for (const record of records) {
      // 1. Validate
      const validation = validateRecord(record);
      if (!validation.valid) {
        rejected.push({
          metric_type: record.metric_type,
          recorded_at: record.recorded_at,
          reason: validation.reason,
        });
        continue;
      }

      // 2. Normalize units
      const normalized = normalizeUnit(record.value, record.unit, record.metric_type);

      // 3. Idempotent upsert
      const result = await db.query(
        `INSERT INTO health_records (patient_id, source_id, metric_type, value, unit, recorded_at, raw_payload)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (patient_id, source_id, metric_type, recorded_at) DO NOTHING`,
        [
          patientId,
          source_id,
          record.metric_type,
          normalized.value,
          normalized.unit,
          record.recorded_at,
          record.raw_payload || null,
        ]
      );

      if (result.rowCount > 0) {
        inserted++;
      } else {
        skippedDuplicates++;
      }
    }

    // Update last_synced_at on the source
    await db.query(
      'UPDATE health_sources SET last_synced_at = now() WHERE id = $1',
      [source_id]
    );

    res.status(200).json({ inserted, skipped_duplicates: skippedDuplicates, rejected });
  } catch (error) {
    next(error);
  }
};
