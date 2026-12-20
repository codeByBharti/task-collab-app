const bcrypt = require('bcryptjs');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const { notifyAdmins } = require('../services/notificationService');

const BCRYPT_SALT_ROUNDS = 12;

/**
 * POST /api/auth/register
 * Public registration always creates a user with role "member".
 * Any role or isActive value sent by the client is intentionally ignored.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
    role: 'member',
    isActive: true,
  });

  const token = signToken({
    sub: user._id.toString(),
    role: user.role,
  });

  await notifyAdmins({
    actor: user._id,
    type: 'user_registered',
    message: `New user registered: ${user.name} (${user.email})`,
  });

  res.status(201).json({
    success: true,
    data: {
      token,
      user,
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates active users and returns a signed JWT plus safe user data.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select(
    '+passwordHash'
  );

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const passwordMatches = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatches) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'Your account has been deactivated. Contact an administrator.'
    );
  }

  const token = signToken({
    sub: user._id.toString(),
    role: user.role,
  });

  res.status(200).json({
    success: true,
    data: {
      token,
      user,
    },
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile attached by `authenticate`.
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

module.exports = { register, login, getMe };
