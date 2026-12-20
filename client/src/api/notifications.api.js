import api from './axios';

export async function listNotifications(params = {}) {
  const response = await api.get('/notifications', { params });
  return response.data.data; // { notifications, unreadCount, pagination }
}

export async function getUnreadCount() {
  const response = await api.get('/notifications/unread-count');
  return response.data.data; // { count }
}

export async function markNotificationRead(id) {
  const response = await api.patch(`/notifications/${id}/read`);
  return response.data.data; // { notification, unreadCount }
}

export async function markAllNotificationsRead() {
  const response = await api.patch('/notifications/read-all');
  return response.data.data; // { modifiedCount, unreadCount }
}

export async function deleteNotification(id) {
  const response = await api.delete(`/notifications/${id}`);
  return response.data.data; // { message, unreadCount }
}
