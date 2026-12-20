const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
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
  canViewProject,
} = require('../utils/permissions');
const { notify } = require('../services/notificationService');

const ALLOWED_SORT_FIELDS = ['name', 'status', 'dueDate', 'createdAt', 'updatedAt'];
const USER_PUBLIC_FIELDS = 'name email role isActive';
const PROJECT_POPULATE = [
  { path: 'owner', select: USER_PUBLIC_FIELDS },
  { path: 'createdBy', select: USER_PUBLIC_FIELDS },
  { path: 'members', select: USER_PUBLIC_FIELDS },
];

/**
 * Validates that every supplied user ID refers to an existing active user
 * with role "member". Returns a deduplicated list of string IDs.
 */
async function validateActiveMemberIds(memberIds = []) {
  const uniqueIds = [...new Set(memberIds.map((id) => id.toString()))];
  if (uniqueIds.length === 0) return [];

  const validMembers = await User.find({
    _id: { $in: uniqueIds },
    isActive: true,
    role: 'member',
  })
    .select('_id')
    .lean();

  if (validMembers.length !== uniqueIds.length) {
    throw new ApiError(
      400,
      'Every project member must be an existing active user with role "member".'
    );
  }

  return uniqueIds;
}

/**
 * Validates that an admin-assigned project owner exists, is active,
 * and has role "manager" or "admin".
 */
async function validateProjectOwnerId(ownerId) {
  const ownerUser = await User.findById(ownerId)
    .select('isActive role')
    .lean();

  if (!ownerUser || !ownerUser.isActive) {
    throw new ApiError(400, 'Selected project owner must be an active user.');
  }

  if (!['manager', 'admin'].includes(ownerUser.role)) {
    throw new ApiError(
      400,
      'Project owner must have role "manager" or "admin".'
    );
  }

  return ownerUser._id;
}

/**
 * POST /api/projects
 * Admin & Manager: creates a new project.
 * - Admin may specify a manager (or admin) as `owner`; defaults to self.
 * - Manager is always the `owner` (any client-sent `owner` is ignored).
 * - `createdBy` is always the authenticated creator.
 */
const createProject = asyncHandler(async (req, res) => {
  const { name, description, status, dueDate, members, owner } = req.body;
  const validatedMembers = members ? await validateActiveMemberIds(members) : [];

  let resolvedOwner = req.user._id;
  if (isAdmin(req.user) && owner) {
    resolvedOwner = await validateProjectOwnerId(owner);
  }

  const project = await Project.create({
    name,
    description: description ?? '',
    status: status ?? 'active',
    owner: resolvedOwner,
    createdBy: req.user._id,
    members: validatedMembers,
    dueDate: dueDate ?? null,
  });

  await project.populate(PROJECT_POPULATE);

  if (extractId(resolvedOwner) !== extractId(req.user)) {
    await notify({
      recipient: resolvedOwner,
      actor: req.user._id,
      type: 'project_owner_assigned',
      message: `You were assigned as manager of project: ${project.name}`,
      project: project._id,
    });
  }

  if (validatedMembers.length > 0) {
    await notify({
      recipients: validatedMembers,
      actor: req.user._id,
      type: 'project_member_added',
      message: `You were added to project: ${project.name}`,
      project: project._id,
    });
  }

  res.status(201).json({
    success: true,
    data: { project },
  });
});

/**
 * GET /api/projects
 * Role-scoped project listing with search, status filter, sort, and pagination.
 */
const listProjects = asyncHandler(async (req, res) => {
  const filter = {};

  if (req.user.role === 'manager') {
    filter.owner = req.user._id;
  } else if (req.user.role === 'member') {
    filter.members = req.user._id;
  }

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { description: regex }];
  }

  const { page, limit, skip } = parsePagination(req.query);
  const sort = parseSort(req.query.sort, ALLOWED_SORT_FIELDS, { createdAt: -1 });

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .populate(PROJECT_POPULATE)
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Project.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      projects,
      pagination: buildPaginationMeta(total, page, limit),
    },
  });
});

/**
 * GET /api/projects/:id
 * Returns project details and aggregated task summary if the user is allowed.
 */
const getProjectById = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).populate(PROJECT_POPULATE);

  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canViewProject(project, req.user)) {
    throw new ApiError(403, 'You do not have permission to view this project.');
  }

  const now = new Date();
  // Scope task summary for members so they only see counts of their own tasks.
  const taskMatch =
    req.user.role === 'member'
      ? { project: project._id, assignee: req.user._id }
      : { project: project._id };

  const [summaryAgg] = await Task.aggregate([
    { $match: taskMatch },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        todo: { $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] } },
        inProgress: {
          $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] },
        },
        completed: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
        },
        overdue: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ['$dueDate', null] },
                  { $lt: ['$dueDate', now] },
                  { $ne: ['$status', 'completed'] },
                ],
              },
              1,
              0,
            ],
          },
        },
      },
    },
    { $project: { _id: 0 } },
  ]);

  const tasksSummary = summaryAgg || {
    total: 0,
    todo: 0,
    inProgress: 0,
    completed: 0,
    overdue: 0,
  };

  res.status(200).json({
    success: true,
    data: {
      project,
      tasksSummary,
    },
  });
});

/**
 * PUT /api/projects/:id
 * Admin or owning Manager: updates project fields.
 */
const updateProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canManageProject(project, req.user)) {
    throw new ApiError(403, 'You do not have permission to edit this project.');
  }

  const { name, description, status, dueDate, members, owner } = req.body;
  const previousOwnerId = extractId(project.owner);
  const previousMemberIds = (project.members || []).map(extractId);

  if (owner !== undefined && owner !== null) {
    if (!isAdmin(req.user)) {
      if (owner.toString() !== project.owner.toString()) {
        throw new ApiError(403, 'Only administrators can change the project manager.');
      }
    } else {
      project.owner = await validateProjectOwnerId(owner);
    }
  }

  let addedMemberIds = [];
  let removedMemberIds = [];

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (status !== undefined) project.status = status;
  if (dueDate !== undefined) project.dueDate = dueDate;
  if (members !== undefined) {
    const validatedMembers = await validateActiveMemberIds(members);
    addedMemberIds = validatedMembers.filter((id) => !previousMemberIds.includes(id));
    removedMemberIds = previousMemberIds.filter((id) => !validatedMembers.includes(id));
    project.members = validatedMembers;

    // Unassign tasks whose assignee was removed from project members.
    await Task.updateMany(
      {
        project: project._id,
        assignee: { $ne: null, $nin: validatedMembers },
      },
      { $set: { assignee: null } }
    );
  }

  await project.save();
  await project.populate(PROJECT_POPULATE);

  const nextOwnerId = extractId(project.owner);
  if (nextOwnerId && nextOwnerId !== previousOwnerId) {
    await notify({
      recipient: nextOwnerId,
      actor: req.user._id,
      type: 'project_owner_assigned',
      message: `You were assigned as manager of project: ${project.name}`,
      project: project._id,
    });
  }

  if (addedMemberIds.length > 0) {
    await notify({
      recipients: addedMemberIds,
      actor: req.user._id,
      type: 'project_member_added',
      message: `You were added to project: ${project.name}`,
      project: project._id,
    });
  }

  if (removedMemberIds.length > 0) {
    await notify({
      recipients: removedMemberIds,
      actor: req.user._id,
      type: 'project_member_removed',
      message: `You were removed from project: ${project.name}`,
      project: project._id,
    });
  }

  res.status(200).json({
    success: true,
    data: { project },
  });
});

/**
 * DELETE /api/projects/:id
 * Admin or owning Manager: deletes the project and all tasks inside it.
 */
const deleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canManageProject(project, req.user)) {
    throw new ApiError(
      403,
      'You do not have permission to delete this project.'
    );
  }

  const [taskDeleteResult] = await Promise.all([
    Task.deleteMany({ project: project._id }),
    project.deleteOne(),
  ]);

  res.status(200).json({
    success: true,
    data: {
      message: 'Project deleted successfully.',
      deletedTasksCount: taskDeleteResult.deletedCount,
    },
  });
});

/**
 * POST /api/projects/:id/members
 * Admin or owning Manager: adds an active user to project.members.
 */
const addProjectMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canManageProject(project, req.user)) {
    throw new ApiError(
      403,
      'You do not have permission to manage members of this project.'
    );
  }

  const { userId } = req.body;
  const userToAdd = await User.findById(userId).select('isActive role');
  if (!userToAdd) {
    throw new ApiError(404, 'User not found.');
  }
  if (!userToAdd.isActive) {
    throw new ApiError(400, 'Cannot add a deactivated user to a project.');
  }
  if (userToAdd.role !== 'member') {
    throw new ApiError(400, 'Only users with role "member" can be added as project members.');
  }

  const alreadyMember = (project.members || []).some(
    (m) => extractId(m) === extractId(userToAdd._id)
  );

  const updatedProject = await Project.findByIdAndUpdate(
    project._id,
    { $addToSet: { members: userToAdd._id } },
    { returnDocument: 'after' }
  ).populate(PROJECT_POPULATE);

  if (!alreadyMember) {
    await notify({
      recipient: userToAdd._id,
      actor: req.user._id,
      type: 'project_member_added',
      message: `You were added to project: ${project.name}`,
      project: project._id,
    });
  }

  res.status(200).json({
    success: true,
    data: { project: updatedProject },
  });
});

/**
 * DELETE /api/projects/:id/members/:userId
 * Admin or owning Manager: removes a member and unassigns them from project tasks.
 */
const removeProjectMember = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (!canManageProject(project, req.user) && !isAdmin(req.user)) {
    throw new ApiError(
      403,
      'You do not have permission to manage members of this project.'
    );
  }

  const { userId } = req.params;

  const wasMember = (project.members || []).some((m) => extractId(m) === userId);

  const updatedProject = await Project.findByIdAndUpdate(
    project._id,
    { $pull: { members: userId } },
    { returnDocument: 'after' }
  ).populate(PROJECT_POPULATE);

  // Keep task assignments consistent with project membership.
  await Task.updateMany(
    { project: project._id, assignee: userId },
    { $set: { assignee: null } }
  );

  if (wasMember) {
    await notify({
      recipient: userId,
      actor: req.user._id,
      type: 'project_member_removed',
      message: `You were removed from project: ${project.name}`,
      project: project._id,
    });
  }

  res.status(200).json({
    success: true,
    data: { project: updatedProject },
  });
});

module.exports = {
  createProject,
  listProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  removeProjectMember,
};
