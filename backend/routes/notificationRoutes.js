import express from 'express';
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/activityController.js';
import { protect } from '../middleware/authMiddleware.js';

const notificationRouter = express.Router();

notificationRouter.get('/', protect, getUserNotifications);
notificationRouter.patch('/read-all', protect, markAllNotificationsRead);
notificationRouter.patch('/:id/read', protect, markNotificationRead);

export default notificationRouter;
