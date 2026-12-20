const express = require('express');
const projectController = require('../controllers/project.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const {
  projectIdValidator,
  listProjectsValidator,
  createProjectValidator,
  updateProjectValidator,
  addMemberValidator,
  removeMemberValidator,
} = require('../validators/project.validator');

const router = express.Router();

// All project routes require an authenticated active user.
router.use(authenticate);

router.post(
  '/',
  authorize('admin', 'manager'),
  createProjectValidator,
  validate,
  projectController.createProject
);

router.get(
  '/',
  listProjectsValidator,
  validate,
  projectController.listProjects
);

router.get(
  '/:id',
  projectIdValidator,
  validate,
  projectController.getProjectById
);

router.put(
  '/:id',
  authorize('admin', 'manager'),
  updateProjectValidator,
  validate,
  projectController.updateProject
);

router.delete(
  '/:id',
  authorize('admin', 'manager'),
  projectIdValidator,
  validate,
  projectController.deleteProject
);

router.post(
  '/:id/members',
  authorize('admin', 'manager'),
  addMemberValidator,
  validate,
  projectController.addProjectMember
);

router.delete(
  '/:id/members/:userId',
  authorize('admin', 'manager'),
  removeMemberValidator,
  validate,
  projectController.removeProjectMember
);

module.exports = router;
