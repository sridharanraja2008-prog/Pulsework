import mongoose from 'mongoose';
import Team from '../models/Team.js';
import User from '../models/User.js';
import {
  recordAndBroadcastActivity,
  syncUserTeamRoom,
} from '../services/activityService.js';

function formatTeam(doc) {
  return {
    id: doc._id,
    _id: doc._id,
    name: doc.name,
    description: doc.description,
    members: Array.isArray(doc.members) ? doc.members : [],
    createdBy: doc.createdBy,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function getTeams(_req, res, next) {
  try {
    const teams = await Team.find()
      .populate('members', 'fullName email role isActive')
      .sort({ createdAt: -1 });
    return res.status(200).json(teams.map(formatTeam));
  } catch (err) {
    return next(err);
  }
}

export async function createTeam(req, res, next) {
  try {
    const { name, description = '', members = [] } = req.body ?? {};
    if (!name || String(name).trim().length < 2) {
      res.status(400);
      return next(new Error('Team name must be at least 2 characters.'));
    }

    const validMemberIds = Array.isArray(members)
      ? members.filter((id) => mongoose.isValidObjectId(id))
      : [];

    const team = await Team.create({
      name: String(name).trim(),
      description: String(description || '').trim(),
      members: [...new Set(validMemberIds.map(String))],
      createdBy: req.user._id,
    });

    const populated = await team.populate('members', 'fullName email role isActive');

    for (const memberId of team.members) {
      await syncUserTeamRoom(req.app, memberId, team._id, 'join');
    }

    await recordAndBroadcastActivity({
      app: req.app,
      type: 'team:created',
      category: 'team',
      message: `${req.user.fullName} created team "${team.name}".`,
      performedBy: req.user,
      targetUserIds: team.members,
      targetTeam: team._id,
    });

    return res.status(201).json(formatTeam(populated));
  } catch (err) {
    return next(err);
  }
}

export async function updateTeam(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid team identifier.'));
  }

  try {
    const team = await Team.findById(req.params.id);
    if (!team) {
      res.status(404);
      return next(new Error('Team not found.'));
    }

    const { name, description } = req.body ?? {};
    if (name !== undefined) team.name = String(name).trim();
    if (description !== undefined) team.description = String(description).trim();

    const updated = await team.save();
    const populated = await updated.populate('members', 'fullName email role isActive');

    await recordAndBroadcastActivity({
      app: req.app,
      type: 'team:updated',
      category: 'team',
      message: `${req.user.fullName} updated team "${updated.name}".`,
      performedBy: req.user,
      targetUserIds: updated.members,
      targetTeam: updated._id,
    });

    return res.status(200).json(formatTeam(populated));
  } catch (err) {
    return next(err);
  }
}

export async function addTeamMember(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400);
    return next(new Error('Invalid team identifier.'));
  }

  const { userId } = req.body ?? {};
  if (!mongoose.isValidObjectId(userId)) {
    res.status(400);
    return next(new Error('Invalid user identifier.'));
  }

  try {
    const [team, member] = await Promise.all([
      Team.findById(req.params.id),
      User.findById(userId),
    ]);

    if (!team) {
      res.status(404);
      return next(new Error('Team not found.'));
    }
    if (!member) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const alreadyMember = team.members.some((m) => String(m) === String(userId));
    if (!alreadyMember) {
      team.members.push(member._id);
      await team.save();
      await syncUserTeamRoom(req.app, member._id, team._id, 'join');

      await recordAndBroadcastActivity({
        app: req.app,
        type: 'team:member_added',
        category: 'team',
        message: `${req.user.fullName} added ${member.fullName} to team "${team.name}".`,
        performedBy: req.user,
        targetUser: member._id,
        targetUserIds: team.members,
        targetTeam: team._id,
      });
    }

    const populated = await team.populate('members', 'fullName email role isActive');
    return res.status(200).json(formatTeam(populated));
  } catch (err) {
    return next(err);
  }
}

export async function removeTeamMember(req, res, next) {
  if (
    !mongoose.isValidObjectId(req.params.id) ||
    !mongoose.isValidObjectId(req.params.userId)
  ) {
    res.status(400);
    return next(new Error('Invalid team or user identifier.'));
  }

  try {
    const [team, member] = await Promise.all([
      Team.findById(req.params.id),
      User.findById(req.params.userId),
    ]);

    if (!team) {
      res.status(404);
      return next(new Error('Team not found.'));
    }

    const previousMembers = team.members.map(String);
    team.members = team.members.filter(
      (m) => String(m) !== String(req.params.userId)
    );
    await team.save();
    await syncUserTeamRoom(req.app, req.params.userId, team._id, 'leave');

    await recordAndBroadcastActivity({
      app: req.app,
      type: 'team:member_removed',
      category: 'team',
      message: `${req.user.fullName} removed ${member?.fullName || 'a member'} from team "${team.name}".`,
      performedBy: req.user,
      targetUser: req.params.userId,
      targetUserIds: previousMembers,
      targetTeam: team._id,
    });

    const populated = await team.populate('members', 'fullName email role isActive');
    return res.status(200).json(formatTeam(populated));
  } catch (err) {
    return next(err);
  }
}
