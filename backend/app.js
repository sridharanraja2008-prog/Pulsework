import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import corsConfig from './config/corsConfig.js';
import helmetConfig from './config/helmetConfig.js';
import logger from './config/logger.js';
import { UPLOAD_DIRECTORY } from './config/uploadConfig.js';
import { sanitizeInput } from './middleware/sanitizeMiddleware.js';
import authRoutes from './routes/authRoutes.js';
import taskRoutes from './routes/taskRoutes.js';
import userRoutes from './routes/userRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import photoRoutes from './routes/photoRoutes.js';
import aiRoutes from './routes/aiRoutes.js';
import activityRoutes from './routes/activityRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import teamRoutes from './routes/teamRoutes.js';
import projectRoutes from './routes/projectRoutes.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmetConfig);
app.use(cors(corsConfig));
app.use(express.json({ limit: '1mb' }));
app.use(sanitizeInput);
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const durationMs = Date.now() - start;
    const logMethod = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    logger[logMethod](`${req.method} ${req.originalUrl} ${res.statusCode} (${durationMs}ms)`, {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      durationMs,
    });
  });
  next();
});
app.use('/uploads', express.static(UPLOAD_DIRECTORY, { index: false }));          
app.use(
  '/api/uploads/files',
  express.static(UPLOAD_DIRECTORY, { index: false, fallthrough: false })
);

app.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'pulseworks-ai-backend',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

app.get(['/api/health', '/health'], (_req, res) => {
  res.status(200).json({
    status: 'ok',
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    dbName: mongoose.connection.name || null,
    timestamp: new Date().toISOString(),
  });
});

app.use(['/api/auth', '/auth'], authRoutes);
app.use(['/api/tasks', '/tasks'], taskRoutes);
app.use(['/api/users', '/users'], userRoutes);
app.use('/api/uploads', uploadRoutes);
app.use(['/api/photos', '/photos'], photoRoutes);
app.use(['/api/ai', '/ai'], aiRoutes);
app.use(['/api/activities', '/activities'], activityRoutes);
app.use(['/api/notifications', '/notifications'], notificationRoutes);
app.use(['/api/teams', '/teams'], teamRoutes);
app.use(['/api/projects', '/projects'], projectRoutes);

app.use((req, res, next) => {
  res.status(404);
  next(new Error(`Route not found: ${req.method} ${req.originalUrl}`));
});

// Express requires all 4 parameters to identify error-handling middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  let statusCode =
    err.statusCode || (res.statusCode && res.statusCode !== 200 ? res.statusCode : 500);
  let message = err.message || 'Internal server error';

  if (err.code === 'LIMIT_FILE_SIZE') {
    statusCode = 413;
    message = `File size must not exceed ${req.uploadMaxSizeMb || 10} MB.`;
  } else if (typeof err.code === 'string' && err.code.startsWith('LIMIT_')) {
    statusCode = 400;
    message = 'Only one file can be uploaded at a time.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((item) => item.message)
      .join('. ');
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate value for unique field';
  }

  logger.error(message, {
    statusCode,
    method: req.method,
    url: req.originalUrl,
    stack: err.stack,
  });

  res.status(statusCode).json({ message });
});

export default app;
