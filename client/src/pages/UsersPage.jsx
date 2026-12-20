import { useCallback, useEffect, useState } from 'react';
import { listUsers, updateUserRole, updateUserStatus } from '../api/users.api';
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
import { useAuth } from '../hooks/useAuth';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../hooks/useToast';
import { getErrorMessage } from '../utils/error';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'member', label: 'Team Member' },
];

const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const toast = useToast();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 400);
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [pendingToggle, setPendingToggle] = useState(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.isActive = statusFilter;

      const data = await listUsers(params);
      setUsers(data.users || []);
      setPagination(data.pagination || { page: 1, totalPages: 1, total: 0, limit: 10 });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleRoleChange = async (targetUser, nextRole) => {
    setBusyId(targetUser._id);
    try {
      const { user: updated } = await updateUserRole(targetUser._id, nextRole);
      setUsers((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(`Updated role for ${updated.name} to ${updated.role}.`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update user role.'));
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmToggle = async () => {
    if (!pendingToggle) return;
    setBusyId(pendingToggle._id);
    try {
      const nextStatus = !pendingToggle.isActive;
      const { user: updated } = await updateUserStatus(pendingToggle._id, nextStatus);
      setUsers((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      toast.success(
        `${updated.name} has been ${updated.isActive ? 'activated' : 'deactivated'}.`
      );
      setPendingToggle(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not update account status.'));
    } finally {
      setBusyId(null);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'User',
      render: (item) => (
        <div>
          <p className="font-medium text-slate-900">
            {item.name}
            {item._id === currentUser?._id && (
              <span className="ml-2 text-xs font-normal text-blue-600">(You)</span>
            )}
          </p>
          <p className="text-xs text-slate-500">{item.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (item) => {
        const isSelf = item._id === currentUser?._id;
        return (
          <Select
            value={item.role}
            disabled={isSelf || busyId === item._id}
            options={ROLE_OPTIONS}
            onChange={(e) => handleRoleChange(item, e.target.value)}
            selectClassName="py-1.5 text-xs min-w-[130px]"
            aria-label={`Role for ${item.name}`}
          />
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (item) => (
        <Badge variant={item.isActive ? 'success' : 'neutral'}>
          {item.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (item) => {
        const isSelf = item._id === currentUser?._id;
        return (
          <Button
            variant={item.isActive ? 'secondary' : 'primary'}
            size="sm"
            disabled={isSelf || busyId === item._id}
            onClick={() => setPendingToggle(item)}
            title={isSelf ? 'You cannot deactivate your own account.' : undefined}
          >
            {item.isActive ? 'Deactivate' : 'Activate'}
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#0b1f4b]">User Management</h2>
        <p className="mt-0.5 text-sm text-slate-500">
          Manage user roles and account access. You cannot demote or deactivate your own account.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <SearchBar
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name or email..."
          className="flex-1"
        />
        <Select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All roles"
          options={ROLE_OPTIONS}
          className="sm:w-44"
          aria-label="Filter by role"
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          placeholder="All statuses"
          options={STATUS_OPTIONS}
          className="sm:w-44"
          aria-label="Filter by account status"
        />
      </div>

      {error && <ErrorMessage message={error} onRetry={loadUsers} />}

      <Table
        columns={columns}
        data={users}
        loading={loading}
        emptyTitle="No users found"
        emptyDescription="Try changing your search or filter criteria."
      />

      <Pagination
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
        limit={pagination.limit}
        onPageChange={setPage}
      />

      <ConfirmDialog
        isOpen={Boolean(pendingToggle)}
        onClose={() => setPendingToggle(null)}
        onConfirm={handleConfirmToggle}
        loading={busyId === pendingToggle?._id}
        variant={pendingToggle?.isActive ? 'danger' : 'primary'}
        title={pendingToggle?.isActive ? 'Deactivate user?' : 'Activate user?'}
        message={
          pendingToggle?.isActive
            ? `${pendingToggle?.name} will immediately lose access until reactivated.`
            : `${pendingToggle?.name} will regain access to their account.`
        }
        confirmLabel={pendingToggle?.isActive ? 'Deactivate' : 'Activate'}
      />
    </div>
  );
}
