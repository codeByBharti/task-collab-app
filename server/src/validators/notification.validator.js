const { param, query } = require('express-validator');

const notificationIdValidator = [
  param('id').isMongoId().withMessage('Invalid notification ID.'),
];

const listNotificationsValidator = [
  query('unread')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('unread filter must be true or false.'),
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
];

module.exports = {
  notificationIdValidator,
  listNotificationsValidator,
};
