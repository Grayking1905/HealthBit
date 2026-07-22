const db = require('../db/pool');

/**
 * GET /ai/health-score — patient's latest health score
 */
exports.getHealthScore = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT (data->>'score')::int AS score,
              CASE
                WHEN (data->>'score')::int >= 80 THEN 'Good'
                WHEN (data->>'score')::int >= 60 THEN 'Fair'
                ELSE 'Needs Attention'
              END AS label,
              generated_at
       FROM ai_reports
       WHERE patient_id = $1 AND report_type = 'health_score'
       ORDER BY generated_at DESC LIMIT 1`,
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(200).json({ score: null, label: null, generated_at: null });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /ai/reports — doctor view of AI reports for a patient
 */
exports.getReports = async (req, res, next) => {
  try {
    const { patient_id } = req.query;

    if (!patient_id) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'patient_id query param is required.' }
      });
    }

    // Check active link
    const linkCheck = await db.query(
      `SELECT id FROM doctor_patient_links
       WHERE doctor_id = $1 AND patient_id = $2 AND status = 'active'`,
      [req.user.id, patient_id]
    );
    if (linkCheck.rows.length === 0) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'No active link to this patient.' }
      });
    }

    const result = await db.query(
      `SELECT id, report_type, summary, data, generated_at
       FROM ai_reports
       WHERE patient_id = $1
       ORDER BY generated_at DESC`,
      [patient_id]
    );

    res.status(200).json({ reports: result.rows });
  } catch (error) {
    next(error);
  }
};
