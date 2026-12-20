const { body, param, query } = require('express-validator');
const { PROJECT_STATUSES } = require('../models/Project');

const projectIdValidator = [
  param('id').isMongoId().withMessage('Invalid project ID.'),
];

const listProjectsValidator = [
  query('search').optional().isString().trim().isLength({ max: 120 }),
  query('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage('Status must be active, on-hold, or completed.'),
  query('sort').optional().isString().trim(),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

const createProjectValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Project name is required.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Project name must be between 2 and 120 characters.'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters.'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage('Status must be active, on-hold, or completed.'),
  body('dueDate')
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date.')
    .toDate(),
  body('owner')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Owner must be a valid MongoDB ID.'),
  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs.'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member ID must be a valid MongoDB ID.'),
];

const updateProjectValidator = [
  ...projectIdValidator,
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Project name cannot be empty.')
    .isLength({ min: 2, max: 120 })
    .withMessage('Project name must be between 2 and 120 characters.'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description cannot exceed 2000 characters.'),
  body('status')
    .optional()
    .isIn(PROJECT_STATUSES)
    .withMessage('Status must be active, on-hold, or completed.'),
  body('dueDate')
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date.')
    .toDate(),
  body('owner')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Owner must be a valid MongoDB ID.'),
  body('members')
    .optional()
    .isArray()
    .withMessage('Members must be an array of user IDs.'),
  body('members.*')
    .optional()
    .isMongoId()
    .withMessage('Each member ID must be a valid MongoDB ID.'),
];

const addMemberValidator = [
  ...projectIdValidator,
  body('userId')
    .notEmpty()
    .withMessage('userId is required.')
    .isMongoId()
    .withMessage('userId must be a valid MongoDB ID.'),
];

const removeMemberValidator = [
  ...projectIdValidator,
  param('userId').isMongoId().withMessage('Invalid member user ID.'),
];

module.exports = {
  projectIdValidator,
  listProjectsValidator,
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  removeMemberValidator,
};
