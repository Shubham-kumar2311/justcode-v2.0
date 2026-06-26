import morgan from 'morgan';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const stream = {
  // Use the http severity
  write: (message: string) => logger.info(message.trim()),
};

const skip = () => {
  return env.NODE_ENV === 'test';
};

// Morgan format: method url status response-time ms - res[content-length]
export const requestLogger = morgan(
  ':method :url :status :res[content-length] - :response-time ms',
  { stream, skip }
);
