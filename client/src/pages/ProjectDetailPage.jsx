import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Columns3,
  List,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  addProjectMember,
  deleteProject,
  getProjectById,
  removeProjectMember,
  updateProject,
} from '../api/projects.api';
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
  EmptyState,
  ErrorMessage,
  Select,
  Spinner,
  Table,
} from '../components/common';
import ProjectFormModal from '../components/projects/ProjectFormModal';
import TaskFormModal from '../components/tasks/TaskFormModal';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { ROLES, TASK_STATUSES } from '../utils/constants';
import { getErrorMessage } from '../utils/error';
import { formatDate, getInitials, isOverdue } from '../utils/formatters';

const BOARD_COLUMNS = [
  { key: 'todo', label: 'To Do', accent: 'border-slate-300' },
  { key: 'in-progress', label: 'In Progress', accent: 'border-amber-400' },
  { key: 'completed', label: 'Completed', accent: 'border-emerald-400' },
];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [project, setProject] = useState(null);
  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [taskView, setTaskView] = useState('board');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyMember, setBusyMember] = useState(false);
  const [updatingTaskId, setUpdatingTaskId] = useState(null);

  // Modals / dialogs
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [deletingProject, setDeletingProject] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deletingTask, setDeletingTask] = useState(false);

  const canManage = Boolean(
    project &&
      (user?.role === ROLES.ADMIN ||
        (user?.role === ROLES.MANAGER && project.owner?._id === user?._id))
  );

  const loadDetails = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }
    try {
      const [projectData, tasksData] = await Promise.all([
        getProjectById(id),
        listTasks({ project: id, limit: 100 }),
      ]);
      setProject(projectData.project);
      setSummary(projectData.tasksSummary);
      setTasks(tasksData.tasks || []);
    } catch (err) {
      const msg = getErrorMessage(err, 'Failed to load project details.');
      if (silent) {
        toast.error(msg);
      } else {
        setError(msg);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id, toast]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!canManage) return;
    let active = true;
    getAssignableUsers()
      .then((data) => {
        if (active) setAssignableUsers(data.users || []);
      })
      .catch(() => {
        // Non-blocking: dropdown shows empty if unavailable.
      });
    return () => {
      active = false;
    };
  }, [canManage]);

  const availableUsersToAdd = useMemo(() => {
    const memberIds = new Set((project?.members || []).map((m) => m._id));
    return assignableUsers
      .filter((u) => !memberIds.has(u._id))
      .map((u) => ({ value: u._id, label: `${u.name} (${u.email})` }));
  }, [assignableUsers, project]);

  const canUpdateTaskStatus = (task) =>
    canManage || (task.assignee && task.assignee._id === user?._id);

  const handleSaveProject = async (payload) => {
    await updateProject(id, payload);
    toast.success('Project updated successfully.');
    await loadDetails({ silent: true });
  };

  const handleDeleteProject = async () => {
    setDeletingProject(true);
    try {
      await deleteProject(id);
      toast.success('Project deleted.');
      navigate('/projects', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeletingProject(false);
    }
  };

  const handleAddMember = async () => {
    if (!selectedMemberId) return;
    setBusyMember(true);
    try {
      await addProjectMember(id, selectedMemberId);
      setSelectedMemberId('');
      toast.success('Member added to project.');
      await loadDetails({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to add member.'));
    } finally {
      setBusyMember(false);
    }
  };

  const handleRemoveMember = async () => {
    if (!memberToRemove) return;
    setBusyMember(true);
    try {
      await removeProjectMember(id, memberToRemove._id);
      setMemberToRemove(null);
      toast.success(`${memberToRemove.name} removed from project.`);
      await loadDetails({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to remove member.'));
    } finally {
      setBusyMember(false);
    }
  };

  const handleSaveTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask._id, payload);
      toast.success('Task updated successfully.');
    } else {
      await createTask(payload);
      toast.success('Task created successfully.');
    }
    await loadDetails({ silent: true });
  };

  const handleStatusChange = async (taskId, nextStatus) => {
    setUpdatingTaskId(taskId);
    try {
      await updateTaskStatus(taskId, nextStatus);
      toast.success('Task status updated.');
      await loadDetails({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update task status.'));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!taskToDelete) return;
    setDeletingTask(true);
    try {
      await deleteTask(taskToDelete._id);
      toast.success('Task deleted.');
      setTaskToDelete(null);
      await loadDetails({ silent: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete task.'));
    } finally {
      setDeletingTask(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20">
        <Spinner size="lg" label="Loading project..." />
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="space-y-4">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to projects
        </Link>
        <ErrorMessage message={error || 'Project not found.'} onRetry={() => loadDetails()} />
      </div>
    );
  }

  const tableColumns = [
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
        canUpdateTaskStatus(task) ? (
          <Select
            value={task.status}
            disabled={updatingTaskId === task._id}
            options={TASK_STATUSES}
            onChange={(e) => handleStatusChange(task._id, e.target.value)}
            selectClassName="py-1.5 text-xs min-w-[125px]"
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
              ? 'font-medium text-rose-600'
              : 'text-slate-600'
          }
        >
          {formatDate(task.dueDate)}
        </span>
      ),
    },
    ...(canManage
      ? [
          {
            key: 'actions',
            header: 'Actions',
            render: (task) => (
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setEditingTask(task);
                    setTaskModalOpen(true);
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
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/projects"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to projects
        </Link>

        {canManage && (
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => setEditProjectOpen(true)}>
              <Pencil className="h-4 w-4" />
              Edit Project
            </Button>
            <Button variant="danger" size="sm" onClick={() => setDeleteProjectOpen(true)}>
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Project header card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-[#0b1f4b]">{project.name}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {project.description || 'No description provided.'}
            </p>
          </div>
          <Badge status={project.status} />
        </div>

        <div className="mt-5 flex flex-wrap gap-5 border-t border-slate-100 pt-4 text-sm text-slate-600">
          <span>
            <strong className="font-medium text-slate-900">Owner:</strong>{' '}
            {project.owner?.name || '—'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            Due {formatDate(project.dueDate)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Users className="h-4 w-4 text-slate-400" />
            {project.members?.length ?? 0} members
          </span>
        </div>

        {summary && (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              { label: 'Total', value: summary.total },
              { label: 'To Do', value: summary.todo },
              { label: 'In Progress', value: summary.inProgress },
              { label: 'Completed', value: summary.completed },
              { label: 'Overdue', value: summary.overdue, danger: true },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-slate-50 px-3.5 py-2.5 text-center">
                <p className="text-xs text-slate-500">{item.label}</p>
                <p
                  className={`mt-0.5 text-lg font-bold ${
                    item.danger && item.value > 0
                      ? 'text-rose-600'
                      : 'text-slate-900'
                  }`}
                >
                  {item.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Members section */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Team Members ({project.members?.length ?? 0})
            </h3>
            <p className="text-xs text-slate-500">
              Only project members can be assigned tasks in this project.
            </p>
          </div>

          {canManage && (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select
                value={selectedMemberId}
                onChange={(e) => setSelectedMemberId(e.target.value)}
                placeholder={
                  availableUsersToAdd.length === 0
                    ? 'All active members added'
                    : 'Select member to add...'
                }
                options={availableUsersToAdd}
                disabled={availableUsersToAdd.length === 0 || busyMember}
                className="sm:w-64"
                aria-label="Add member"
              />
              <Button
                size="sm"
                onClick={handleAddMember}
                disabled={!selectedMemberId}
                loading={busyMember}
              >
                <UserPlus className="h-4 w-4" />
                Add
              </Button>
            </div>
          )}
        </div>

        {(project.members || []).length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No members added yet.</p>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2.5">
            {project.members.map((member) => (
              <div
                key={member._id}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-2 pr-3 text-sm"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-100 text-[11px] font-semibold text-blue-700">
                  {getInitials(member.name)}
                </span>
                <span className="font-medium text-slate-800">{member.name}</span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => setMemberToRemove(member)}
                    aria-label={`Remove ${member.name}`}
                    className="rounded-full p-0.5 text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Tasks section */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-base font-semibold text-slate-900">
            Project Tasks ({tasks.length})
          </h3>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-300 bg-white p-0.5">
              <button
                type="button"
                onClick={() => setTaskView('board')}
                aria-label="Grouped board view"
                className={`rounded-md p-1.5 transition-colors ${
                  taskView === 'board'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Columns3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setTaskView('table')}
                aria-label="Table view"
                className={`rounded-md p-1.5 transition-colors ${
                  taskView === 'table'
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <List className="h-4 w-4" />
              </button>
            </div>

            {canManage && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingTask(null);
                  setTaskModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            )}
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white">
            <EmptyState
              title="No tasks in this project"
              description="Tasks visible to your role will appear here."
              action={
                canManage ? (
                  <Button
                    size="sm"
                    onClick={() => {
                      setEditingTask(null);
                      setTaskModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    Add First Task
                  </Button>
                ) : null
              }
            />
          </div>
        ) : taskView === 'table' ? (
          <Table
            columns={tableColumns}
            data={tasks}
            rowClassName={(task) =>
              isOverdue(task.dueDate, task.status) ? 'bg-rose-50/60' : ''
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {BOARD_COLUMNS.map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.key);
              return (
                <div
                  key={col.key}
                  className={`rounded-xl border border-slate-200 border-t-4 ${col.accent} bg-slate-100/70 p-3.5`}
                >
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-800">{col.label}</h4>
                    <Badge variant="neutral">{colTasks.length}</Badge>
                  </div>

                  <div className="space-y-3">
                    {colTasks.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-300 bg-white/60 px-3 py-5 text-center text-xs text-slate-400">
                        No {col.label.toLowerCase()} tasks
                      </p>
                    ) : (
                      colTasks.map((task) => {
                        const overdue = isOverdue(task.dueDate, task.status);
                        return (
                          <div
                            key={task._id}
                            className={`rounded-lg border p-3.5 shadow-sm ${
                              overdue
                                ? 'border-rose-300 bg-rose-50/50'
                                : 'border-slate-200 bg-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-semibold text-slate-900">
                                {task.title}
                              </p>
                              <Badge priority={task.priority} />
                            </div>

                            {task.description && (
                              <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">
                                {task.description}
                              </p>
                            )}

                            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                              <span>{task.assignee?.name || 'Unassigned'}</span>
                              <span
                                className={
                                  overdue ? 'font-semibold text-rose-600' : ''
                                }
                              >
                                {overdue ? 'Overdue · ' : ''}
                                {formatDate(task.dueDate)}
                              </span>
                            </div>

                            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                              {canUpdateTaskStatus(task) ? (
                                <Select
                                  value={task.status}
                                  disabled={updatingTaskId === task._id}
                                  options={TASK_STATUSES}
                                  onChange={(e) => handleStatusChange(task._id, e.target.value)}
                                  selectClassName="py-1 text-xs"
                                  aria-label={`Status for ${task.title}`}
                                />
                              ) : (
                                <Badge status={task.status} />
                              )}

                              {canManage && (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTask(task);
                                      setTaskModalOpen(true);
                                    }}
                                    aria-label={`Edit ${task.title}`}
                                    className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setTaskToDelete(task)}
                                    aria-label={`Delete ${task.title}`}
                                    className="rounded p-1 text-rose-400 hover:bg-rose-50 hover:text-rose-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modals & confirmation dialogs */}
      <ProjectFormModal
        isOpen={editProjectOpen}
        onClose={() => setEditProjectOpen(false)}
        onSubmit={handleSaveProject}
        project={project}
      />

      <ConfirmDialog
        isOpen={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        onConfirm={handleDeleteProject}
        loading={deletingProject}
        title="Delete project?"
        message={`Deleting "${project.name}" will permanently delete the project and all associated tasks.`}
        confirmLabel="Delete Project"
      />

      <ConfirmDialog
        isOpen={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleRemoveMember}
        loading={busyMember}
        title="Remove member?"
        message={`Remove ${memberToRemove?.name} from this project? Any tasks assigned to them here will become unassigned.`}
        confirmLabel="Remove Member"
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        onClose={() => setTaskModalOpen(false)}
        onSubmit={handleSaveTask}
        task={editingTask}
        projects={[project]}
        defaultProjectId={project._id}
        lockProject
      />

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDeleteTask}
        loading={deletingTask}
        title="Delete task?"
        message={`Permanently delete "${taskToDelete?.title}"?`}
        confirmLabel="Delete Task"
      />
    </div>
  );
}
