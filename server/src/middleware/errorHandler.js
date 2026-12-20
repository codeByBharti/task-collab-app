const ApiError = require('../utils/ApiError');
const env = require('../config/env');

/**
 * Handles requests that do not match any defined route.
 */
function notFound(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Normalizes known error types into safe, consistent JSON responses
 * without leaking stack traces, secrets, or raw database internals.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let statusCode = 500;
  let message = 'Internal server error.';
  let details = null;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed.';
    details = Object.values(err.errors).map((fieldErr) => ({
      field: fieldErr.path,
      message: fieldErr.message,
    }));
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier format for field "${err.path}".`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyPattern || err.keyValue || {})[0];
    message = duplicateField
      ? `A record with that ${duplicateField} already exists.`
      : 'Duplicate resource conflict.';
  } else if (
    err.name === 'JsonWebTokenError' ||
    err.name === 'TokenExpiredError'
  ) {
    statusCode = 401;
    message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired.'
        : 'Invalid authentication token.';
  } else if (
    err instanceof SyntaxError &&
    err.status === 400 &&
    'body' in err
  ) {
    statusCode = 400;
    message = 'Malformed JSON payload.';
  }

  if (statusCode === 500 && !env.isTest) {
    console.error('[Error]', err.message);
  }

  const payload = {
    success: false,
    error: {
      code: statusCode,
      message,
    },
  };

  if (details && details.length > 0) {
    payload.error.details = details;
  }

  res.status(statusCode).json(payload);
}

module.exports = { notFound, errorHandler };
