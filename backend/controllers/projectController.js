import mongoose from 'mongoose';
import Project, { PROJECT_STATUSES } from '../models/Project.js';
import Team from '../models/Team.js';
import { recordAndBroadcastActivity } from '../services/activityService.js';

function formatProject(doc) {
  return {
    id: doc._id,
    _id: doc._id,
    name: doc.name,
    description: doc.description,
    status: doc.status,
    team: doc.team,
    assignedMembers: Array.isArray(doc.assignedMembers) ? doc.assignedMembers : [],
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

async function resolveProjectRecipients(project) {
  const ids = new Set(
    (project.assignedMembers || []).map((m) => String(m._id || m))
  );
  if (project.team) {
    const teamId = project.team._id || project.team;
    const team = await Team.findById(teamId).select('members');
    if (team?.members) {
      for (const m of team.members) {
        ids.add(String(m));
      }
    }
  }
  return Array.from(ids);
}

export async function getProjects(_req, res, next) {
  try {
    const projects = await Project.find()
      .populate('team', 'name members')
      .populate('assignedMembers', 'fullName email role')
      .sort({ createdAt: -1 });
    return res.status(200).json(projects.map(formatProject));
  } catch (err) {
    return next(err);
  }
}

export async function createProject(req, res, next) {
  try {
    const {
      name,
      description = '',
      status = 'Planning',
      team = null,
      assignedMembers = [],
    } = req.body ?? {};

    if (!name || String(name).trim().length < 2) {
      res.status(400);
      return next(new Error('Project name must be at least 2 characters.'));
    }

    const safeStatus = PROJECT_STATUSES.includes(status) ? status : 'Planning';
    const validTeam = team && mongoose.isValidObjectId(team) ? team : null;
    const validMembers = Array.isArray(assignedMembers)
      ? assignedMembers.filter((id) => mongoose.isValidObjectId(id))
      : [];

    const project = await Project.create({
      name: String(name).trim(),
      description: String(description || '').trim(),
      status: safeStatus,
      team: validTeam,
      assignedMembers: [...new Set(validMembers.map(String))],
      createdBy: req.user._id,
    });

    const recipients = await resolveProjectRecipients(project);

    await recordAndBroadcastActivity({
      app: req.app,
      type: 'project:created',
      category: 'project',
      message: `${req.user.fullName} created project "${project.name}" (${project.status}).`,
      performedBy: req.user,
      targetUserIds: recipients,
      targetTeam: project.team,
      targetProject: project._id,
    });

    const populated = await Project.findById(project._id)
      .populate('team', 'name members')
      .populate('assignedMembers', 'fullName email role');
    return res.status(201).json(formatProject(populated));
  } catch (err) {
    return next(err);
  }
}

export async function updateProject(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid project identifier.'));
  }

  try {
    const project = await Project.findById(req.params.id);
    if (!project) {
      res.status(404);
      return next(new Error('Project not found.'));
    }

    const previousStatus = project.status;
    const { name, description, status, team, assignedMembers } = req.body ?? {};

    if (name !== undefined) project.name = String(name).trim();
    if (description !== undefined) project.description = String(description).trim();
    if (status !== undefined && PROJECT_STATUSES.includes(status)) {
      project.status = status;
    }
    if (team !== undefined) {
      project.team = team && mongoose.isValidObjectId(team) ? team : null;
    }
    if (Array.isArray(assignedMembers)) {
      project.assignedMembers = [
        ...new Set(
          assignedMembers
            .filter((id) => mongoose.isValidObjectId(id))
            .map(String)
        ),
      ];
    }

    const updated = await project.save();
    const recipients = await resolveProjectRecipients(updated);
    const statusChanged = status !== undefined && previousStatus !== updated.status;

    await recordAndBroadcastActivity({
      app: req.app,
      type: statusChanged ? 'project:status_changed' : 'project:updated',
      category: 'project',
      message: statusChanged
        ? `${req.user.fullName} changed project "${updated.name}" status from ${previousStatus} to ${updated.status}.`
        : `${req.user.fullName} updated project "${updated.name}".`,
      performedBy: req.user,
      targetUserIds: recipients,
      targetTeam: updated.team,
      targetProject: updated._id,
    });

    const populated = await Project.findById(updated._id)
      .populate('team', 'name members')
      .populate('assignedMembers', 'fullName email role');
    return res.status(200).json(formatProject(populated));
  } catch (err) {
    return next(err);
  }
}
