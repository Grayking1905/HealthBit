const db = require('../db/pool');

/**
 * GET /consents — list patient's consent settings
 */
exports.getConsents = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT metric_type, granted, granted_at
       FROM data_consents WHERE patient_id = $1`,
      [req.user.id]
    );
    res.status(200).json({ consents: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /consents — bulk upsert consent settings
 */
exports.updateConsents = async (req, res, next) => {
  try {
    const { consents } = req.body;
    const patientId = req.user.id;

    for (const consent of consents) {
      await db.query(
        `INSERT INTO data_consents (patient_id, metric_type, granted, granted_at)
         VALUES ($1, $2, $3, now())
         ON CONFLICT (patient_id, metric_type)
         DO UPDATE SET granted = $3, granted_at = now()`,
        [patientId, consent.metric_type, consent.granted]
      );
    }

    // Return updated state
    const result = await db.query(
      `SELECT metric_type, granted, granted_at
       FROM data_consents WHERE patient_id = $1`,
      [patientId]
    );
    res.status(200).json({ consents: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * Shared consent filter helper — used by all doctor-facing read paths
 * Returns only metrics the patient has granted. Unset metrics default to NOT granted.
 * Source: docs/issues.md §9
 */
exports.filterByConsent = async (patientId, metrics) => {
  const result = await db.query(
    'SELECT metric_type, granted FROM data_consents WHERE patient_id = $1',
    [patientId]
  );

  const consentMap = {};
  for (const row of result.rows) {
    consentMap[row.metric_type] = row.granted;
  }

  return metrics.map(m => {
    const shared = consentMap[m.metric_type] === true;
    if (shared) return { ...m, shared: true };
    return {
      metric_type: m.metric_type,
      shared: false,
      avg_value: null,
      min_value: null,
      max_value: null,
      unit: null,
    };
  });
};
