import { Queue } from 'bullmq';
import { queueConnection } from '../config/queue';

export const submissionQueueName = 'submission-queue';

export const submissionQueue = new Queue(submissionQueueName, {
  connection: queueConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 2000 },
    removeOnComplete: 100,
    removeOnFail: 200,
  },
});
