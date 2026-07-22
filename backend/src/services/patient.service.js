const db = require('../db/pool');

/**
 * GET /patients/me
 */
exports.getProfile = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT id, email, full_name, date_of_birth, units_preference, created_at
       FROM patients WHERE id = $1`,
      [req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Patient not found.' }
      });
    }
    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /patients/me
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const { full_name, units_preference } = req.body;

    const result = await db.query(
      `UPDATE patients
       SET full_name = COALESCE($1, full_name),
           units_preference = COALESCE($2, units_preference),
           updated_at = now()
       WHERE id = $3
       RETURNING id, email, full_name, date_of_birth, units_preference, created_at`,
      [full_name, units_preference, req.user.id]
    );

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};

/**
 * POST /patients/me/export
 */
exports.exportData = async (req, res, next) => {
  try {
    // In production, this would queue an async export job.
    // For now, return a 202 with a placeholder export_id.
    const { v4: uuidv4 } = require('uuid');
    res.status(202).json({
      message: "Export requested. You'll receive a download link by email shortly.",
      export_id: uuidv4 ? uuidv4() : 'export-placeholder',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /patients/me
 */
exports.deleteAccount = async (req, res, next) => {
  try {
    const { confirm } = req.body;
    if (!confirm) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Must confirm deletion with { "confirm": true }.' }
      });
    }

    await db.query('DELETE FROM patients WHERE id = $1', [req.user.id]);
    res.status(200).json({ message: 'Account deleted.' });
  } catch (error) {
    next(error);
  }
};
