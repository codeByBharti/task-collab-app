const Notification = require('../models/Notification');
const User = require('../models/User');

function toIdString(value) {
  if (!value) return null;
  if (typeof value === 'string') return value;
  if (value._id) return value._id.toString();
  return value.toString();
}

/**
 * Safely creates one or more notifications.
 * Rules:
 * - Never notifies the actor about their own action.
 * - Deduplicates recipient IDs.
 * - Never throws: notification failures must never break the main request.
 */
async function notify({
  recipients,
  recipient,
  actor = null,
  type,
  message,
  project = null,
  task = null,
}) {
  try {
    const rawList = Array.isArray(recipients)
      ? recipients
      : recipient
      ? [recipient]
      : [];

    const actorId = toIdString(actor);
    const uniqueRecipientIds = [
      ...new Set(
        rawList
          .map(toIdString)
          .filter((id) => Boolean(id) && id !== actorId)
      ),
    ];

    if (uniqueRecipientIds.length === 0 || !type || !message) {
      return [];
    }

    const docs = uniqueRecipientIds.map((recipientId) => ({
      recipient: recipientId,
      actor: actorId || null,
      type,
      message: String(message).slice(0, 500),
      project: toIdString(project),
      task: toIdString(task),
      isRead: false,
      createdAt: new Date(),
    }));

    return await Notification.insertMany(docs, { ordered: false });
  } catch (err) {
    console.error('[NotificationService] Failed to create notification:', err.message);
    return [];
  }
}

/**
 * Helper to notify all active administrators (e.g., on new user registration).
 */
async function notifyAdmins({ actor = null, type, message, project = null, task = null }) {
  try {
    const admins = await User.find({ role: 'admin', isActive: true })
      .select('_id')
      .lean();
    if (admins.length === 0) return [];
    return await notify({
      recipients: admins.map((a) => a._id),
      actor,
      type,
      message,
      project,
      task,
    });
  } catch (err) {
    console.error('[NotificationService] Failed to notify admins:', err.message);
    return [];
  }
}

module.exports = { notify, notifyAdmins };
