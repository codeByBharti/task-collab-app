const jwt = require('jsonwebtoken');
const env = require('../config/env');

function getJwtSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not set. Define it in your .env file.');
  }
  return env.jwtSecret;
}

/**
 * Signs a JWT containing the minimal user identity payload.
 */
function signToken(payload) {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: env.jwtExpiresIn,
  });
}

/**
 * Verifies a JWT and returns its decoded payload.
 */
function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = { signToken, verifyToken };
