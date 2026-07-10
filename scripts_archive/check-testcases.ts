import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';

async function check() {
  await mongoose.connect(env.MONGODB_URL);
  
  const problems = await Problem.find();
  console.log(`Found ${problems.length} problems.`);
  
  for (const prob of problems) {
    const tcs = await Testcase.findOne({ problemId: prob._id });
    if (tcs) {
      const sampleCount = tcs.sampleTests?.length || 0;
      const hiddenCount = tcs.hiddenTests?.length || 0;
      console.log(`\nProblem: ${prob.title}`);
      console.log(`ID: ${prob._id}`);
      console.log(`Sample Testcases: ${sampleCount}`);
      console.log(`Hidden Testcases: ${hiddenCount}`);
      console.log(`Total Testcases: ${sampleCount + hiddenCount}`);
    } else {
      console.log(`\nProblem: ${prob.title}`);
      console.log(`No testcase document found.`);
    }
  }
  
  await mongoose.disconnect();
}

check().catch(console.error);
