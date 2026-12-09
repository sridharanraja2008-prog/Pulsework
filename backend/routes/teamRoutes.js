import express from 'express';
import {
  addTeamMember,
  createTeam,
  getTeams,
  removeTeamMember,
  updateTeam,
} from '../controllers/teamController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const teamRouter = express.Router();

teamRouter.get('/', protect, getTeams);
teamRouter.post('/', protect, authorize('admin'), createTeam);
teamRouter.put('/:id', protect, authorize('admin'), updateTeam);
teamRouter.post('/:id/members', protect, authorize('admin'), addTeamMember);
teamRouter.delete(
  '/:id/members/:userId',
  protect,
  authorize('admin'),
  removeTeamMember
);

export default teamRouter;
