import { connectToMongoDB } from './src/config/db';
import { Submission } from './src/features/submissions/submission.model';
import Redis from 'ioredis';

async function main() {
  await connectToMongoDB();
  
  // Find the latest submission
  const latestSubmission = await Submission.findOne().sort({ createdAt: -1 });
  if (!latestSubmission) {
    console.log('No submissions found');
    process.exit(1);
  }
  
  console.log('Found latest submission:', latestSubmission._id.toString());
  console.log('User ID:', latestSubmission.userId.toString());
  
  const r = new Redis('redis://localhost:6379');
  
  console.log('Publishing socket emit to redis...');
  
  await r.publish('socket:emit', JSON.stringify({
    room: `user:${latestSubmission.userId.toString()}`,
    event: 'submission:status_update',
    data: {
      submissionId: latestSubmission._id.toString(),
      status: 'RUNNING'
    }
  }));
  
  console.log('Published! Waiting 2 seconds...');
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  await r.publish('socket:emit', JSON.stringify({
    room: `user:${latestSubmission.userId.toString()}`,
    event: 'submission:status_update',
    data: {
      submissionId: latestSubmission._id.toString(),
      status: 'ACCEPTED',
      verdict: 'ACCEPTED',
      passedTestcases: 59,
      totalTestcases: 59,
      runtimeMs: 1234,
      memoryKB: 4567,
    }
  }));
  
  console.log('Published ACCEPTED! Done.');
  process.exit(0);
}

main().catch(console.error);
