const express = require('express');
const userController = require('../controllers/user.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const {
  userIdValidator,
  listUsersValidator,
  updateUserRoleValidator,
  updateUserStatusValidator,
} = require('../validators/user.validator');

const router = express.Router();

// All user routes require a valid, active authenticated session.
router.use(authenticate);

// Placed before /:id so "assignable" is not matched as a MongoDB ObjectId.
router.get(
  '/assignable',
  authorize('admin', 'manager'),
  userController.getAssignableUsers
);

router.get(
  '/',
  authorize('admin'),
  listUsersValidator,
  validate,
  userController.listUsers
);

router.get(
  '/:id',
  authorize('admin'),
  userIdValidator,
  validate,
  userController.getUserById
);

router.patch(
  '/:id/role',
  authorize('admin'),
  updateUserRoleValidator,
  validate,
  userController.updateUserRole
);

router.patch(
  '/:id/status',
  authorize('admin'),
  updateUserStatusValidator,
  validate,
  userController.updateUserStatus
);

module.exports = router;
