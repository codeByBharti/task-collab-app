import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FolderKanban,
  ListTodo,
} from 'lucide-react';
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { getDashboardStats } from '../api/dashboard.api';
import {
  Badge,
  EmptyState,
  ErrorMessage,
  Spinner,
  Table,
} from '../components/common';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../utils/error';
import { formatDate, isOverdue } from '../utils/formatters';

const ROLE_SUBTITLES = {
  admin: 'System-wide overview across all users, projects, and tasks.',
  manager: 'Live progress across projects you own and their team tasks.',
  member: 'Your assigned projects, active tasks, and upcoming deadlines.',
};

const CHART_COLORS = {
  open: '#60a5fa', // blue-400
  inProgress: '#f59e0b', // amber-500
  completed: '#10b981', // emerald-500
};

function StatCard({ label, value, icon: Icon, iconBg, iconColor, highlight = false }) {
  return (
    <div
      className={`rounded-xl border bg-white p-5 shadow-sm transition-colors ${
        highlight
          ? 'border-rose-200 ring-1 ring-rose-100'
          : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconBg} ${iconColor}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>
      <p
        className={`mt-3 text-2xl font-bold tracking-tight ${
          highlight ? 'text-rose-600' : 'text-slate-900'
        }`}
      >
        {value}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getDashboardStats();
      setStats(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load dashboard statistics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const chartData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Open (To Do)', value: stats.openTasks ?? 0, color: CHART_COLORS.open },
      { name: 'In Progress', value: stats.inProgressTasks ?? 0, color: CHART_COLORS.inProgress },
      { name: 'Completed', value: stats.completedTasks ?? 0, color: CHART_COLORS.completed },
    ].filter((item) => item.value > 0);
  }, [stats]);

  const totalTasks =
    (stats?.openTasks ?? 0) +
    (stats?.inProgressTasks ?? 0) +
    (stats?.completedTasks ?? 0);

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadStats} />;
  }

  const columns = [
    {
      key: 'title',
      header: 'Task',
      render: (task) => (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-900">{task.title}</span>
          {isOverdue(task.dueDate, task.status) && (
            <Badge variant="danger">Overdue</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'project',
      header: 'Project',
      render: (task) =>
        task.project?._id ? (
          <Link
            to={`/projects/${task.project._id}`}
            className="text-blue-600 hover:underline"
          >
            {task.project.name}
          </Link>
        ) : (
          '—'
        ),
    },
    {
      key: 'assignee',
      header: 'Assignee',
      render: (task) => task.assignee?.name || 'Unassigned',
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (task) => <Badge priority={task.priority} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (task) => <Badge status={task.status} />,
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (task) => (
        <span
          className={
            isOverdue(task.dueDate, task.status)
              ? 'font-medium text-rose-600'
              : 'text-slate-600'
          }
        >
          {formatDate(task.dueDate)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0b1f4b] sm:text-2xl">
            Welcome back, {user?.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {ROLE_SUBTITLES[user?.role] || 'Summary of your workspace activity.'}
          </p>
        </div>
        {user?.role && <Badge role={user.role} className="self-start sm:self-auto" />}
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard
          label="Total Projects"
          value={stats?.totalProjects ?? 0}
          icon={FolderKanban}
          iconBg="bg-blue-50"
          iconColor="text-blue-600"
        />
        <StatCard
          label="Open Tasks"
          value={stats?.openTasks ?? 0}
          icon={ListTodo}
          iconBg="bg-slate-100"
          iconColor="text-slate-600"
        />
        <StatCard
          label="In Progress"
          value={stats?.inProgressTasks ?? 0}
          icon={Clock}
          iconBg="bg-amber-50"
          iconColor="text-amber-600"
        />
        <StatCard
          label="Completed"
          value={stats?.completedTasks ?? 0}
          icon={CheckCircle2}
          iconBg="bg-emerald-50"
          iconColor="text-emerald-600"
        />
        <StatCard
          label="Overdue"
          value={stats?.overdueTasks ?? 0}
          icon={AlertTriangle}
          iconBg="bg-rose-50"
          iconColor="text-rose-600"
          highlight={(stats?.overdueTasks ?? 0) > 0}
        />
      </div>

      {/* Status distribution chart + Role quick links */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Task Status Distribution
              </h3>
              <p className="text-xs text-slate-500">
                {totalTasks} total task{totalTasks === 1 ? '' : 's'} in your scope
              </p>
            </div>
          </div>

          {totalTasks === 0 ? (
            <EmptyState
              title="No task data yet"
              description="Status breakdown will appear once tasks exist in your scope."
              className="py-8"
            />
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#ffffff" />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val) => [`${val} task${val === 1 ? '' : 's'}`, 'Count']}
                    contentStyle={{
                      borderRadius: '0.75rem',
                      backgroundColor: '#ffffff',
                      borderColor: '#e2e8f0',
                      color: '#0f172a',
                      fontSize: '0.875rem',
                    }}
                    itemStyle={{ color: '#0f172a' }}
                  />
                  <Legend wrapperStyle={{ fontSize: '0.8rem', color: '#475569' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-colors">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Quick Actions</h3>
            <p className="mt-1 text-xs text-slate-500">
              Shortcuts tailored to your {user?.role} account.
            </p>

            <div className="mt-4 space-y-2.5">
              <Link
                to="/projects"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700"
              >
                <span>Browse Projects</span>
                <span className="text-xs text-slate-400">→</span>
              </Link>
              <Link
                to="/tasks"
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700"
              >
                <span>{user?.role === 'member' ? 'My Assigned Tasks' : 'Manage Tasks'}</span>
                <span className="text-xs text-slate-400">→</span>
              </Link>
              {user?.role === 'admin' && (
                <Link
                  to="/users"
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-700"
                >
                  <span>Manage Users &amp; Roles</span>
                  <span className="text-xs text-slate-400">→</span>
                </Link>
              )}
            </div>
          </div>

          {(stats?.overdueTasks ?? 0) > 0 && (
            <div className="mt-5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-800">
              <strong>{stats.overdueTasks} overdue task{stats.overdueTasks === 1 ? '' : 's'}</strong>{' '}
              need attention. Review them in the{' '}
              <Link to="/tasks" className="font-semibold underline">
                Tasks list
              </Link>
              .
            </div>
          )}
        </section>
      </div>

      {/* Recent tasks */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-slate-900">Recent Tasks</h3>
          <Link
            to="/tasks"
            className="text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            View all tasks
          </Link>
        </div>
        <Table
          columns={columns}
          data={stats?.recentTasks || []}
          rowClassName={(task) =>
            isOverdue(task.dueDate, task.status) ? 'bg-rose-50/60' : ''
          }
          emptyTitle="No tasks yet"
          emptyDescription="Tasks assigned to you or your projects will appear here."
        />
      </section>
    </div>
  );
}
