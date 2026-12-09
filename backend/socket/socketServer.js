import { Server } from 'socket.io';
import corsConfig from '../config/corsConfig.js';
import logger from '../config/logger.js';
import {
  extractTokenFromHeaders,
  verifyJwtAndLoadUser,
} from '../middleware/authMiddleware.js';
import Team from '../models/Team.js';

let ioInstance = null;

export function getIO() {
  return ioInstance;
}

export function initSocketServer(httpServer, app) {
  const io = new Server(httpServer, {
    cors: {
      origin: corsConfig.origin,
      credentials: true,
      methods: ['GET', 'POST'],
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookieToken = extractTokenFromHeaders(socket.handshake.headers || {});
      const authToken = socket.handshake.auth?.token || '';
      const token = cookieToken || authToken;
      const user = await verifyJwtAndLoadUser(token);
      socket.user = user;
      return next();
    } catch (err) {
      logger.warn('Socket authentication failed', { error: err.message });
      return next(new Error(err.message || 'Authentication error'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = String(socket.user._id);
    logger.info('Socket connected', { socketId: socket.id, userId, role: socket.user.role });

    socket.join('workspace:feed');
    socket.join(`user:${userId}`);
    if (socket.user.role === 'admin') {
      socket.join('role:admin');
    }

    try {
      const teams = await Team.find({ members: socket.user._id }).select('_id');
      for (const team of teams) {
        socket.join(`team:${team._id}`);
      }
    } catch {
      // Ignore room join errors on transient DB states
    }

    socket.on('team:join', async (teamId) => {
      if (!teamId) return;
      try {
        const isMember = await Team.exists({ _id: teamId, members: socket.user._id });
        if (isMember || socket.user.role === 'admin') {
          socket.join(`team:${teamId}`);
        }
      } catch {
        // Ignore invalid teamId
      }
    });

    socket.on('team:leave', (teamId) => {
      if (teamId) {
        socket.leave(`team:${teamId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      logger.info('Socket disconnected', { socketId: socket.id, userId, reason });
    });
  });

  ioInstance = io;
  if (app) {
    app.set('io', io);
  }
  return io;
}
