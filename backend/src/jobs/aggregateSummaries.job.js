const db = require('../db/pool');

/**
 * Nightly job: pre-compute daily avg/min/max per patient per metric
 * Upserts into daily_summary so re-runs are safe.
 * Source: docs/prd.md §5.10.4
 */
async function aggregateSummaries() {
  console.log('[JOB] aggregateSummaries started');

  try {
    await db.query(`
      INSERT INTO daily_summary (patient_id, metric_type, summary_date, avg_value, min_value, max_value, record_count)
      SELECT
        patient_id,
        metric_type,
        DATE(recorded_at) AS summary_date,
        ROUND(AVG(value)::numeric, 2),
        MIN(value),
        MAX(value),
        COUNT(*)::integer
      FROM health_records
      WHERE recorded_at >= CURRENT_DATE - INTERVAL '2 days'
      GROUP BY patient_id, metric_type, DATE(recorded_at)
      ON CONFLICT (patient_id, metric_type, summary_date)
      DO UPDATE SET
        avg_value = EXCLUDED.avg_value,
        min_value = EXCLUDED.min_value,
        max_value = EXCLUDED.max_value,
        record_count = EXCLUDED.record_count
    `);

    console.log('[JOB] aggregateSummaries completed');
  } catch (error) {
    console.error('[JOB] aggregateSummaries failed:', error);
  }
}

module.exports = { aggregateSummaries };
