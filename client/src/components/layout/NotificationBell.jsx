import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  FolderKanban,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useToast } from '../../hooks/useToast';
import { ROLES } from '../../utils/constants';
import { getErrorMessage } from '../../utils/error';
import { formatRelativeTime } from '../../utils/formatters';
import Spinner from '../common/Spinner';

export function getNotificationMeta(type) {
  switch (type) {
    case 'task_assigned':
      return { icon: ClipboardList, bg: 'bg-blue-50', color: 'text-blue-600' };
    case 'task_unassigned':
      return { icon: UserMinus, bg: 'bg-slate-100', color: 'text-slate-600' };
    case 'task_updated':
      return { icon: ClipboardList, bg: 'bg-amber-50', color: 'text-amber-600' };
    case 'task_deleted':
      return { icon: Trash2, bg: 'bg-rose-50', color: 'text-rose-600' };
    case 'task_status_changed':
      return { icon: CheckCircle2, bg: 'bg-emerald-50', color: 'text-emerald-600' };
    case 'project_member_added':
      return { icon: UserPlus, bg: 'bg-blue-50', color: 'text-blue-600' };
    case 'project_member_removed':
      return { icon: UserMinus, bg: 'bg-rose-50', color: 'text-rose-600' };
    case 'project_owner_assigned':
      return { icon: FolderKanban, bg: 'bg-blue-50', color: 'text-blue-700' };
    case 'user_registered':
      return { icon: UserPlus, bg: 'bg-emerald-50', color: 'text-emerald-600' };
    case 'user_role_changed':
      return { icon: ShieldCheck, bg: 'bg-amber-50', color: 'text-amber-600' };
    default:
      return { icon: Bell, bg: 'bg-slate-100', color: 'text-slate-600' };
  }
}

export function getNotificationTarget(notification, userRole) {
  if (notification.type === 'user_registered' || notification.type === 'user_role_changed') {
    return userRole === ROLES.ADMIN ? '/users' : '/dashboard';
  }
  if (notification.type === 'project_member_removed' && userRole === ROLES.MEMBER) {
    return '/projects';
  }
  const projectId = notification.project?._id || notification.project;
  if (projectId) {
    return `/projects/${projectId}`;
  }
  if (notification.task) {
    return '/tasks';
  }
  return '/notifications';
}

export default function NotificationBell() {
  const { user } = useAuth();
  const {
    unreadCount,
    recentNotifications,
    loadingRecent,
    fetchRecent,
    markAsRead,
    markAllAsRead,
  } = useNotifications();
  const toast = useToast();
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const containerRef = useRef(null);

  const badgeText = unreadCount > 9 ? '9+' : String(unreadCount);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleToggle = () => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);
    if (nextOpen) {
      fetchRecent().catch(() => {});
    }
  };

  const handleItemClick = async (notification) => {
    try {
      if (!notification.isRead) {
        await markAsRead(notification._id);
      }
    } catch {
      // Proceed to navigate even if marking read fails transiently.
    }
    setIsOpen(false);
    navigate(getNotificationTarget(notification, user?.role));
  };

  const handleMarkAll = async () => {
    if (unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not mark notifications as read.'));
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-700 transition-colors hover:bg-blue-100 hover:text-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        <span
          aria-live="polite"
          className={
            unreadCount > 0
              ? 'absolute -right-1.5 -top-1.5 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white'
              : 'sr-only'
          }
        >
          {unreadCount > 0 ? badgeText : 'No unread notifications'}
        </span>
      </button>

      {isOpen && (
        <div
          role="menu"
          className="fixed inset-x-3 top-16 z-50 flex max-h-[75vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 sm:max-h-[32rem] animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-semibold text-[#0b1f4b]">
                Notifications
              </h2>
              <p className="text-xs text-slate-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                disabled={markingAll}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 disabled:opacity-50"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loadingRecent ? (
              <div className="py-10">
                <Spinner size="sm" label="Loading notifications..." />
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                <p className="text-sm font-medium text-slate-700">No notifications yet</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Updates about your projects and tasks will appear here.
                </p>
              </div>
            ) : (
              recentNotifications.map((item) => {
                const { icon: Icon, bg, color } = getNotificationMeta(item.type);
                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${
                      !item.isRead ? 'bg-blue-50/60' : 'bg-white'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${bg} ${color}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm leading-snug ${
                          !item.isRead
                            ? 'font-semibold text-slate-900'
                            : 'font-normal text-slate-700'
                        }`}
                      >
                        {item.message}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {formatRelativeTime(item.createdAt)}
                      </p>
                    </div>
                    {!item.isRead && (
                      <span
                        className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600"
                        aria-label="Unread"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setIsOpen(false)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              View all notifications →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
