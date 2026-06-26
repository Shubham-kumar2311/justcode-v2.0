import { Queue, Worker } from 'bullmq';
import { queueConnection } from '../config/queue';
import { logger } from '../utils/logger';

export const notificationQueueName = 'notificationQueue';

export const notificationQueue = new Queue(notificationQueueName, {
  connection: queueConnection,
});

export const notificationWorker = new Worker(
  notificationQueueName,
  async (job) => {
    logger.info(`Processing notification job ${job.id}`);
    // Notification stub
    return { success: true };
  },
  { connection: queueConnection }
);

notificationWorker.on('failed', (job, err) => {
  logger.error(`Notification job ${job?.id} failed`, err);
});
