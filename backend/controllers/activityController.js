import mongoose from 'mongoose';
import Activity from '../models/Activity.js';
import { formatActivity } from '../services/activityService.js';

export async function getRecentActivities(req, res, next) {
  try {
    const rawLimit = Number(req.query.limit) || 30;
    const limit = Math.min(Math.max(rawLimit, 1), 100);
    const category = req.query.category;

    const filter = {};
    if (category && category !== 'all') {
      filter.category = category;
    }

    const activities = await Activity.find(filter)
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('performedBy', 'fullName email role');

    return res.status(200).json(
      activities.map((doc) => formatActivity(doc, req.user?._id))
    );
  } catch (err) {
    return next(err);
  }
}

export async function getUserNotifications(req, res, next) {
  try {
    const rawLimit = Number(req.query.limit) || 40;
    const limit = Math.min(Math.max(rawLimit, 1), 100);
    const userId = req.user._id;

    const [docs, unreadCount] = await Promise.all([
      Activity.find({ targetUsers: userId })
        .sort({ createdAt: -1 })
        .limit(limit)
        .populate('performedBy', 'fullName email role'),
      Activity.countDocuments({
        targetUsers: userId,
        readBy: { $ne: userId },
      }),
    ]);

    return res.status(200).json({
      notifications: docs.map((doc) => formatActivity(doc, userId)),
      unreadCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid notification identifier.'));
  }

  try {
    const updated = await Activity.findOneAndUpdate(
      { _id: req.params.id, targetUsers: req.user._id },
      { $addToSet: { readBy: req.user._id } },
      { new: true }
    ).populate('performedBy', 'fullName email role');

    if (!updated) {
      res.status(404);
      return next(new Error('Notification not found.'));
    }

    return res.status(200).json(formatActivity(updated, req.user._id));
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Activity.updateMany(
      { targetUsers: req.user._id, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id } }
    );
    return res.status(200).json({ message: 'All notifications marked as read.' });
  } catch (err) {
    return next(err);
  }
}
