import fs from 'node:fs';
import { join } from 'node:path';
import { env } from 'node:process';
import { fileURLToPath } from 'node:url';
import winston from 'winston';

export const LOG_DIRECTORY = fileURLToPath(new URL('../logs', import.meta.url));

if (!fs.existsSync(LOG_DIRECTORY)) {
  fs.mkdirSync(LOG_DIRECTORY, { recursive: true });
}

const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({ format: 'HH:mm:ss' }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    const metaKeys = Object.keys(meta).filter((k) => k !== 'stack');
    const metaText = metaKeys.length > 0 ? ` ${JSON.stringify(meta)}` : '';
    const stackText = meta.stack ? `\n${meta.stack}` : '';
    return `[${timestamp}] ${level}: ${message}${metaText}${stackText}`;
  })
);

const logger = winston.createLogger({
  level: env.LOG_LEVEL || 'info',
  defaultMeta: { service: 'pulseworks-ai-backend' },
  transports: [
    new winston.transports.File({
      filename: join(LOG_DIRECTORY, 'error.log'),
      level: 'error',
      format: fileFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
    new winston.transports.File({
      filename: join(LOG_DIRECTORY, 'combined.log'),
      format: fileFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 5,
    }),
  ],
});

if (env.NODE_ENV !== 'test') {
  logger.add(
    new winston.transports.Console({
      format: env.NODE_ENV === 'production' ? fileFormat : consoleFormat,
    })
  );
}

export default logger;
