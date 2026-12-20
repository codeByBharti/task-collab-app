const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

/**
 * Collects express-validator results and returns a consistent 400 ApiError
 * when any request field fails validation.
 */
function validate(req, _res, next) {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const details = result.array({ onlyFirstError: false }).map((err) => ({
      field: err.path || err.param || 'unknown',
      message: err.msg,
    }));
    return next(new ApiError(400, 'Validation failed.', details));
  }

  return next();
}

module.exports = { validate };
