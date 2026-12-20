const Task = require('../models/Task');
const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  escapeRegex,
  parsePagination,
  parseSort,
  buildPaginationMeta,
} = require('../utils/queryHelpers');
const {
  extractId,
  isAdmin,
  canManageProject,
  isProjectMember,
} = require('../utils/permissions');
const { notify } = require('../services/notificationService');

const ALLOWED_SORT_FIELDS = [
  'title',
  'status',
  'priority',
  'dueDate',
  'createdAt',
  'updatedAt',
];

const TASK_POPULATE = [
  { path: 'project', select: 'name status owner' },
  { path: 'assignee', select: 'name email role isActive' },
  { path: 'createdBy', select: 'name email role' },
];

function ensureAssigneeInProject(project, assigneeId) {
  if (!assigneeId) return;
  if (!isProjectMember(project, assigneeId)) {
    throw new ApiError(
      400,
      'Assignee must be a member of the selected project.'
    );
  }
}

/**
 * POST /api/tasks
 * Admin or project's owning Manager: creates a task.
 * Any supplied assignee must already be a member of the project.
 */
const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    project: projectId,
    assignee,
    status,
    priority,
    dueDate,
  } = req.body;

  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canManageProject(project, req.user)) {
    throw new ApiError(
      403,
      'You do not have permission to create tasks in this project.'
    );
  }

  ensureAssigneeInProject(project, assignee);

  const task = await Task.create({
    title,
    description: description ?? '',
    project: project._id,
    assignee: assignee ?? null,
    createdBy: req.user._id,
    status: status ?? 'todo',
    priority: priority ?? 'medium',
    dueDate: dueDate ?? null,
  });

  await task.populate(TASK_POPULATE);

  if (assignee) {
    await notify({
      recipient: assignee,
      actor: req.user._id,
      type: 'task_assigned',
      message: `You were assigned: ${task.title}`,
      project: project._id,
      task: task._id,
    });
  }

  res.status(201).json({
    success: true,
    data: { task },
  });
});

/**
 * GET /api/tasks
 * Role-scoped task list with search, filters, sorting, and pagination.
 */
