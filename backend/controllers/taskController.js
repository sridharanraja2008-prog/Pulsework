import { unlink } from 'node:fs/promises';
import { join } from 'node:path';
import mongoose from 'mongoose';
import { UPLOAD_DIRECTORY } from '../config/uploadConfig.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Team from '../models/Team.js';
import User from '../models/User.js';
import { recordAndBroadcastActivity } from '../services/activityService.js';
import { getIO } from '../socket/socketServer.js';

async function safeUnlinkReport(filename) {
  if (!filename) return;
  try {
    await unlink(join(UPLOAD_DIRECTORY, filename));
  } catch {
    // Ignore missing files on disk
  }
}

function isTaskOwnerOrAdmin(req, task) {
  if (!req.user || req.user.role === 'admin') return true;
  const taskOwner = (task.assignedEmployee || '').trim().toLowerCase();
  const currentName = (req.user.fullName || '').trim().toLowerCase();
  return Boolean(taskOwner && currentName && taskOwner === currentName);
}

function formatTask(doc) {
  return {
    id: doc._id,
    _id: doc._id,
    title: doc.title,
    description: doc.description,
    assignedEmployee: doc.assignedEmployee,
    priority: doc.priority,
    dueDate: doc.dueDate,
    status: doc.status,
    completed: doc.completed,
    reportFile: doc.reportFile || null,
    team: doc.team || null,
    project: doc.project || null,
    comments: Array.isArray(doc.comments) ? doc.comments : [],
    createdBy: doc.createdBy || null,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function resolveAssignedUserId(assignedEmployee) {
  const nameOrEmail = String(assignedEmployee || '').trim();
  if (!nameOrEmail) return null;
  const escaped = nameOrEmail.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`^${escaped}$`, 'i');
  const user = await User.findOne({
    $or: [{ fullName: regex }, { email: regex }],
  }).select('_id');
  return user ? String(user._id) : null;
}

async function resolveTaskRecipients(task) {
  const ids = new Set();
  if (task.createdBy) ids.add(String(task.createdBy));

  const assignedId = await resolveAssignedUserId(task.assignedEmployee);
  if (assignedId) ids.add(assignedId);

  if (task.team) {
    const team = await Team.findById(task.team).select('members');
    if (team?.members) {
      for (const m of team.members) ids.add(String(m));
    }
  }

  if (task.project) {
    const project = await Project.findById(task.project).select('assignedMembers team');
    if (project?.assignedMembers) {
      for (const m of project.assignedMembers) ids.add(String(m));
    }
    if (project?.team) {
      const pTeam = await Team.findById(project.team).select('members');
      if (pTeam?.members) {
        for (const m of pTeam.members) ids.add(String(m));
      }
    }
  }

  if (Array.isArray(task.comments)) {
    for (const c of task.comments) {
      if (c.author) ids.add(String(c.author));
    }
  }

  return { recipientIds: Array.from(ids), assignedId };
}

export async function getTasks(_req, res, next) {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    return res.status(200).json(tasks.map(formatTask));
  } catch (err) {
    return next(err);
  }
}

export async function getTaskById(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      return next(new Error('Task not found.'));
    }

    if (!isTaskOwnerOrAdmin(req, task)) {
      res.status(403);
      return next(new Error('Forbidden: you can only remove reports from tasks assigned to you.'));
    }
    return res.status(200).json(formatTask(task));
  } catch (err) {
    return next(err);
  }
}

