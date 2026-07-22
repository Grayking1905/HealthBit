const db = require('../db/pool');

/**
 * GET /appointments — list appointments for the caller (patient or doctor)
 */
exports.getAppointments = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role = req.user.role;

    const column = role === 'doctor' ? 'doctor_id' : 'patient_id';
    const result = await db.query(
      `SELECT id, patient_id, doctor_id, scheduled_at, status, notes, created_at
       FROM appointments
       WHERE ${column} = $1
       ORDER BY scheduled_at DESC`,
      [userId]
    );
    res.status(200).json({ appointments: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /appointments — create a new appointment (doctor only)
 */
exports.createAppointment = async (req, res, next) => {
  try {
    const { patient_id, scheduled_at, notes } = req.body;
    const doctorId = req.user.id;

    // Check active link
    const linkCheck = await db.query(
      `SELECT id FROM doctor_patient_links
       WHERE doctor_id = $1 AND patient_id = $2 AND status = 'active'`,
      [doctorId, patient_id]
    );
    if (linkCheck.rows.length === 0) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'No active link to this patient.' }
      });
    }

    const result = await db.query(
      `INSERT INTO appointments (patient_id, doctor_id, scheduled_at, notes)
       VALUES ($1, $2, $3, $4)
       RETURNING id, patient_id, doctor_id, scheduled_at, status, notes, created_at`,
      [patient_id, doctorId, scheduled_at, notes]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};
