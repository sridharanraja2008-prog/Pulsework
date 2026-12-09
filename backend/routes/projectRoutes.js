import express from 'express';
import {
  createProject,
  getProjects,
  updateProject,
} from '../controllers/projectController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const projectRouter = express.Router();

projectRouter.get('/', protect, getProjects);
projectRouter.post('/', protect, authorize('admin'), createProject);
projectRouter.put('/:id', protect, authorize('admin'), updateProject);
projectRouter.patch('/:id', protect, authorize('admin'), updateProject);

export default projectRouter;
