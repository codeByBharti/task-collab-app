const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token');

/**
 * Verifies the Bearer JWT, loads the current user from MongoDB,
 * and blocks missing, deleted, or deactivated accounts.
 */
const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication token is required.');
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, 'Authentication token is required.');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired.'
        : 'Invalid authentication token.';
    throw new ApiError(401, message);
  }

  if (!decoded || !decoded.sub) {
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(decoded.sub);
  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Contact an administrator.'
    );
  }

  req.user = user;
  next();
});

module.exports = { authenticate };
