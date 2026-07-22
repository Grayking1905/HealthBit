const db = require('../db/pool');

/**
 * GET /health/records — paginated query by metric_type and date range
 * Source: docs/api.md §6
 */
exports.getRecords = async (req, res, next) => {
  try {
    const { metric_type, from, to, page = 1, page_size = 50 } = req.query;
    const patientId = req.user.id;
    const limit = Math.min(parseInt(page_size, 10), 200);
    const offset = (parseInt(page, 10) - 1) * limit;

    // Count total
    const countResult = await db.query(
      `SELECT COUNT(*) FROM health_records
       WHERE patient_id = $1 AND metric_type = $2
         AND recorded_at >= $3 AND recorded_at <= $4`,
      [patientId, metric_type, from, to]
    );
    const totalCount = parseInt(countResult.rows[0].count, 10);

    // Fetch page
    const result = await db.query(
      `SELECT hr.id, hr.metric_type, hr.value, hr.unit, hr.recorded_at,
              json_build_object('platform', hs.platform, 'provider_name', hs.provider_name) AS source
       FROM health_records hr
       JOIN health_sources hs ON hr.source_id = hs.id
       WHERE hr.patient_id = $1 AND hr.metric_type = $2
         AND hr.recorded_at >= $3 AND hr.recorded_at <= $4
       ORDER BY hr.recorded_at DESC
       LIMIT $5 OFFSET $6`,
      [patientId, metric_type, from, to, limit, offset]
    );

    res.status(200).json({
      records: result.rows,
      page: parseInt(page, 10),
      page_size: limit,
      total_count: totalCount,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /health/summary — aggregated stats by period
 * Source: docs/api.md §6
 */
exports.getSummary = async (req, res, next) => {
  try {
    const { period, metric_type } = req.query;
    const patientId = req.user.id;

    // Calculate date range from period
    const now = new Date();
    let fromDate;
    switch (period) {
      case 'day':     fromDate = new Date(now - 1 * 24 * 60 * 60 * 1000); break;
      case 'week':    fromDate = new Date(now - 7 * 24 * 60 * 60 * 1000); break;
      case 'month':   fromDate = new Date(now - 30 * 24 * 60 * 60 * 1000); break;
      case '3months': fromDate = new Date(now - 90 * 24 * 60 * 60 * 1000); break;
      default:
        return res.status(400).json({
          error: { code: 'VALIDATION_ERROR', message: 'period must be day|week|month|3months' }
        });
    }

    let query = `
      SELECT metric_type,
             ROUND(AVG(value)::numeric, 1) AS avg_value,
             MIN(value) AS min_value,
             MAX(value) AS max_value,
             COUNT(*)::integer AS record_count,
             unit
      FROM health_records
      WHERE patient_id = $1 AND recorded_at >= $2
    `;
    const params = [patientId, fromDate.toISOString()];

    if (metric_type) {
      query += ` AND metric_type = $3`;
      params.push(metric_type);
    }

    query += ` GROUP BY metric_type, unit`;

    const result = await db.query(query, params);

    res.status(200).json({
      period,
      summaries: result.rows,
    });
  } catch (error) {
    next(error);
  }
};
