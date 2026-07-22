const db = require('../db/pool');

/**
 * GET /doctor-links — list patient's linked doctors
 */
exports.getLinks = async (req, res, next) => {
  try {
    const result = await db.query(
      `SELECT dpl.id, dpl.status, dpl.linked_at,
              json_build_object('id', d.id, 'full_name', d.full_name) AS doctor
       FROM doctor_patient_links dpl
       JOIN doctors d ON dpl.doctor_id = d.id
       WHERE dpl.patient_id = $1 AND dpl.status = 'active'`,
      [req.user.id]
    );
    res.status(200).json({ links: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /doctor-links/:id — revoke a doctor's access
 */
exports.revokeLink = async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE doctor_patient_links SET status = 'revoked'
       WHERE id = $1 AND patient_id = $2 AND status = 'active'
       RETURNING id`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Link not found.' }
      });
    }

    res.status(200).json({ message: 'Doctor access revoked.' });
  } catch (error) {
    next(error);
  }
};
