const { ZodError } = require('zod');

function validate(schemas) {
  return (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.params) {
        const parsed = schemas.params.parse(req.params);
        Object.assign(req.params, parsed);
      }
      next();
    } catch (err) {
      if (!(err instanceof ZodError)) {
        next(err);
        return;
      }

      const errors = err.issues.map((issue) => ({
        field: issue.path.join('.') || 'request',
        message: issue.message
      }));

      res.status(400).json({
        message: 'Validation failed',
        errors
      });
    }
  };
}

module.exports = validate;
