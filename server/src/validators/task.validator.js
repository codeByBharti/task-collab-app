const { body, param, query } = require('express-validator');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');

const taskIdValidator = [
  param('id').isMongoId().withMessage('Invalid task ID.'),
];

const listTasksValidator = [
  query('search').optional().isString().trim().isLength({ max: 150 }),
  query('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Status must be todo, in-progress, or completed.'),
  query('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
  query('project')
    .optional()
    .isMongoId()
    .withMessage('project filter must be a valid MongoDB ID.'),
  query('assignee')
    .optional()
    .isMongoId()
    .withMessage('assignee filter must be a valid MongoDB ID.'),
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

const createTaskValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Task title is required.')
    .isLength({ min: 2, max: 150 })
    .withMessage('Task title must be between 2 and 150 characters.'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters.'),
  body('project')
    .notEmpty()
    .withMessage('Project ID is required.')
    .isMongoId()
    .withMessage('Project must be a valid MongoDB ID.'),
  body('assignee')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assignee must be a valid MongoDB ID.'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Status must be todo, in-progress, or completed.'),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
  body('dueDate')
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date.')
    .toDate(),
];

const updateTaskValidator = [
  ...taskIdValidator,
  body('title')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Task title cannot be empty.')
    .isLength({ min: 2, max: 150 })
    .withMessage('Task title must be between 2 and 150 characters.'),
  body('description')
    .optional()
    .isString()
    .trim()
    .isLength({ max: 3000 })
    .withMessage('Description cannot exceed 3000 characters.'),
  body('project')
    .optional()
    .isMongoId()
    .withMessage('Project must be a valid MongoDB ID.'),
  body('assignee')
    .optional({ values: 'null' })
    .isMongoId()
    .withMessage('Assignee must be a valid MongoDB ID.'),
  body('status')
    .optional()
    .isIn(TASK_STATUSES)
    .withMessage('Status must be todo, in-progress, or completed.'),
  body('priority')
    .optional()
    .isIn(TASK_PRIORITIES)
    .withMessage('Priority must be low, medium, or high.'),
  body('dueDate')
    .optional({ values: 'null' })
    .isISO8601()
    .withMessage('Due date must be a valid ISO date.')
    .toDate(),
];

const updateTaskStatusValidator = [
  ...taskIdValidator,
  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(TASK_STATUSES)
    .withMessage('Status must be todo, in-progress, or completed.'),
];

module.exports = {
  taskIdValidator,
  listTasksValidator,
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
};
