const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notify } = require('../services/notificationService');
const {
  escapeRegex,
  parsePagination,
  parseSort,
  buildPaginationMeta,
} = require('../utils/queryHelpers');

const ALLOWED_SORT_FIELDS = ['name', 'email', 'role', 'isActive', 'createdAt'];

/**
 * GET /api/users/assignable
 * Admin & Manager: returns active team members for assignment dropdowns.
 * Admin may also pass ?role=manager to populate the Project Manager dropdown.
 */
const getAssignableUsers = asyncHandler(async (req, res) => {
  const requestedRole = req.query.role ? String(req.query.role).trim() : 'member';

  if (!['member', 'manager'].includes(requestedRole)) {
    throw new ApiError(400, 'role filter must be member or manager.');
  }

  if (requestedRole === 'manager' && req.user.role !== 'admin') {
    throw new ApiError(403, 'Only administrators can list project managers.');
  }

  const filter = { isActive: true, role: requestedRole };

  if (req.query.search && typeof req.query.search === 'string') {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select('name email role isActive')
    .sort({ name: 1 })
    .lean();

  res.status(200).json({
    success: true,
    data: { users },
  });
});

/**
 * GET /api/users
 * Admin only: paginated list of all users with optional search/role/status filters.
 */
const listUsers = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  if (req.query.role) {
    filter.role = req.query.role;
  }

  if (req.query.isActive === 'true') {
    filter.isActive = true;
  } else if (req.query.isActive === 'false') {
    filter.isActive = false;
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, ALLOWED_SORT_FIELDS, { createdAt: -1 });

  const [users, total] = await Promise.all([
    User.find(filter).sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      users,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

/**
 * GET /api/users/:id
 * Admin only: fetch a single user without passwordHash.
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.status(200).json({
    success: true,
    data: { user },
  });
});

/**
 * PATCH /api/users/:id/role
 * Admin only: promote or demote a user account.
 */
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  if (req.user._id.toString() === req.params.id && role !== 'admin') {
    throw new ApiError(400, 'You cannot remove your own admin role.');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  await notify({
    recipient: user._id,
    actor: req.user._id,
    type: 'user_role_changed',
    message: `Your role was changed to ${role} by ${req.user.name}.`,
  });

  res.status(200).json({
    success: true,
    data: { user },
  });
});

/**
 * PATCH /api/users/:id/status
 * Admin only: activate or deactivate a user account.
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;

  if (req.user._id.toString() === req.params.id && !isActive) {
    throw new ApiError(400, 'You cannot deactivate your own account.');
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  res.status(200).json({
    success: true,
    data: { user },
  });
});

module.exports = {
  getAssignableUsers,
  listUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
};
