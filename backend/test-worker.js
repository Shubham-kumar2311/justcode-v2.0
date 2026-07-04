require('dotenv').config({ path: 'e:/JUSTCODE/.env' });
const mongoose = require('mongoose');
const { Queue } = require('bullmq');

async function main() {
  await mongoose.connect(process.env.MONGODB_URL);
  console.log('Connected to MongoDB');

  const Submission = mongoose.model('Submission', new mongoose.Schema({
    userId: mongoose.Schema.Types.ObjectId,
    problemId: mongoose.Schema.Types.ObjectId,
    code: String,
    language: String,
    status: { type: String, default: 'PENDING' },
    verdict: { type: String, default: null },
    submittedAt: { type: Date, default: Date.now },
  }, { strict: false, timestamps: true }));

  // Find a working problem
  const Problem = mongoose.model('Problem', new mongoose.Schema({}, { strict: false }));
  const problem = await Problem.findOne({});
  if (!problem) { console.error('No problems found'); return; }
  console.log('Using problem:', problem._id, problem.title);

  // Find a user
  const User = mongoose.model('User', new mongoose.Schema({}, { strict: false }));
  const user = await User.findOne({ role: 'user' });
  if (!user) { console.error('No users found'); return; }
  console.log('Using user:', user._id, user.username);

  // Create a test submission
  const sub = await Submission.create({
    userId: user._id,
    problemId: problem._id,
    code: 'class Solution { public int[] twoSum(int[] nums, int target) { return new int[]{0, 1}; } }',
    language: 'java',
    status: 'PENDING',
  });
  console.log('Created submission:', sub._id);

  // Enqueue it
  const queue = new Queue('submission-queue', {
    connection: { url: process.env.REDIS_URL || 'redis://localhost:6379' }
  });
  await queue.add('judge-submission', { submissionId: sub._id.toString() }, {
    jobId: sub._id.toString(),
  });
  console.log('Enqueued to BullMQ. Waiting 15s for result...');
  await queue.close();
  
  // Wait and check
  await new Promise(r => setTimeout(r, 15000));
  
  const updated = await Submission.findById(sub._id).lean();
  console.log('\nResult:');
  console.log('  status:', updated.status);
  console.log('  verdict:', updated.verdict);
  console.log('  runtime:', updated.runtime);

  await mongoose.disconnect();
}
main().catch(e => { console.error(e.message); process.exit(1); });
