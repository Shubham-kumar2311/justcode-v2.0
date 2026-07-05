import mongoose from 'mongoose';
import { env } from './src/config/env';
import { User } from './src/features/users/user.model';
import { userStatsService } from './src/features/users/userStats.service';

async function check() {
  await mongoose.connect(env.MONGODB_URL);
  
  const user = await User.findOne({ username: 'thetechies' });
  
  if (!user) {
    console.log('User "thetechies" not found!');
  } else {
    console.log(`User found: ${user.username} (ID: ${user._id})`);
    const stats = await userStatsService.getUserStats(user._id.toString());
    console.log('STATS FOR thetechies:');
    console.log(JSON.stringify(stats, null, 2));
  }

  process.exit(0);
}
check();
