const express = require('express');
const notificationController = require('../controllers/notification.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  notificationIdValidator,
  listNotificationsValidator,
} = require('../validators/notification.validator');

const router = express.Router();

// All notification routes require an authenticated active user.
router.use(authenticate);

// Static routes before /:id so Express doesn't treat them as ObjectIds.
router.get('/unread-count', notificationController.getUnreadCount);
router.patch('/read-all', notificationController.markAllAsRead);

router.get(
  '/',
  listNotificationsValidator,
  validate,
  notificationController.listNotifications
);

router.patch(
  '/:id/read',
  notificationIdValidator,
  validate,
  notificationController.markAsRead
);

router.delete(
  '/:id',
  notificationIdValidator,
  validate,
  notificationController.deleteNotification
);

module.exports = router;
