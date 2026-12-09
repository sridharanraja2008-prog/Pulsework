import express from 'express';
import { getRecentActivities } from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const activityRouter = express.Router();

activityRouter.get('/', protect, getRecentActivities);

export default activityRouter;
