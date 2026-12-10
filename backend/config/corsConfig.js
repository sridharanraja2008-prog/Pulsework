import { env } from 'node:process';

const defaultOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'https://pulsework-5q9ruqkz8-pro-f73e.vercel.app',
];

const configuredOrigins = (env.CLIENT_URL || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = new Set([...defaultOrigins, ...configuredOrigins]);

const corsConfig = {
  origin(requestOrigin, callback) {
    if (!requestOrigin) {
      return callback(null, true);
    }

    const normalized = requestOrigin.replace(/\/+$/, '');
    if (
      allowedOrigins.has(normalized) ||
      /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)
    ) {
      return callback(null, true);
    }

    return callback(new Error(`CORS blocked origin: ${requestOrigin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

export default corsConfig;
