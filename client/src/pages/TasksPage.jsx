import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { listProjects } from '../api/projects.api';
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  updateTaskStatus,
} from '../api/tasks.api';
import { getAssignableUsers } from '../api/users.api';
import {
  Badge,
  Button,
  ConfirmDialog,
  ErrorMessage,
  Pagination,
  SearchBar,
  Select,
  Table,
} from '../components/common';
import TaskFormModal from '../components/tasks/TaskFormModal';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { ROLES, TASK_PRIORITIES, TASK_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/error';
import { formatDate, isOverdue } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'dueDate', label: 'Due date (soonest)' },
  { value: '-dueDate', label: 'Due date (latest)' },
  { value: 'priority', label: 'Priority (A–Z)' },
  { value: '-priority', label: 'Priority (Z–A)' },
];

export default function TasksPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canCreate = user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [projectFilter, setProjectFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const canManageTask = (task) =>
    user?.role === ROLES.ADMIN ||
    (user?.role === ROLES.MANAGER && task.project?.owner === user?._id);

  const canUpdateStatus = (task) =>
    canManageTask(task) || (task.assignee && task.assignee._id === user?._id);

  // Load projects (for filter & TaskFormModal member lists) and assignable users.
  useEffect(() => {
    let active = true;
    listProjects({ limit: 100 })
      .then((data) => {
        if (active) setProjects(data.projects || []);
      })
      .catch(() => {});

    if (canCreate) {
      getAssignableUsers()
        .then((data) => {
          if (active) setAssignableUsers(data.users || []);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, [canCreate]);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10, sort };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;
      if (priority) params.priority = priority;
      if (projectFilter) params.project = projectFilter;
      if (canCreate && assigneeFilter) params.assignee = assigneeFilter;

      const data = await listTasks(params);
      setTasks(data.tasks || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load tasks.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, priority, projectFilter, assigneeFilter, sort, canCreate]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const projectFilterOptions = useMemo(
    () => projects.map((p) => ({ value: p._id, label: p.name })),
    [projects]
  );

  const assigneeFilterOptions = useMemo(
    () => assignableUsers.map((u) => ({ value: u._id, label: u.name })),
    [assignableUsers]
  );

  const handleStatusUpdate = async (taskId, nextStatus) => {
    setUpdatingId(taskId);
    try {
      const { task: updated } = await updateTaskStatus(taskId, nextStatus);
      setTasks((prev) =>
        prev.map((item) => (item._id === taskId ? updated : item))
      );
      toast.success('Task status updated.');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update task status.'));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
      toast.success('Task updated successfully.');
      await loadTasks();
    } else {
      await createTask(payload);
      toast.success('Task created successfully.');
      if (page !== 1) {
        setPage(1);
      } else {
        await loadTasks();
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await deleteTask(taskToDelete._id);
      toast.success('Task deleted.');
      setTaskToDelete(null);
      await loadTasks();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete task.'));
    } finally {
      setDeleting(false);
    }
  };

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
      render: (task) =>
        canUpdateStatus(task) ? (
          <Select
            value={task.status}
            disabled={updatingId === task._id}
            options={TASK_STATUSES}
            onChange={(e) => handleStatusUpdate(task._id, e.target.value)}
            selectClassName="py-1.5 text-xs min-w-[130px]"
            aria-label={`Status for ${task.title}`}
          />
        ) : (
          <Badge status={task.status} />
        ),
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (task) => (
        <span
          className={
            isOverdue(task.dueDate, task.status)
              ? 'font-semibold text-rose-600'
              : 'text-slate-600'
          }
        >
          {formatDate(task.dueDate)}
        </span>
      ),
    },
    ...(canCreate
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (task) =>
              canManageTask(task) ? (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingTask(task);
                      setModalOpen(true);
                    }}
                    aria-label={`Edit ${task.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setTaskToDelete(task)}
                    aria-label={`Delete ${task.title}`}
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <span className="text-xs text-slate-400">—</span>
              ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0b1f4b]">Tasks</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            {user?.role === ROLES.MEMBER
              ? 'View your assigned tasks and update their status.'
              : 'Track, filter, assign, and manage tasks across your projects.'}
          </p>
        </div>

        {canCreate && (
          <Button
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            disabled={projects.length === 0}
          >
            <Plus className="h-4 w-4" />
            New Task
          </Button>
        )}
      </div>

      {/* Filters & sort */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search tasks..."
          className={canCreate ? 'sm:col-span-2 lg:col-span-2' : 'sm:col-span-2 lg:col-span-2'}
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={TASK_STATUSES}
          aria-label="Filter by status"
        />
        <Select
          value={priority}
          onChange={(e) => {
            setPriority(e.target.value);
            setPage(1);
          }}
          placeholder="All priorities"
          options={TASK_PRIORITIES}
          aria-label="Filter by priority"
        />
        <Select
          value={projectFilter}
          onChange={(e) => {
            setProjectFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All projects"
          options={projectFilterOptions}
          aria-label="Filter by project"
        />
        {canCreate ? (
          <Select
            value={assigneeFilter}
            onChange={(e) => {
              setAssigneeFilter(e.target.value);
              setPage(1);
            }}
            placeholder="All assignees"
            options={assigneeFilterOptions}
            aria-label="Filter by assignee"
          />
        ) : (
          <Select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            aria-label="Sort tasks"
          />
        )}
      </div>

      {canCreate && (
        <div className="flex justify-end">
          <Select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="w-full sm:w-52"
            aria-label="Sort tasks"
          />
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={loadTasks} />}

      <Table
        columns={columns}
        data={tasks}
        loading={loading}
        rowClassName={(task) =>
          isOverdue(task.dueDate, task.status) ? 'bg-rose-50/60' : ''
        }
        emptyTitle="No tasks found"
        emptyDescription="No tasks match your current filters."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveTask}
        task={editingTask}
        projects={projects}
        defaultProjectId={projectFilter || ''}
      />

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete task?"
        message={`Permanently delete "${taskToDelete?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
