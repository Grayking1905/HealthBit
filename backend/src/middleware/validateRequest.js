const { z } = require('zod');

const validateRequest = (schema) => async (req, res, next) => {
  try {
    if (schema.body) req.body = await schema.body.parseAsync(req.body);
    if (schema.query) req.query = await schema.query.parseAsync(req.query);
    if (schema.params) req.params = await schema.params.parseAsync(req.params);
    return next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'One or more fields are invalid.',
          details: error.errors.map((err) => ({
            field: err.path.join('.'),
            issue: err.message,
          })),
        }
      });
    }
    return next(error);
  }
};

module.exports = validateRequest;
