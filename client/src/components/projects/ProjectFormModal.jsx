import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { getAssignableUsers } from '../../api/users.api';
import {
  Button,
  ErrorMessage,
  Input,
  Modal,
  SearchBar,
  Select,
  Spinner,
} from '../common';
import { useAuth } from '../../hooks/useAuth';
import { PROJECT_STATUSES, ROLES } from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/error';
import { toDateInputValue } from '../../utils/formatters';
import { validateProjectForm } from '../../utils/validators';

const EMPTY_FORM = {
  name: '',
  description: '',
  status: 'active',
  dueDate: '',
  owner: '',
  members: [],
};

export default function ProjectFormModal({
  isOpen,
  onClose,
  onSubmit,
  project = null,
}) {
  const { user } = useAuth();
  const isAdmin = user?.role === ROLES.ADMIN;
  const isEditing = Boolean(project);

  const [form, setForm] = useState(EMPTY_FORM);
  const [originalDueDate, setOriginalDueDate] = useState('');
  const [memberSearch, setMemberSearch] = useState('');
  const [memberOptions, setMemberOptions] = useState([]);
  const [managerOptions, setManagerOptions] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Reset form values whenever the modal opens or target project changes.
  useEffect(() => {
    if (!isOpen) return;

    if (project) {
      const due = toDateInputValue(project.dueDate);
      const initialMembers = (project.members || [])
        .map((m) => (typeof m === 'string' ? m : m?._id))
        .filter(Boolean);
      const initialOwner =
        typeof project.owner === 'string' ? project.owner : project.owner?._id || '';

      setForm({
        name: project.name || '',
        description: project.description || '',
        status: project.status || 'active',
        dueDate: due,
        owner: initialOwner,
        members: initialMembers,
      });
      setOriginalDueDate(due);
    } else {
      setForm(EMPTY_FORM);
      setOriginalDueDate('');
    }
    setMemberSearch('');
    setErrors({});
    setFormError('');
  }, [isOpen, project]);

  // Fetch active members (and active managers for admins) when modal opens.
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoadingUsers(true);

    const requests = [getAssignableUsers({ role: 'member' })];
    if (isAdmin) {
      requests.push(getAssignableUsers({ role: 'manager' }));
    }

    Promise.all(requests)
      .then(([membersRes, managersRes]) => {
        if (!active) return;
        setMemberOptions(membersRes.users || []);
        if (managersRes) {
          setManagerOptions(managersRes.users || []);
        }
      })
      .catch((err) => {
        if (active) {
          setFormError(getErrorMessage(err, 'Could not load assignable users.'));
        }
      })
      .finally(() => {
        if (active) setLoadingUsers(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, isAdmin]);

  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLowerCase();
    if (!query) return memberOptions;
    return memberOptions.filter(
      (m) =>
        m.name?.toLowerCase().includes(query) ||
        m.email?.toLowerCase().includes(query)
    );
  }, [memberOptions, memberSearch]);

  const selectedMemberDocs = useMemo(() => {
    const byId = new Map(memberOptions.map((m) => [m._id, m]));
    // Include populated members already on the project in case list is still loading.
    (project?.members || []).forEach((m) => {
      if (m && typeof m === 'object' && m._id && !byId.has(m._id)) {
        byId.set(m._id, m);
      }
    });
    return form.members.map((id) => byId.get(id)).filter(Boolean);
  }, [form.members, memberOptions, project]);

  const managerSelectOptions = useMemo(() => {
    const opts = managerOptions.map((m) => ({
      value: m._id,
      label: `${m.name} (${m.email})`,
    }));
    // Keep current owner selectable when editing an admin-owned project.
    if (isEditing && project?.owner && typeof project.owner === 'object') {
      const exists = opts.some((o) => o.value === project.owner._id);
      if (!exists) {
        opts.unshift({
          value: project.owner._id,
          label: `${project.owner.name} (${project.owner.role})`,
        });
      }
    }
    return opts;
  }, [managerOptions, isEditing, project]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const toggleMember = (memberId) => {
    setForm((prev) => {
      const exists = prev.members.includes(memberId);
      const nextMembers = exists
        ? prev.members.filter((id) => id !== memberId)
        : [...prev.members, memberId];
      return { ...prev, members: nextMembers };
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateProjectForm(form, { originalDueDate });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        status: form.status,
        dueDate: form.dueDate
          ? new Date(`${form.dueDate}T17:00:00.000Z`).toISOString()
          : null,
        members: form.members,
      };
      if (isAdmin && form.owner) {
        payload.owner = form.owner;
      }
      await onSubmit(payload);
      onClose();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      setFormError(getErrorMessage(err, 'Unable to save project.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Project' : 'Create New Project'}
      description={
        isEditing
          ? 'Update project details, manager, and assigned team members.'
          : 'Set up a new project and assign team members right away.'
      }
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="project-form" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <ErrorMessage message={formError} />}

        <Input
          label="Project name"
          name="name"
          placeholder="e.g. Client Portal Redesign"
          value={form.name}
          onChange={handleChange('name')}
          error={errors.name}
          required
        />

        <div>
          <label
            htmlFor="project-description"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <textarea
            id="project-description"
            rows={3}
            placeholder="Briefly describe the project goals and scope..."
            value={form.description}
            onChange={handleChange('description')}
            className={[
              'block w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400',
              '',
              'transition-colors focus:outline-none focus:ring-2',
              errors.description
                ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                : 'border-slate-300 focus:border-blue-500 focus:ring-blue-100',
            ].join(' ')}
          />
          {errors.description && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Status"
            name="status"
            value={form.status}
            onChange={handleChange('status')}
            options={PROJECT_STATUSES}
            error={errors.status}
          />

          <Input
            label="Due date"
            name="dueDate"
            type="date"
            value={form.dueDate}
            onChange={handleChange('dueDate')}
            error={errors.dueDate}
          />
        </div>

        {/* Admin-only Project Manager selector */}
        {isAdmin && (
          <Select
            label="Project Manager"
            name="owner"
            value={form.owner}
            onChange={handleChange('owner')}
            placeholder="Keep as Admin (default)"
            options={managerSelectOptions}
            hint="Assign a manager as project owner so they can see and manage this project."
            error={errors.owner}
          />
        )}

        {/* Members searchable multi-select checklist with chips */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Members ({form.members.length} selected)
          </label>

          {selectedMemberDocs.length > 0 && (
            <div className="mb-2.5 flex flex-wrap gap-1.5">
              {selectedMemberDocs.map((member) => (
                <span
                  key={member._id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700"
                >
                  <span>{member.name}</span>
                  <button
                    type="button"
                    onClick={() => toggleMember(member._id)}
                    aria-label={`Remove ${member.name}`}
                    className="rounded-full p-0.5 text-blue-500 hover:bg-blue-100 hover:text-blue-800"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-2.5">
            <SearchBar
              value={memberSearch}
              onChange={setMemberSearch}
              placeholder="Search active team members..."
              ariaLabel="Search members"
            />

            {loadingUsers ? (
              <div className="py-4">
                <Spinner size="sm" label="Loading members..." />
              </div>
            ) : filteredMembers.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">
                No matching active members found.
              </p>
            ) : (
              <div className="max-h-40 divide-y divide-slate-100 overflow-y-auto rounded-md border border-slate-200 bg-white">
                {filteredMembers.map((member) => {
                  const checked = form.members.includes(member._id);
                  return (
                    <label
                      key={member._id}
                      className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMember(member._id)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="min-w-0 flex-1 truncate">
                        <span className="font-medium text-slate-800">
                          {member.name}
                        </span>{' '}
                        <span className="text-xs text-slate-500">
                          ({member.email})
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
          {errors.members && (
            <p className="mt-1.5 text-xs font-medium text-rose-600">
              {errors.members}
            </p>
          )}
        </div>
      </form>
    </Modal>
  );
}
