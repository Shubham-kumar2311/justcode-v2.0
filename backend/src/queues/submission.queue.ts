import { Queue, Worker } from 'bullmq';
import { queueConnection } from '../config/queue';
import { logger } from '../utils/logger';

export const submissionQueueName = 'submissionQueue';

export const submissionQueue = new Queue(submissionQueueName, {
  connection: queueConnection,
});

export const submissionWorker = new Worker(
  submissionQueueName,
  async (job) => {
    logger.info(`Processing submission job ${job.id}`);
    // Submission processing logic goes here
    return { success: true };
  },
  { connection: queueConnection }
);

submissionWorker.on('failed', (job, err) => {
  logger.error(`Submission job ${job?.id} failed`, err);
});
