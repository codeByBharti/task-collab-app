const { body, param, query } = require('express-validator');
const { USER_ROLES } = require('../models/User');

const userIdValidator = [
  param('id').isMongoId().withMessage('Invalid user ID.'),
];

const listUsersValidator = [
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('role')
    .optional()
    .isIn(USER_ROLES)
    .withMessage('Role filter must be admin, manager, or member.'),
  query('isActive')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('isActive filter must be true or false.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

const updateUserRoleValidator = [
  ...userIdValidator,
  body('role')
    .notEmpty()
    .withMessage('Role is required.')
    .isIn(USER_ROLES)
    .withMessage('Role must be admin, manager, or member.'),
];

const updateUserStatusValidator = [
  ...userIdValidator,
  body('isActive')
    .exists({ values: 'null' })
    .withMessage('isActive is required.')
    .isBoolean({ strict: true })
    .withMessage('isActive must be a boolean.'),
];

module.exports = {
  userIdValidator,
  listUsersValidator,
  updateUserRoleValidator,
  updateUserStatusValidator,
};
