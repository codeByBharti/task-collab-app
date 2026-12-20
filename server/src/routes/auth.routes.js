const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  registerValidator,
  loginValidator,
} = require('../validators/auth.validator');
const env = require('../config/env');

const router = express.Router();

// Rate-limit authentication endpoints to deter brute-force and abuse.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isProduction ? 20 : 100,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => env.isTest,
  handler: (_req, res) => {
    res.status(429).json({
      success: false,
      error: {
        code: 429,
        message: 'Too many authentication requests. Please try again later.',
      },
    });
  },
});

router.use(authLimiter);

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
