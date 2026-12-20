import { useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { getInitials } from '../../utils/formatters';
import Badge from '../common/Badge';
import NotificationBell from './NotificationBell';

function getPageTitle(pathname) {
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/projects/')) return 'Project Details';
  if (pathname.startsWith('/projects')) return 'Projects';
  if (pathname.startsWith('/tasks')) return 'Tasks';
  if (pathname.startsWith('/notifications')) return 'Notifications';
  if (pathname.startsWith('/users') || pathname.startsWith('/admin/users')) return 'User Management';
  if (pathname.startsWith('/unauthorized')) return 'Not Authorized';
  return 'TaskCollab';
}

export default function Topbar({ onOpenMenu }) {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const title = getPageTitle(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-lg font-semibold text-[#0b1f4b] sm:text-xl">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <NotificationBell />
        {user?.role && (
          <Badge role={user.role} className="hidden sm:inline-flex" />
        )}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 ring-1 ring-blue-200">
            {getInitials(user?.name)}
          </div>
          <span className="hidden text-sm font-medium text-slate-700 md:inline">
            {user?.name}
          </span>
        </div>
      </div>
    </header>
  );
}
