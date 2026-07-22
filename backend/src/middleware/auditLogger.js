const db = require('../db/pool');

const auditLogger = (action, resourceType) => {
  return async (req, res, next) => {
    // Intercept the response to log after successful completion
    const originalSend = res.send;
    res.send = function (body) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const actorId = req.user ? req.user.id : null;
        const actorType = req.user ? req.user.role : 'system';
        const resourceId = req.params.id || null;
        
        // Asynchronously log to the database
        db.query(
          `INSERT INTO audit_log (actor_id, actor_type, action, resource_type, resource_id) 
           VALUES ($1, $2, $3, $4, $5)`,
          [actorId, actorType, action, resourceType, resourceId]
        ).catch(err => console.error('Audit log failed:', err));
      }
      originalSend.call(this, body);
    };
    next();
  };
};

module.exports = auditLogger;
