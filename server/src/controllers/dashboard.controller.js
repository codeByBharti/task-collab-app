const Project = require('../models/Project');
const Task = require('../models/Task');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/dashboard/stats
 * Role-scoped dashboard metrics computed with MongoDB aggregation.
 */
const getDashboardStats = asyncHandler(async (req, res) => {
  const user = req.user;
  const now = new Date();

  let projectMatch = {};
  let taskMatch = {};

  if (user.role === 'manager') {
    projectMatch = { owner: user._id };
    const ownedProjects = await Project.find(projectMatch)
      .select('_id')
      .lean();
    taskMatch = { project: { $in: ownedProjects.map((p) => p._id) } };
  } else if (user.role === 'member') {
    projectMatch = { members: user._id };
    taskMatch = { assignee: user._id };
  }

  const [projectAgg, taskAgg] = await Promise.all([
    Project.aggregate([
      { $match: projectMatch },
      { $count: 'totalProjects' },
    ]),
    Task.aggregate([
      { $match: taskMatch },
      {
        $facet: {
          counts: [
            {
              $group: {
                _id: null,
                openTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'todo'] }, 1, 0] },
                },
                inProgressTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] },
                },
                completedTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
                },
                overdueTasks: {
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
          ],
          recentTasks: [
            { $sort: { createdAt: -1 } },
            { $limit: 5 },
            {
              $lookup: {
                from: 'projects',
                localField: 'project',
                foreignField: '_id',
                as: 'projectDoc',
              },
            },
            {
              $lookup: {
                from: 'users',
                localField: 'assignee',
                foreignField: '_id',
                as: 'assigneeDoc',
              },
            },
            {
              $project: {
                title: 1,
                status: 1,
                priority: 1,
                dueDate: 1,
                createdAt: 1,
                updatedAt: 1,
                project: {
                  $let: {
                    vars: { p: { $arrayElemAt: ['$projectDoc', 0] } },
                    in: {
                      $cond: [
                        { $ifNull: ['$$p', false] },
                        { _id: '$$p._id', name: '$$p.name', status: '$$p.status' },
                        null,
                      ],
                    },
                  },
                },
                assignee: {
                  $let: {
                    vars: { a: { $arrayElemAt: ['$assigneeDoc', 0] } },
                    in: {
                      $cond: [
                        { $ifNull: ['$$a', false] },
                        { _id: '$$a._id', name: '$$a.name', email: '$$a.email' },
                        null,
                      ],
                    },
                  },
                },
              },
            },
          ],
        },
      },
    ]),
  ]);

  const totalProjects = projectAgg[0]?.totalProjects ?? 0;
  const counts = taskAgg[0]?.counts?.[0] ?? {
    openTasks: 0,
    inProgressTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
  };
  const recentTasks = taskAgg[0]?.recentTasks ?? [];

  res.status(200).json({
    success: true,
    data: {
      totalProjects,
      openTasks: counts.openTasks,
      inProgressTasks: counts.inProgressTasks,
      completedTasks: counts.completedTasks,
      overdueTasks: counts.overdueTasks,
      recentTasks,
    },
  });
});

module.exports = { getDashboardStats };
