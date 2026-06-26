import { Queue, Worker, QueueEvents } from 'bullmq';
import { queueConnection } from '../../config/queue';
import { ExecutionProvider, ExecutionResult } from './execution.types';
import { ExecutionJob, ExecutionQueue } from './execution.queue';
import { env } from '../../config/env';
import { Judge0Provider } from './providers/judge0.provider';
import { DockerProvider } from './providers/docker.provider';
import { logger } from '../../utils/logger';

export class BullMQExecutionQueue implements ExecutionQueue {
  private queue: Queue;
  private queueEvents: QueueEvents;
  private worker: Worker;
  private provider: ExecutionProvider;

  constructor() {
    const queueName = 'executionQueue';
    this.queue = new Queue(queueName, { connection: queueConnection });
    this.queueEvents = new QueueEvents(queueName, { connection: queueConnection });
    
    // We instantiate the provider here since we can't serialize it over Redis
    this.provider = env.EXECUTION_PROVIDER === 'judge0' ? new Judge0Provider() : new DockerProvider();

    this.worker = new Worker(
      queueName,
      async (job) => {
        const executionJob = job.data as ExecutionJob;
        return await this.provider.execute(executionJob);
      },
      { connection: queueConnection }
    );

    this.worker.on('failed', (job, err) => {
      logger.error(`Execution job ${job?.id} failed`, err);
    });
  }

  public getQueue(): Queue {
    return this.queue;
  }

  public async enqueue(job: ExecutionJob, _provider: ExecutionProvider): Promise<ExecutionResult> {
    // Add job to BullMQ
    const bullJob = await this.queue.add('run-code', job);
    
    // Wait for the job to complete and return the result
    const result = await bullJob.waitUntilFinished(this.queueEvents);
    return result as ExecutionResult;
  }
}
