/**
 * Centralized error handler middleware
 * Source: docs/prd.md §5.10.7, docs/api.md §1
 */
const errorHandler = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, err.message);

  // Postgres unique violation (duplicate key)
  if (err.code === '23505') {
    return res.status(409).json({
      error: {
        code: 'DUPLICATE_RESOURCE',
        message: 'A resource with this identifier already exists.',
      }
    });
  }

  // Postgres foreign key violation
  if (err.code === '23503') {
    return res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: 'A referenced resource does not exist.',
      }
    });
  }

  // Postgres check constraint violation
  if (err.code === '23514') {
    return res.status(422).json({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Value violates a constraint.',
      }
    });
  }

  // Default: 500 Internal Server Error
  res.status(err.status || 500).json({
    error: {
      code: err.errorCode || 'INTERNAL_ERROR',
      message: err.message || 'Unexpected server failure.',
    }
  });
};

module.exports = errorHandler;
