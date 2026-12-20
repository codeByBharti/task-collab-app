import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  deleteNotification as deleteNotificationApi,
  getUnreadCount as getUnreadCountApi,
  listNotifications as listNotificationsApi,
  markAllNotificationsRead as markAllReadApi,
  markNotificationRead as markReadApi,
} from '../api/notifications.api';
import { useAuth } from '../hooks/useAuth';

export const NotificationContext = createContext(null);

const POLL_INTERVAL_MS = 30000;

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState([]);
  const [loadingRecent, setLoadingRecent] = useState(false);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await getUnreadCountApi();
      setUnreadCount(data.count ?? 0);
    } catch {
      // Silent background poll failure; UI keeps previous count.
    }
  }, [isAuthenticated]);

  const fetchRecent = useCallback(async () => {
    if (!isAuthenticated) {
      setRecentNotifications([]);
      return [];
    }
    setLoadingRecent(true);
    try {
      const data = await listNotificationsApi({ page: 1, limit: 10 });
      setRecentNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount ?? 0);
      return data.notifications || [];
    } finally {
      setLoadingRecent(false);
    }
  }, [isAuthenticated]);

  const markAsRead = useCallback(async (id) => {
    const data = await markReadApi(id);
    setUnreadCount(data.unreadCount ?? 0);
    setRecentNotifications((prev) =>
      prev.map((item) => (item._id === id ? { ...item, isRead: true } : item))
    );
    return data;
  }, []);

  const markAllAsRead = useCallback(async () => {
    const data = await markAllReadApi();
    setUnreadCount(0);
    setRecentNotifications((prev) =>
      prev.map((item) => ({ ...item, isRead: true }))
    );
    return data;
  }, []);

  const removeNotification = useCallback(async (id) => {
    const data = await deleteNotificationApi(id);
    setUnreadCount(data.unreadCount ?? 0);
    setRecentNotifications((prev) => prev.filter((item) => item._id !== id));
    return data;
  }, []);

  // Poll unread count every 30s while authenticated and tab is visible.
  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      setRecentNotifications([]);
      return undefined;
    }

    fetchUnreadCount();

    const intervalId = window.setInterval(() => {
      if (!document.hidden) {
        fetchUnreadCount();
      }
    }, POLL_INTERVAL_MS);

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchUnreadCount();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated, fetchUnreadCount]);

  const value = useMemo(
    () => ({
      unreadCount,
      recentNotifications,
      loadingRecent,
      fetchUnreadCount,
      fetchRecent,
      markAsRead,
      markAllAsRead,
      removeNotification,
      setUnreadCount,
    }),
    [
      unreadCount,
      recentNotifications,
      loadingRecent,
      fetchUnreadCount,
      fetchRecent,
      markAsRead,
      markAllAsRead,
      removeNotification,
    ]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}
