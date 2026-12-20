const express = require('express');
const taskController = require('../controllers/task.controller');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');
const { validate } = require('../middleware/validate');
const {
  taskIdValidator,
  listTasksValidator,
  createTaskValidator,
  updateTaskValidator,
  updateTaskStatusValidator,
} = require('../validators/task.validator');

const router = express.Router();

// All task routes require an authenticated active user.
router.use(authenticate);

router.post(
  '/',
  authorize('admin', 'manager'),
  createTaskValidator,
  validate,
  taskController.createTask
);

router.get('/', listTasksValidator, validate, taskController.listTasks);

router.get('/:id', taskIdValidator, validate, taskController.getTaskById);

router.put(
  '/:id',
  authorize('admin', 'manager'),
  updateTaskValidator,
  validate,
  taskController.updateTask
);

router.patch(
  '/:id/status',
  updateTaskStatusValidator,
  validate,
  taskController.updateTaskStatus
);

router.delete(
  '/:id',
  authorize('admin', 'manager'),
  taskIdValidator,
  validate,
  taskController.deleteTask
);

module.exports = router;
