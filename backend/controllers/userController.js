import mongoose from 'mongoose';
import User from '../models/User.js';
import { ROLES } from '../config/rbacConfig.js';
import { recordAndBroadcastActivity } from '../services/activityService.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive !== false,
    profileImage: user.profileImage || { secure_url: '', public_id: '' },
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

async function getAdminRecipientIds(excludeUserId) {
  const admins = await User.find({ role: 'admin', isActive: { $ne: false } }).select('_id');
  return admins
    .map((a) => String(a._id))
    .filter((id) => !excludeUserId || id !== String(excludeUserId));
}

export async function getAllUsers(_req, res, next) {
  try {
    const users = await User.find({}).sort({ createdAt: 1 });
    return res.status(200).json(users.map(sanitizeUser));
  } catch (err) {
    return next(err);
  }
}

export async function getUserById(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid user identifier.'));
  }

  if (req.user && String(req.user._id) === String(req.params.id)) {
    res.status(400);
    return next(new Error('You cannot delete your own account.'));
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }
    return res.status(200).json(sanitizeUser(user));
  } catch (err) {
    return next(err);
  }
}

export async function createUser(req, res, next) {
  if (req.user && String(req.user._id) === String(req.params.id)) {
    res.status(400);
    return next(new Error('You cannot delete your own account.'));
  }

  try {
    const { fullName, email, password, role = 'employee' } = req.body ?? {};
    if (!fullName || !email || !password) {
      res.status(400);
      return next(new Error('Full name, email, and password are required.'));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409);
      return next(new Error('An account with this email already exists.'));
    }

    const safeRole = ROLES.includes(role) ? role : 'employee';
    const user = await User.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      password,
      role: safeRole,
    });

    if (req.user) {
      const adminIds = await getAdminRecipientIds(req.user._id);
      await recordAndBroadcastActivity({
        app: req.app,
        type: 'admin:user_created',
        category: 'admin',
        message: `${req.user.fullName} created user "${user.fullName}" (${user.role}).`,
        performedBy: req.user,
        targetUser: user._id,
        targetUserIds: adminIds,
      });
    }

    return res.status(201).json(sanitizeUser(user));
  } catch (err) {
    return next(err);
  }
}

export async function updateUser(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid user identifier.'));
  }

  if (req.user && String(req.user._id) === String(req.params.id)) {
    res.status(400);
    return next(new Error('You cannot delete your own account.'));
  }

  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const previousActive = user.isActive !== false;
    const { fullName, email, role, isActive } = req.body ?? {};
    if (fullName !== undefined) user.fullName = String(fullName).trim();
    if (email !== undefined) user.email = String(email).trim().toLowerCase();
    if (role !== undefined && ROLES.includes(role)) {
      user.role = role;
    }
    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    const updated = await user.save();

    if (req.user) {
      const adminIds = await getAdminRecipientIds(req.user._id);
      const nextActive = updated.isActive !== false;
      let activityType = 'admin:user_updated';
      let activityMessage = `${req.user.fullName} updated user "${updated.fullName}".`;

      if (typeof isActive === 'boolean' && previousActive !== nextActive) {
        activityType = nextActive ? 'admin:user_activated' : 'admin:user_deactivated';
        activityMessage = `${req.user.fullName} ${nextActive ? 'activated' : 'deactivated'} user "${updated.fullName}".`;
      }

      await recordAndBroadcastActivity({
        app: req.app,
        type: activityType,
        category: 'admin',
        message: activityMessage,
        performedBy: req.user,
        targetUser: updated._id,
        targetUserIds: adminIds,
      });
    }

    return res.status(200).json(sanitizeUser(updated));
  } catch (err) {
    return next(err);
  }
}

export async function deleteUser(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid user identifier.'));
  }

  if (req.user && String(req.user._id) === String(req.params.id)) {
    res.status(400);
    return next(new Error('You cannot delete your own account.'));
  }

  if (req.user && String(req.user._id) === String(req.params.id)) {
    res.status(400);
    return next(new Error('You cannot delete your own account.'));
  }

  try {
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      return next(new Error('User not found.'));
    }
    return res.status(200).json({ message: 'User deleted.', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}
