import express from 'express';
import { upload } from '../config/uploadConfig.js';
import { protect, requirePermission } from '../middleware/authMiddleware.js';
import {
  addTaskComment,
  createTask,
  deleteTask,
  deleteTaskReport,
  getTaskById,
  getTasks,
  updateTask,
  uploadTaskReport,
} from '../controllers/taskController.js';

const taskRouter = express.Router();

taskRouter.use(protect);

taskRouter.get('/', requirePermission('tasks:read'), getTasks);
taskRouter.get('/:id', requirePermission('tasks:read'), getTaskById);
taskRouter.post('/', requirePermission('tasks:create'), createTask);
taskRouter.post('/:id/comments', requirePermission('tasks:read'), addTaskComment);
taskRouter.put('/:id', requirePermission('tasks:update'), updateTask);
taskRouter.patch('/:id', requirePermission('tasks:update'), updateTask);
taskRouter.post('/:id/report', requirePermission('tasks:update'), upload.single('file'), uploadTaskReport);
taskRouter.delete('/:id/report', requirePermission('tasks:update'), deleteTaskReport);
taskRouter.delete('/:id', requirePermission('tasks:delete'), deleteTask);

export default taskRouter;
