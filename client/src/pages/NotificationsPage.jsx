import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2 } from 'lucide-react';
import { listNotifications } from '../api/notifications.api';
import {
  Button,
  EmptyState,
  ErrorMessage,
  Pagination,
  Spinner,
} from '../components/common';
import {
  getNotificationMeta,
  getNotificationTarget,
} from '../components/layout/NotificationBell';
import { useAuth } from '../hooks/useAuth';
import { useNotifications } from '../hooks/useNotifications';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/error';
import { formatRelativeTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { user } = useAuth();
  const {
    unreadCount,
    markAsRead,
    markAllAsRead,
    removeNotification,
    setUnreadCount,
  } = useNotifications();
  const toast = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (filter === 'unread') params.unread = 'true';
      const data = await listNotifications(params);
      setNotifications(data.notifications || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
      if (typeof data.unreadCount === 'number') {
        setUnreadCount(data.unreadCount);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications.'));
    } finally {
      setLoading(false);
    }
  }, [page, filter, setUnreadCount]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (notification) => {
    setBusyId(notification._id);
    try {
      await markAsRead(notification._id);
      if (filter === 'unread') {
        setNotifications((prev) => prev.filter((item) => item._id !== notification._id));
      } else {
        setNotifications((prev) =>
          prev.map((item) =>
            item._id === notification._id ? { ...item, isRead: true } : item
          )
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not mark notification as read.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleOpen = async (notification) => {
    if (!notification.isRead) {
      try {
        await markAsRead(notification._id);
      } catch {
        // Still navigate to the related page.
      }
    }
    navigate(getNotificationTarget(notification, user?.role));
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
      if (filter === 'unread') {
        setNotifications([]);
      } else {
        setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
      }
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not mark all notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notificationId) => {
    setBusyId(notificationId);
    try {
      await removeNotification(notificationId);
      setNotifications((prev) => prev.filter((item) => item._id !== notificationId));
      toast.success('Notification deleted.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not delete notification.'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0b1f4b]">Notifications</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Stay up to date with project, membership, and task activity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
            {['all', 'unread'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setFilter(mode);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  filter === mode
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <Button
              variant="secondary"
              size="sm"
              loading={markingAll}
              onClick={handleMarkAll}
            >
              <CheckCheck className="h-4 w-4" />
              Mark all read
            </Button>
          )}
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadNotifications} />}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white py-16 shadow-sm">
          <Spinner size="lg" label="Loading notifications..." />
        </div>
      ) : notifications.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <EmptyState
            icon={Bell}
            title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
            description={
              filter === 'unread'
                ? "You're all caught up!"
                : 'Notifications about assignments, status updates, and role changes will appear here.'
            }
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm divide-y divide-slate-100">
          {notifications.map((item) => {
            const { icon: Icon, bg, color } = getNotificationMeta(item.type);
            const isBusy = busyId === item._id;

            return (
              <div
                key={item._id}
                className={`flex flex-col gap-3 px-4 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:px-5 ${
                  !item.isRead ? 'bg-blue-50/50' : 'bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpen(item)}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left"
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${bg} ${color}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        className={`text-sm ${
                          !item.isRead
                            ? 'font-semibold text-slate-900'
                            : 'font-normal text-slate-700'
                        }`}
                      >
                        {item.message}
                      </p>
                      {!item.isRead && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatRelativeTime(item.createdAt)}
                      {item.project?.name ? ` · ${item.project.name}` : ''}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-1.5 self-end sm:self-center">
                  {!item.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => handleMarkRead(item)}
                      aria-label="Mark as read"
                    >
                      <Check className="h-4 w-4" />
                      <span className="hidden md:inline">Mark read</span>
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={isBusy}
                    onClick={() => handleDelete(item._id)}
                    aria-label="Delete notification"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />
    </div>
  );
}
