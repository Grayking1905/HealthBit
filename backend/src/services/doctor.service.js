const db = require('../db/pool');
const { filterByConsent } = require('./consent.service');

/**
 * GET /doctors/me — doctor profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const result = await db.query(
      'SELECT id, email, full_name FROM doctors WHERE id = $1',
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Doctor not found.' } });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /doctors/me — update doctor profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { full_name } = req.body;
    const result = await db.query(
      `UPDATE doctors SET full_name = COALESCE($1, full_name) WHERE id = $2
       RETURNING id, email, full_name`,
      [full_name, req.user.id]
    );
    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /doctors/me/patients — list linked patients
 */
exports.getPatients = async (req, res, next) => {
  try {
    const { filter, search } = req.query;

    let query = `
      SELECT p.id, p.full_name,
             (SELECT last_synced_at FROM health_sources WHERE patient_id = p.id ORDER BY last_synced_at DESC NULLS LAST LIMIT 1) AS last_synced_at,
             (SELECT COALESCE((SELECT (data->>'score')::int FROM ai_reports WHERE patient_id = p.id AND report_type = 'health_score' ORDER BY generated_at DESC LIMIT 1), NULL)) AS health_score
      FROM doctor_patient_links dpl
      JOIN patients p ON dpl.patient_id = p.id
      WHERE dpl.doctor_id = $1 AND dpl.status = 'active'
    `;
    const params = [req.user.id];

    if (search) {
      params.push(`%${search}%`);
      query += ` AND p.full_name ILIKE $${params.length}`;
    }

    query += ` ORDER BY p.full_name`;

    const result = await db.query(query, params);
    res.status(200).json({ patients: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /patients/:id/dashboard — consent-filtered aggregated view for a doctor
 */
exports.getPatientDashboard = async (req, res, next) => {
  try {
    const doctorId = req.user.id;
    const patientId = req.params.id;

    // Check active link
    const linkCheck = await db.query(
      `SELECT id FROM doctor_patient_links
       WHERE doctor_id = $1 AND patient_id = $2 AND status = 'active'`,
      [doctorId, patientId]
    );
    if (linkCheck.rows.length === 0) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'No active link to this patient.' }
      });
    }

    // Get patient info
    const patientResult = await db.query(
      `SELECT p.id, p.full_name,
              (SELECT last_synced_at FROM health_sources WHERE patient_id = p.id ORDER BY last_synced_at DESC NULLS LAST LIMIT 1) AS last_synced_at
       FROM patients p WHERE p.id = $1`,
      [patientId]
    );
    if (patientResult.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Patient not found.' }
      });
    }

    // Get aggregated metrics (last 30 days)
    const metricsResult = await db.query(
      `SELECT metric_type,
              ROUND(AVG(value)::numeric, 1) AS avg_value,
              MIN(value) AS min_value,
              MAX(value) AS max_value,
              unit
       FROM health_records
       WHERE patient_id = $1 AND recorded_at >= now() - interval '30 days'
       GROUP BY metric_type, unit`,
      [patientId]
    );

    // Apply consent filter
    const filteredMetrics = await filterByConsent(patientId, metricsResult.rows);

    res.status(200).json({
      patient: patientResult.rows[0],
      metrics: filteredMetrics,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /doctors/me/alerts — AI-generated alerts for linked patients
 */
exports.getAlerts = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT ar.id, ar.patient_id, p.full_name AS patient_name,
              (ar.data->>'metric_type') AS metric_type,
              ar.summary, ar.generated_at
       FROM ai_reports ar
       JOIN doctor_patient_links dpl ON ar.patient_id = dpl.patient_id
       JOIN patients p ON ar.patient_id = p.id
       WHERE dpl.doctor_id = $1 AND dpl.status = 'active'
         AND ar.report_type IN ('anomaly', 'trend')
       ORDER BY ar.generated_at DESC`,
      [req.user.id]
    );
    res.status(200).json({ alerts: result.rows });
  } catch (error) {
    next(error);
  }
};
