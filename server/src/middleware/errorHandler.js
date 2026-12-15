/**
 * Custom HTTP error with an explicit status code for API responses.
 */
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

/**
 * Global Express error-handling middleware.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Handle malformed JSON request bodies cleanly
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  // Handle PostgreSQL unique-constraint conflicts as a safety net
  if (err.code === '23505') {
    return res.status(409).json({ error: 'A conflicting record already exists.' });
  }

  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  return res.status(500).json({ error: 'Internal server error.' });
}

module.exports = {
  AppError,
  errorHandler,
};

