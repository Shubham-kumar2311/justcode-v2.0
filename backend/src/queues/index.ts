import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { submissionQueue } from './submission.queue';
import { notificationQueue } from './notification.queue';
import { BullMQExecutionQueue } from '../features/execution/execution.bullmq';
import { executionQueue } from '../features/execution/execution.queue';

const serverAdapter = new ExpressAdapter();
serverAdapter.setBasePath('/api/admin/queues');

createBullBoard({
  queues: [
    new BullMQAdapter(submissionQueue),
    new BullMQAdapter(notificationQueue),
    // executionQueue is an instance of BullMQExecutionQueue which wraps the actual Queue.
    // To expose the internal queue, we can add a getter for it.
    new BullMQAdapter((executionQueue as BullMQExecutionQueue).getQueue()),
  ],
  serverAdapter: serverAdapter,
});

export const bullBoardRouter = serverAdapter.getRouter();
