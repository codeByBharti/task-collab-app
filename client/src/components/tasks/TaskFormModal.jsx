import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProjectById } from '../../api/projects.api';
import { Button, ErrorMessage, Input, Modal, Select } from '../common';
import { TASK_PRIORITIES, TASK_STATUSES } from '../../utils/constants';
import { getErrorMessage, getFieldErrors } from '../../utils/error';
import { toDateInputValue } from '../../utils/formatters';
import { validateTaskForm } from '../../utils/validators';

const EMPTY_FORM = {
  title: '',
  description: '',
  project: '',
  assignee: '',
  status: 'todo',
  priority: 'medium',
  dueDate: '',
};

export default function TaskFormModal({
  isOpen,
  onClose,
  onSubmit,
  task = null,
  projects = [],
  defaultProjectId = '',
  lockProject = false,
}) {
  const isEditing = Boolean(task);
  const [form, setForm] = useState(EMPTY_FORM);
  const [originalDueDate, setOriginalDueDate] = useState('');
  const [liveMembers, setLiveMembers] = useState(null);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    if (task) {
      const due = toDateInputValue(task.dueDate);
      setForm({
        title: task.title || '',
        description: task.description || '',
        project: task.project?._id || task.project || '',
        assignee: task.assignee?._id || task.assignee || '',
        status: task.status || 'todo',
        priority: task.priority || 'medium',
        dueDate: due,
      });
      setOriginalDueDate(due);
    } else {
      setForm({
        ...EMPTY_FORM,
        project: defaultProjectId || projects[0]?._id || '',
      });
      setOriginalDueDate('');
    }
    setLiveMembers(null);
    setErrors({});
    setFormError('');
  }, [isOpen, task, defaultProjectId, projects]);

  const selectedProject = useMemo(
    () => projects.find((proj) => proj._id === form.project) || null,
    [projects, form.project]
  );

  // Always fetch fresh populated members for the selected project when open
  // so newly added or removed members are reflected immediately.
  useEffect(() => {
    if (!isOpen || !form.project) {
      setLiveMembers(null);
      return undefined;
    }

    let active = true;
    setLoadingMembers(true);

    getProjectById(form.project)
      .then((data) => {
        if (!active) return;
        const freshMembers = (data?.project?.members || []).filter(
          (m) => m && typeof m === 'object' && m._id
        );
        setLiveMembers(freshMembers);
        // Clear assignee if they are no longer a member of the selected project.
        setForm((prev) => {
          if (prev.project !== form.project || !prev.assignee) return prev;
          const stillMember = freshMembers.some((m) => m._id === prev.assignee);
          return stillMember ? prev : { ...prev, assignee: '' };
        });
      })
      .catch(() => {
        if (active) setLiveMembers(null);
      })
      .finally(() => {
        if (active) setLoadingMembers(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, form.project]);

  // Prefer fresh server-fetched populated members; fallback to passed-in project members.
  const memberOptions = useMemo(() => {
    const source =
      liveMembers !== null
        ? liveMembers
        : (selectedProject?.members || []).filter(
            (m) => m && typeof m === 'object' && m._id
          );

    return source.map((member) => ({
      value: member._id,
      label: `${member.name}${member.email ? ` (${member.email})` : ''}`,
    }));
  }, [liveMembers, selectedProject]);

  const projectOptions = useMemo(
    () => projects.map((proj) => ({ value: proj._id, label: proj.name })),
    [projects]
  );

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'project') {
        const nextProj = projects.find((p) => p._id === value);
        const stillMember = (nextProj?.members || []).some(
          (m) => (typeof m === 'string' ? m : m?._id) === prev.assignee
        );
        if (!stillMember) {
          next.assignee = '';
        }
        setLiveMembers(null);
      }
      return next;
    });
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const validationErrors = validateTaskForm(form, { originalDueDate });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        project: form.project,
        assignee: form.assignee || null,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate
          ? new Date(`${form.dueDate}T17:00:00.000Z`).toISOString()
          : null,
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      const fieldErrors = getFieldErrors(err);
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
      }
      setFormError(getErrorMessage(err, 'Unable to save task.'));
    } finally {
      setSubmitting(false);
    }
  };

  const noMembers = Boolean(form.project) && !loadingMembers && memberOptions.length === 0;

  return (
    <Modal
      isOpen={isOpen}
      onClose={submitting ? undefined : onClose}
      title={isEditing ? 'Edit Task' : 'Create New Task'}
      description="Assign work strictly to members of the selected project."
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" form="task-form" loading={submitting}>
            {isEditing ? 'Save Changes' : 'Create Task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && <ErrorMessage message={formError} />}

        <Input
          label="Task title"
          name="title"
          placeholder="e.g. Build role guard middleware"
          value={form.title}
          onChange={handleChange('title')}
          error={errors.title}
          required
        />

        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Description
          </label>
          <textarea
            id="task-description"
            rows={3}
            placeholder="Add acceptance criteria or context..."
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
            label="Project"
            name="project"
            value={form.project}
            onChange={handleChange('project')}
            placeholder="Select a project"
            options={projectOptions}
            disabled={lockProject}
            error={errors.project}
            required
          />

          <div>
            <Select
              label="Assignee"
              name="assignee"
              value={form.assignee}
              onChange={handleChange('assignee')}
              placeholder={
                loadingMembers
                  ? 'Loading project members...'
                  : noMembers
                  ? 'No members in project'
                  : 'Unassigned'
              }
              options={memberOptions}
              disabled={!form.project || loadingMembers || memberOptions.length === 0}
              error={errors.assignee}
            />
            {noMembers ? (
              <p className="mt-1.5 text-xs text-amber-700">
                No members yet.{' '}
                <Link
                  to={`/projects/${form.project}`}
                  onClick={onClose}
                  className="font-semibold text-blue-600 underline hover:text-blue-700"
                >
                  Add members in project details
                </Link>
                .
              </p>
            ) : (
              <p className="mt-1.5 text-xs text-slate-500">
                Only members of the selected project appear here.
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Select
            label="Status"
            name="status"
            value={form.status}
            onChange={handleChange('status')}
            options={TASK_STATUSES}
            error={errors.status}
          />

          <Select
            label="Priority"
            name="priority"
            value={form.priority}
            onChange={handleChange('priority')}
            options={TASK_PRIORITIES}
            error={errors.priority}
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
      </form>
    </Modal>
  );
}
