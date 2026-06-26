import winston from 'winston';
import { env } from '../config/env';

const { combine, timestamp, printf, colorize, errors, json } = winston.format;

const sensitiveKeys = ['password', 'token', 'accesstoken', 'refreshtoken', 'cookie', 'authorization'];

const maskSensitiveData = winston.format((info) => {
  const scrub = (obj: Record<string, unknown> | any) => {
    if (!obj || typeof obj !== 'object') return;
    for (const key of Object.keys(obj)) {
      if (sensitiveKeys.some(k => key.toLowerCase().includes(k))) {
        obj[key] = '***';
      } else if (typeof obj[key] === 'object') {
        scrub(obj[key]);
      }
    }
  };
  // We clone to avoid mutating the original object passed to logger
  const clone = JSON.parse(JSON.stringify(info));
  scrub(clone);
  
  // Restore properties that are lost in JSON stringify (like Error stack)
  if (info instanceof Error) {
    clone.stack = info.stack;
    clone.message = info.message;
  }
  
  return Object.assign(info, clone);
});

// Format for development: colorized, readable
const devFormat = printf(({ level, message, timestamp, stack, ...meta }) => {
  const metaString = Object.keys(meta).length ? JSON.stringify(meta) : '';
  return `${timestamp} [${level}]: ${stack || message} ${metaString}`;
});

// Create the Winston logger
export const logger = winston.createLogger({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    maskSensitiveData(), // Scrub sensitive data
    errors({ stack: env.NODE_ENV !== 'production' }), // Capture stack traces in non-production
    timestamp(),
    env.NODE_ENV === 'production' 
      ? json() // Structured JSON logging for production
      : combine(colorize(), devFormat)
  ),
  transports: [
    new winston.transports.Console()
  ],
});
