const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  parsePagination,
  buildPaginationMeta,
} = require('../utils/queryHelpers');

const NOTIFICATION_POPULATE = [
  { path: 'actor', select: 'name email role' },
  { path: 'project', select: 'name' },
  { path: 'task', select: 'title status' },
];

/**
 * GET /api/notifications
 * Returns paginated notifications belonging strictly to the authenticated user.
 */
const listNotifications = asyncHandler(async (req, res) => {
  const filter = { recipient: req.user._id };

  if (req.query.unread === 'true') {
    filter.isRead = false;
  }

  const { page, limit, skip } = parsePagination(req.query, 10, 50);

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter)
      .populate(NOTIFICATION_POPULATE)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      notifications,
      unreadCount,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

/**
 * GET /api/notifications/unread-count
 * Returns the authenticated user's unread notification count.
 */
const getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: { count },
  });
});

/**
 * PATCH /api/notifications/:id/read
 * Marks a single notification owned by the current user as read.
 * Returns 404 when missing or owned by another user.
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { $set: { isRead: true } },
    { returnDocument: 'after' }
  ).populate(NOTIFICATION_POPULATE);

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: { notification, unreadCount },
  });
});

/**
 * PATCH /api/notifications/read-all
 * Marks all unread notifications belonging to the current user as read.
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    data: {
      modifiedCount: result.modifiedCount,
      unreadCount: 0,
    },
  });
});

/**
 * DELETE /api/notifications/:id
 * Deletes a single notification owned by the current user.
 * Returns 404 when missing or owned by another user.
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const deleted = await Notification.findOneAndDelete({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!deleted) {
    throw new ApiError(404, 'Notification not found.');
  }

  const unreadCount = await Notification.countDocuments({
    recipient: req.user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    data: {
      message: 'Notification deleted.',
      unreadCount,
    },
  });
});

module.exports = {
  listNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  deleteNotification,
};