export async function createTask(req, res, next) {
  try {
    const {
      title,
      description = '',
      assignedEmployee = '',
      priority = 'Medium',
      dueDate = '',
      status = 'Pending',
      team = null,
      project = null,
    } = req.body ?? {};

    const task = await Task.create({
      title,
      description,
      assignedEmployee,
      priority: priority || 'Medium',
      dueDate,
      status: status || 'Pending',
      completed: status === 'Completed',
      team: team && mongoose.isValidObjectId(team) ? team : null,
      project: project && mongoose.isValidObjectId(project) ? project : null,
      createdBy: req.user?._id || null,
    });

    const formatted = formatTask(task);
    if (req.user) {
      const { recipientIds, assignedId } = await resolveTaskRecipients(task);
      const isAssigned = Boolean(assignedEmployee && String(assignedEmployee).trim());
      await recordAndBroadcastActivity({
        app: req.app,
        type: isAssigned ? 'task:assigned' : 'task:created',
        category: 'task',
        message: isAssigned
          ? `${req.user.fullName} created task "${task.title}" and assigned it to ${task.assignedEmployee}.`
          : `${req.user.fullName} created task "${task.title}".`,
        performedBy: req.user,
        targetUser: assignedId,
        targetUserIds: recipientIds,
        targetTeam: task.team,
        targetProject: task.project,
        targetTask: task._id,
        taskEvent: { event: 'task:created', data: formatted },
      });
    }

    return res.status(201).json(formatted);
  } catch (err) {
    return next(err);
  }
}

export async function updateTask(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      return next(new Error('Task not found.'));
    }

    if (!isTaskOwnerOrAdmin(req, task)) {
      res.status(403);
      return next(new Error('Forbidden: you can only remove reports from tasks assigned to you.'));
    }

    const { status, completed, title, description, assignedEmployee, priority, dueDate } =
      req.body ?? {};

    const isAdmin = req.user?.role === 'admin';
    if (!isTaskOwnerOrAdmin(req, task)) {
      res.status(403);
      return next(new Error('Forbidden: you can only edit tasks assigned to you.'));
    }

    if (
      req.user &&
      !isAdmin &&
      assignedEmployee !== undefined &&
      String(assignedEmployee).trim().toLowerCase() !==
        (task.assignedEmployee || '').trim().toLowerCase()
    ) {
      res.status(403);
      return next(new Error('Forbidden: only admins can assign or reassign tasks.'));
    }

    const prevAssigned = task.assignedEmployee;
    const prevStatus = task.status;
    const prevPriority = task.priority;
    const prevDueDate = task.dueDate;

    if (title !== undefined) task.title = String(title).trim();
    if (description !== undefined) task.description = String(description).trim();
    if (assignedEmployee !== undefined && (!req.user || isAdmin)) {
      task.assignedEmployee = String(assignedEmployee).trim();
    }
    if (priority !== undefined) task.priority = priority;
    if (dueDate !== undefined) task.dueDate = dueDate;

    if (status !== undefined) {
      task.status = status;
      task.completed = status === 'Completed';
    } else if (completed !== undefined) {
      task.completed = Boolean(completed);
      task.status = task.completed ? 'Completed' : 'Pending';
    }

    const updated = await task.save();
    const formatted = formatTask(updated);

    if (req.user) {
      const { recipientIds, assignedId } = await resolveTaskRecipients(updated);
      let activityType = 'task:updated';
      let activityMessage = `${req.user.fullName} updated task "${updated.title}".`;

      if (prevAssigned !== updated.assignedEmployee && updated.assignedEmployee) {
        activityType = 'task:assigned';
        activityMessage = `${req.user.fullName} assigned task "${updated.title}" to ${updated.assignedEmployee}.`;
      } else if (prevStatus !== updated.status) {
        activityType = 'task:status_changed';
        activityMessage = `${req.user.fullName} changed task "${updated.title}" status from ${prevStatus} to ${updated.status}.`;
      } else if (prevPriority !== updated.priority) {
        activityType = 'task:priority_changed';
        activityMessage = `${req.user.fullName} changed task "${updated.title}" priority to ${updated.priority}.`;
      } else if (prevDueDate !== updated.dueDate) {
        activityType = 'task:due_date_changed';
        activityMessage = `${req.user.fullName} updated due date for task "${updated.title}" to ${updated.dueDate || 'None'}.`;
      }

      await recordAndBroadcastActivity({
        app: req.app,
        type: activityType,
        category: 'task',
        message: activityMessage,
        performedBy: req.user,
        targetUser: assignedId,
        targetUserIds: recipientIds,
        targetTeam: updated.team,
        targetProject: updated.project,
        targetTask: updated._id,
        taskEvent: { event: 'task:updated', data: formatted },
      });
    }

    return res.status(200).json(formatted);
  } catch (err) {
    return next(err);
  }
}

