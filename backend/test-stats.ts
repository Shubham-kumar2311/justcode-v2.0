import mongoose from 'mongoose';
import { env } from './src/config/env';
import { userStatsService } from './src/features/users/userStats.service';

async function check() {
  await mongoose.connect(env.MONGODB_URL);
  
  const stats1 = await userStatsService.getUserStats('6a47a24156870c83151964fa');
  console.log('STATS FOR USER 1:');
  console.log(JSON.stringify(stats1, null, 2));

  process.exit(0);
}
check();
