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

const origins = Array.from(new Set([...defaultOrigins, ...configuredOrigins]));

const corsConfig = {
  origin: origins,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

export default corsConfig;
