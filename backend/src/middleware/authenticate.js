const jwt = require('jsonwebtoken');
const { jwt: jwtConfig } = require('../../config/env');

/**
 * Verifies the JWT access token from the Authorization header.
 * Attaches `req.user = { id, role }` on success.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: { code: 'TOKEN_INVALID', message: 'Missing or invalid authorization header.' }
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, jwtConfig.secret);
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: { code: 'TOKEN_EXPIRED', message: 'Access token expired. Please refresh.' }
      });
    }
    return res.status(401).json({
      error: { code: 'TOKEN_INVALID', message: 'Invalid access token.' }
    });
  }
};

/**
 * Restricts access to specific roles.
 * Usage: router.get('/route', authenticate, requireRole('doctor'), handler)
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        error: { code: 'FORBIDDEN', message: 'You do not have permission to access this resource.' }
      });
    }
    next();
  };
};

module.exports = { authenticate, requireRole };
