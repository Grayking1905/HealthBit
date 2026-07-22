const db = require('../db/pool');

/**
 * POST /health/sources — register a new health source
 */
exports.registerSource = async (req, res, next) => {
  try {
    const { platform, provider_name } = req.body;
    const patientId = req.user.id;

    // Check for duplicate
    const existing = await db.query(
      `SELECT id FROM health_sources
       WHERE patient_id = $1 AND platform = $2 AND is_active = true`,
      [patientId, platform]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({
        error: { code: 'DUPLICATE_SOURCE', message: 'This health source is already connected.' }
      });
    }

    const result = await db.query(
      `INSERT INTO health_sources (patient_id, platform, provider_name)
       VALUES ($1, $2, $3)
       RETURNING id, platform, provider_name, connected_at, last_synced_at, is_active`,
      [patientId, platform, provider_name]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * GET /health/sources — list patient's connected sources
 */
exports.listSources = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT id, platform, provider_name, connected_at, last_synced_at, is_active
       FROM health_sources
       WHERE patient_id = $1 AND is_active = true
       ORDER BY connected_at DESC`,
      [req.user.id]
    );

    res.status(200).json({ sources: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /health/sources/:id — disconnect a source
 */
exports.disconnectSource = async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE health_sources SET is_active = false
       WHERE id = $1 AND patient_id = $2
       RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Source not found or not owned by you.' }
      });
    }

    res.status(200).json({ message: 'Source disconnected.' });
  } catch (error) {
    next(error);
  }
};
