import mongoose from 'mongoose';
import { env } from './src/config/env';
import { UserStats } from './src/features/users/userStats.model';
import { Submission } from './src/features/submissions/submission.model';

async function check() {
  await mongoose.connect(env.MONGODB_URL);
  
  // Find all stats
  const stats = await UserStats.find({});
  console.log('USER STATS:');
  console.log(JSON.stringify(stats, null, 2));

  // Find all submissions
  const subs = await Submission.find({}, 'userId problemId status verdict createdAt isSubmit').sort({ createdAt: -1 }).limit(10);
  console.log('\nRECENT SUBMISSIONS:');
  console.log(JSON.stringify(subs, null, 2));

  process.exit(0);
}
check();
