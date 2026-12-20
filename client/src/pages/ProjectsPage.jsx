import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  FolderKanban,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  createProject,
  deleteProject,
  listProjects,
  updateProject,
} from '../api/projects.api';
import {
  Badge,
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorMessage,
  Pagination,
  SearchBar,
  Select,
  Spinner,
  Table,
} from '../components/common';
import ProjectFormModal from '../components/projects/ProjectFormModal';
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { PROJECT_STATUSES, ROLES } from '../utils/constants';
import { getErrorMessage } from '../utils/error';
import { formatDate } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: '-createdAt', label: 'Newest first' },
  { value: 'createdAt', label: 'Oldest first' },
  { value: 'name', label: 'Name (A–Z)' },
  { value: '-name', label: 'Name (Z–A)' },
  { value: 'dueDate', label: 'Due date (soonest)' },
  { value: '-dueDate', label: 'Due date (latest)' },
];

export default function ProjectsPage() {
  const { user } = useAuth();
  const toast = useToast();

  const canCreate = user?.role === ROLES.ADMIN || user?.role === ROLES.MANAGER;
  const canManageProject = (proj) =>
    user?.role === ROLES.ADMIN ||
    (user?.role === ROLES.MANAGER && proj.owner?._id === user?._id);

  const [projects, setProjects] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 9 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('-createdAt');
  const [viewMode, setViewMode] = useState('cards');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 9, sort };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (status) params.status = status;

      const data = await listProjects(params);
      setProjects(data.projects || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 9 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, status, sort]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleOpenCreate = () => {
    setEditingProject(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (project) => {
    setEditingProject(project);
    setModalOpen(true);
  };

  const handleSaveProject = async (payload) => {
    if (editingProject) {
      await updateProject(editingProject._id, payload);
      toast.success('Project updated successfully.');
      await loadProjects();
    } else {
      await createProject(payload);
      toast.success('Project created successfully.');
      if (page !== 1) {
        setPage(1);
      } else {
        await loadProjects();
      }
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteProject(pendingDelete._id);
      toast.success(`Deleted "${pendingDelete.name}" and its tasks.`);
      setPendingDelete(null);
      await loadProjects();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete project.'));
    } finally {
      setDeleting(false);
    }
  };

  const tableColumns = [
    {
      key: 'name',
      header: 'Project',
      render: (project) => (
        <div>
          <Link
            to={`/projects/${project._id}`}
            className="font-semibold text-slate-900 hover:text-blue-600"
          >
            {project.name}
          </Link>
          {project.description && (
            <p className="mt-0.5 line-clamp-1 max-w-xs text-xs text-slate-500">
              {project.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (project) => <Badge status={project.status} />,
    },
    {
      key: 'owner',
      header: 'Owner',
      render: (project) => project.owner?.name || '—',
    },
    {
      key: 'members',
      header: 'Members',
      render: (project) => project.members?.length ?? 0,
    },
    {
      key: 'dueDate',
      header: 'Due Date',
      render: (project) => formatDate(project.dueDate),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (project) => (
        <div className="flex items-center gap-1">
          <Link to={`/projects/${project._id}`}>
            <Button variant="ghost" size="sm">View</Button>
          </Link>
          {canManageProject(project) && (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleOpenEdit(project)}
                aria-label={`Edit ${project.name}`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPendingDelete(project)}
                aria-label={`Delete ${project.name}`}
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#0b1f4b]">Projects</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            View and collaborate on projects accessible to your role.
          </p>
        </div>

        {canCreate && (
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            New Project
          </Button>
        )}
      </div>

      {/* Filters & view toggle */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBar
          value={search}
          onChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          placeholder="Search projects..."
          className="flex-1"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <Select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            placeholder="All statuses"
            options={PROJECT_STATUSES}
            className="sm:w-40"
            aria-label="Filter by status"
          />
          <Select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            className="sm:w-48"
            aria-label="Sort projects"
          />
          <div className="inline-flex self-start rounded-lg border border-slate-300 bg-white p-0.5 sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              aria-label="Card view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'cards'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'table'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={loadProjects} />}

      {loading ? (
        <div className="py-16">
          <Spinner size="lg" label="Loading projects..." />
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white">
          <EmptyState
            icon={FolderKanban}
            title="No projects found"
            description="No projects match your current filters."
            action={
              canCreate ? (
                <Button onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              ) : null
            }
          />
        </div>
      ) : viewMode === 'table' ? (
        <Table columns={tableColumns} data={projects} />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project._id}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-blue-300 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <Link
                  to={`/projects/${project._id}`}
                  className="font-semibold text-slate-900 hover:text-blue-700"
                >
                  {project.name}
                </Link>
                <Badge status={project.status} />
              </div>

              <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-500">
                {project.description || 'No description provided.'}
              </p>

              <p className="mt-3 text-xs text-slate-500">
                Owner:{' '}
                <span className="font-medium text-slate-700">
                  {project.owner?.name || '—'}
                </span>
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  {project.members?.length ?? 0} members
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Due {formatDate(project.dueDate)}
                </span>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2 pt-1">
                <Link
                  to={`/projects/${project._id}`}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  View details →
                </Link>
                {canManageProject(project) && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(project)}
                      aria-label={`Edit ${project.name}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(project)}
                      aria-label={`Delete ${project.name}`}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <ProjectFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveProject}
        project={editingProject}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete project?"
        message={`Deleting "${pendingDelete?.name}" will permanently remove this project and all of its tasks. This action cannot be undone.`}
        confirmLabel="Delete Project"
      />
    </div>
  );
}
