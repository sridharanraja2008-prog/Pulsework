import Activity from '../models/Activity.js';
import { getIO } from '../socket/socketServer.js';

export function formatActivity(doc, currentUserId = null) {
  const readByIds = Array.isArray(doc.readBy) ? doc.readBy.map(String) : [];
  const uid = currentUserId ? String(currentUserId) : null;

  return {
    id: String(doc._id),
    _id: String(doc._id),
    type: doc.type,
    category: doc.category,
    message: doc.message,
    performedBy: doc.performedBy?._id
      ? {
          id: String(doc.performedBy._id),
          fullName: doc.performedBy.fullName,
          email: doc.performedBy.email,
          role: doc.performedBy.role,
        }
      : doc.performedBy
        ? String(doc.performedBy)
        : null,
    performedByName: doc.performedByName || doc.performedBy?.fullName || 'System',
    targetUser: doc.targetUser ? String(doc.targetUser) : null,
    targetUsers: Array.isArray(doc.targetUsers) ? doc.targetUsers.map(String) : [],
    targetTeam: doc.targetTeam ? String(doc.targetTeam) : null,
    targetProject: doc.targetProject ? String(doc.targetProject) : null,
    targetTask: doc.targetTask ? String(doc.targetTask) : null,
    unread: uid ? !readByIds.includes(uid) : true,
    timestamp: doc.timestamp || doc.createdAt,
    createdAt: doc.createdAt,
  };
}

/**
 * Persists an Activity record in MongoDB and broadcasts it over Socket.IO
 * to deduplicated user rooms and the workspace activity feed.
 */
export async function recordAndBroadcastActivity({
  app,
  type,
  category,
  message,
  performedBy,
  performedByName = '',
  targetUser = null,
  targetUserIds = [],
  targetTeam = null,
  targetProject = null,
  targetTask = null,
  excludePerformer = true,
  taskEvent = null,
}) {
  if (!performedBy) return null;

  const performerId = String(performedBy._id || performedBy);
  const performerName = performedByName || performedBy.fullName || 'Someone';

  const recipientSet = new Set();
  for (const id of targetUserIds) {
    if (!id) continue;
    const strId = String(id._id || id);
    if (excludePerformer && strId === performerId) continue;
    recipientSet.add(strId);
  }

  if (targetUser) {
    const tId = String(targetUser._id || targetUser);
    if (!excludePerformer || tId !== performerId) {
      recipientSet.add(tId);
    }
  }

  const uniqueRecipients = Array.from(recipientSet);

  const activity = await Activity.create({
    type,
    category,
    message,
    performedBy: performerId,
    performedByName: performerName,
    targetUser: targetUser ? String(targetUser._id || targetUser) : null,
    targetUsers: uniqueRecipients,
    targetTeam: targetTeam ? String(targetTeam._id || targetTeam) : null,
    targetProject: targetProject ? String(targetProject._id || targetProject) : null,
    targetTask: targetTask ? String(targetTask._id || targetTask) : null,
    timestamp: new Date(),
  });

  const payload = formatActivity(activity);
  const io = app?.get?.('io') || getIO();

  if (io) {
    io.to('workspace:feed').emit('activity:new', payload);

    for (const recipientId of uniqueRecipients) {
      io.to(`user:${recipientId}`).emit('notification:new', {
        ...payload,
        unread: true,
      });
    }

    if (taskEvent) {
      io.to('workspace:feed').emit(taskEvent.event, taskEvent.data);
    }
  }

  return payload;
}

export async function syncUserTeamRoom(app, userId, teamId, action = 'join') {
  const io = app?.get?.('io') || getIO();
  if (!io || !userId || !teamId) return;

  const sockets = await io.in(`user:${String(userId)}`).fetchSockets();
  for (const s of sockets) {
    if (action === 'join') {
      s.join(`team:${String(teamId)}`);
    } else {
      s.leave(`team:${String(teamId)}`);
    }
  }
}
