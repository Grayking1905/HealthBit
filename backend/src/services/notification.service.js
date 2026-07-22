const db = require('../db/pool');

/**
 * GET /notifications
 */
exports.getNotifications = async (req, res, next) => {
  try {
    const { unread_only } = req.query;
    let query = `SELECT id, type, title, body, related_metric_type, is_read, created_at
                 FROM notifications
                 WHERE recipient_id = $1 AND recipient_type = $2`;
    const params = [req.user.id, req.user.role];

    if (unread_only === 'true') {
      query += ` AND is_read = false`;
    }

    query += ` ORDER BY created_at DESC`;

    const result = await db.query(query, params);
    res.status(200).json({ notifications: result.rows });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /notifications/:id/read
 */
exports.markAsRead = async (req, res, next) => {
  try {
    const result = await db.query(
      `UPDATE notifications SET is_read = true
       WHERE id = $1 AND recipient_id = $2
       RETURNING id, is_read`,
      [req.params.id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: { code: 'NOT_FOUND', message: 'Notification not found.' }
      });
    }

    res.status(200).json(result.rows[0]);
  } catch (error) {
    next(error);
  }
};