export async function uploadTaskReport(req, res, next) {
  if (!req.file) {
    res.status(400);
    return next(new Error('A report file (PDF, JPG, JPEG, or PNG) is required.'));
  }

  if (!mongoose.isValidObjectId(req.params.id)) {
    await safeUnlinkReport(req.file.filename);
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      await safeUnlinkReport(req.file.filename);
      res.status(404);
      return next(new Error('Task not found.'));
    }

    if (!isTaskOwnerOrAdmin(req, task)) {
      await safeUnlinkReport(req.file.filename);
      res.status(403);
      return next(new Error('Forbidden: you can only attach reports to tasks assigned to you.'));
    }

    const previousFilename = task.reportFile?.filename;
    task.reportFile = {
      originalName: req.file.originalname,
      filename: req.file.filename,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/api/uploads/files/${req.file.filename}`,
      uploadedAt: new Date(),
    };

    const updated = await task.save();

    if (previousFilename && previousFilename !== req.file.filename) {
      await safeUnlinkReport(previousFilename);
    }

    return res.status(200).json({
      message: 'Task report uploaded successfully.',
      task: formatTask(updated),
    });
  } catch (err) {
    await safeUnlinkReport(req.file.filename);
    return next(err);
  }
}

export async function deleteTaskReport(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      return next(new Error('Task not found.'));
    }

    if (!isTaskOwnerOrAdmin(req, task)) {
      res.status(403);
      return next(new Error('Forbidden: you can only remove reports from tasks assigned to you.'));
    }

    const filename = task.reportFile?.filename;
    task.reportFile = null;
    const updated = await task.save();
    await safeUnlinkReport(filename);

    return res.status(200).json({
      message: 'Task report removed.',
      task: formatTask(updated),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTask(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  try {
    const deleted = await Task.findByIdAndDelete(req.params.id);
    if (!deleted) {
      res.status(404);
      return next(new Error('Task not found.'));
    }
    await safeUnlinkReport(deleted.reportFile?.filename);
    const io = req.app?.get?.('io') || getIO();
    if (io) {
      io.to('workspace:feed').emit('task:deleted', { id: String(req.params.id) });
    }
    return res.status(200).json({ message: 'Task deleted.', id: req.params.id });
  } catch (err) {
    return next(err);
  }
}

export async function addTaskComment(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid task identifier.'));
  }

  const text = String(req.body?.text || '').trim();
  if (!text) {
    res.status(400);
    return next(new Error('Comment text is required.'));
  }

  try {
    const task = await Task.findById(req.params.id);
    if (!task) {
      res.status(404);
      return next(new Error('Task not found.'));
    }

    task.comments.push({
      text,
      author: req.user._id,
      authorName: req.user.fullName,
      createdAt: new Date(),
    });

    const updated = await task.save();
    const formatted = formatTask(updated);
    const { recipientIds, assignedId } = await resolveTaskRecipients(updated);

    await recordAndBroadcastActivity({
      app: req.app,
      type: 'task:comment_added',
      category: 'comment',
      message: `${req.user.fullName} commented on "${updated.title}": "${text.slice(0, 80)}${text.length > 80 ? '...' : ''}"`,
      performedBy: req.user,
      targetUser: assignedId,
      targetUserIds: recipientIds,
      targetTeam: updated.team,
      targetProject: updated.project,
      targetTask: updated._id,
      taskEvent: { event: 'task:updated', data: formatted },
    });

    return res.status(201).json(formatted);
  } catch (err) {
    return next(err);
  }
}
