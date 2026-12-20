const mongoose = require('mongoose');

const NOTIFICATION_TYPES = [
  'task_assigned',
  'task_unassigned',
  'task_updated',
  'task_deleted',
  'task_status_changed',
  'project_member_added',
  'project_member_removed',
  'project_owner_assigned',
  'user_registered',
  'user_role_changed',
];

const SIXTY_DAYS_SECONDS = 60 * 60 * 24 * 60;

function sanitizeNotification(_doc, ret) {
  delete ret.__v;
  return ret;
}

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Notification recipient is required.'],
      index: true,
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: 'Invalid notification type.',
      },
      required: [true, 'Notification type is required.'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required.'],
      trim: true,
      maxlength: [500, 'Notification message cannot exceed 500 characters.'],
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      default: null,
    },
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Task',
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: false,
    toJSON: { transform: sanitizeNotification },
    toObject: { transform: sanitizeNotification },
  }
);

// Fast unread/inbox queries scoped per recipient.
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
// Automatically remove notifications older than 60 days.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: SIXTY_DAYS_SECONDS });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
