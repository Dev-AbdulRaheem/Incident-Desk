function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err.type === 'entity.parse.failed') {
    res.status(400).json({
      message: 'Invalid JSON body',
      errors: []
    });
    return;
  }

  if (err.name === 'CastError') {
    res.status(400).json({
      message: 'Invalid id',
      errors: [{ field: err.path || 'id', message: 'Invalid id' }]
    });
    return;
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message
    }));
    res.status(400).json({
      message: 'Validation failed',
      errors
    });
    return;
  }

  if (err.code === 11000) {
    res.status(409).json({
      message: 'Duplicate value',
      errors: []
    });
    return;
  }

  const status = Number.isInteger(err.status) ? err.status : 500;
  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  res.status(status).json({
    message: status >= 500 ? 'Internal server error' : err.message,
    errors: Array.isArray(err.errors) ? err.errors : []
  });
}

module.exports = errorHandler;