const listTasks = asyncHandler(async (req, res) => {
  const filter = {};
  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, ALLOWED_SORT_FIELDS, { createdAt: -1 });

  if (req.user.role === 'member') {
    // Members can only ever view tasks assigned to them.
    if (req.query.assignee && req.query.assignee !== req.user._id.toString()) {
      return res.status(200).json({
        success: true,
        data: {
          tasks: [],
          pagination: buildPaginationMeta(0, page, limit),
        },
      });
    }
    filter.assignee = req.user._id;
    if (req.query.project) {
      filter.project = req.query.project;
    }
  } else if (req.user.role === 'manager') {
    const ownedProjects = await Project.find({ owner: req.user._id })
      .select('_id')
      .lean();
    const ownedProjectIds = ownedProjects.map((p) => p._id.toString());

    if (req.query.project) {
      if (!ownedProjectIds.includes(req.query.project)) {
        return res.status(200).json({
          success: true,
          data: {
            tasks: [],
            pagination: buildPaginationMeta(0, page, limit),
          },
        });
      }
      filter.project = req.query.project;
    } else {
      filter.project = { $in: ownedProjectIds };
    }

    if (req.query.assignee) {
      filter.assignee = req.query.assignee;
    }
  } else {
    // Admin can filter across all projects and assignees.
    if (req.query.project) filter.project = req.query.project;
    if (req.query.assignee) filter.assignee = req.query.assignee;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.priority) {
    filter.priority = req.query.priority;
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const [tasks, total] = await Promise.all([
    Task.find(filter)
      .populate(TASK_POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Task.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      tasks,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

/**
 * GET /api/tasks/:id
 * Allowed for Admin, owning Manager, or the task's assignee.
 */
const getTaskById = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(TASK_POPULATE);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const isAssignee = extractId(task.assignee) === extractId(req.user);
  const canManage = canManageProject(task.project, req.user);

  if (!canManage && !isAssignee) {
    throw new ApiError(403, 'You do not have permission to view this task.');
  }

  res.status(200).json({
    success: true,
    data: { task },
  });
});

/**
 * PUT /api/tasks/:id
 * Admin or owning Manager: updates all editable task fields.
 */
const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const currentProject = await Project.findById(task.project);
  if (!currentProject) {
    throw new ApiError(404, 'Parent project not found.');
  }

  if (!canManageProject(currentProject, req.user)) {
    throw new ApiError(403, 'You do not have permission to edit this task.');
  }

  const {
    title,
    description,
    project: nextProjectId,
    assignee,
    status,
    priority,
    dueDate,
  } = req.body;

  let targetProject = currentProject;
  if (nextProjectId && nextProjectId !== currentProject._id.toString()) {
    const foundProject = await Project.findById(nextProjectId);
    if (!foundProject) {
      throw new ApiError(404, 'Target project not found.');
    }
    if (!canManageProject(foundProject, req.user)) {
      throw new ApiError(
        403,
        'You do not have permission to move this task to the target project.'
      );
    }
    targetProject = foundProject;
    task.project = foundProject._id;
  }

  // Validate assignee against the target project's members whenever assignee or project changes.
  const effectiveAssignee = assignee !== undefined ? assignee : task.assignee;
  ensureAssigneeInProject(targetProject, effectiveAssignee);

  const previousAssigneeId = extractId(task.assignee);
  const previousStatus = task.status;
  const previousTitle = task.title;
  const previousPriority = task.priority;
  const previousDueTime = task.dueDate ? task.dueDate.getTime() : null;

  if (title !== undefined) task.title = title;
  if (description !== undefined) task.description = description;
  if (assignee !== undefined) task.assignee = assignee;
  if (status !== undefined) task.status = status;
  if (priority !== undefined) task.priority = priority;
  if (dueDate !== undefined) task.dueDate = dueDate;

  await task.save();
  await task.populate(TASK_POPULATE);

  const nextAssigneeId = extractId(task.assignee);
  const nextDueTime = task.dueDate ? task.dueDate.getTime() : null;

  const assigneeChanged = nextAssigneeId !== previousAssigneeId;
  if (assigneeChanged) {
    if (previousAssigneeId) {
      await notify({
        recipient: previousAssigneeId,
        actor: req.user._id,
        type: 'task_unassigned',
        message: `You were unassigned from: ${task.title}`,
        project: targetProject._id,
        task: task._id,
      });
    }
    if (nextAssigneeId) {
      await notify({
        recipient: nextAssigneeId,
        actor: req.user._id,
        type: 'task_assigned',
        message: `You were assigned: ${task.title}`,
        project: targetProject._id,
        task: task._id,
      });
    }
  } else if (nextAssigneeId) {
    const detailsChanged =
      task.title !== previousTitle ||
      task.priority !== previousPriority ||
      nextDueTime !== previousDueTime;
    if (detailsChanged) {
      await notify({
        recipient: nextAssigneeId,
        actor: req.user._id,
        type: 'task_updated',
        message: `Task updated: ${task.title}`,
        project: targetProject._id,
        task: task._id,
      });
    }
  }

  if (task.status !== previousStatus) {
    await notify({
      recipient: targetProject.owner,
      actor: req.user._id,
      type: 'task_status_changed',
      message: `${req.user.name} marked ${task.title} as ${task.status}`,
      project: targetProject._id,
      task: task._id,
    });
  }

  res.status(200).json({
    success: true,
    data: { task },
  });
});

/**
 * PATCH /api/tasks/:id/status
 * Task assignee, Admin, or owning Manager: updates ONLY the task status.
 */
const updateTaskStatus = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate(
    'project',
    'name status owner'
  );
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const isAssignee = extractId(task.assignee) === extractId(req.user);
  const canManage = isAdmin(req.user) || canManageProject(task.project, req.user);

  if (!canManage && !isAssignee) {
    throw new ApiError(
      403,
      'You do not have permission to update this task status.'
    );
  }

  const previousStatus = task.status;
  task.status = req.body.status;
  await task.save();
  await task.populate(TASK_POPULATE);

  if (task.status !== previousStatus && task.project?.owner) {
    await notify({
      recipient: task.project.owner,
      actor: req.user._id,
      type: 'task_status_changed',
      message: `${req.user.name} marked ${task.title} as ${task.status}`,
      project: task.project._id,
      task: task._id,
    });
  }

  res.status(200).json({
    success: true,
    data: { task },
  });
});

/**
 * DELETE /api/tasks/:id
 * Admin or owning Manager: permanently removes a task.
 */
const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) {
    throw new ApiError(404, 'Task not found.');
  }

  const project = await Project.findById(task.project);
  if (!project && !isAdmin(req.user)) {
    throw new ApiError(404, 'Parent project not found.');
  }

  if (project && !canManageProject(project, req.user)) {
    throw new ApiError(403, 'You do not have permission to delete this task.');
  }

  const deletedAssigneeId = extractId(task.assignee);
  const deletedTitle = task.title;
  const deletedProjectId = extractId(task.project);

  await task.deleteOne();

  if (deletedAssigneeId) {
    await notify({
      recipient: deletedAssigneeId,
      actor: req.user._id,
      type: 'task_deleted',
      message: `Task deleted: ${deletedTitle}`,
      project: deletedProjectId,
      task: null,
    });
  }

  res.status(200).json({
    success: true,
    data: { message: 'Task deleted successfully.' },
  });
});

module.exports = {
  createTask,
  listTasks,
  getTaskById,
  updateTask,
  updateTaskStatus,
  deleteTask,
};
