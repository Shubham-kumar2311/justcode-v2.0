import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';

async function add500() {
  await mongoose.connect(env.MONGODB_URL);
  
  // Find the first Two Sum problem
  const problem = await Problem.findOne({ title: /Two Sum/i });
  if (!problem) throw new Error('No problem found');
  
  let testcaseDoc = await Testcase.findOne({ problemId: problem._id });
  if (!testcaseDoc) throw new Error('No testcases found for this problem');
  
  console.log('Original hidden testcase count:', testcaseDoc.hiddenTests.length);
  
  // Keep the original hidden tests, and append 500 more
  const originalHidden = testcaseDoc.hiddenTests || [];
  const hugeHiddenTests = [...originalHidden];
  
  for (let i = 1; i <= 500; i++) {
    hugeHiddenTests.push({
      input: { nums: [i, i + 1], target: (2 * i) + 1 },
      output: [0, 1]
    } as any);
  }
  
  testcaseDoc.hiddenTests = hugeHiddenTests as any;
  await testcaseDoc.save();
  
  console.log(`Added 500 testcases! Total hidden testcases: ${testcaseDoc.hiddenTests.length}`);
  console.log(`Total sample testcases: ${testcaseDoc.sampleTests.length}`);
  console.log(`Now you can click 'Submit' on the frontend to test ${testcaseDoc.hiddenTests.length + testcaseDoc.sampleTests.length} testcases!`);
  
  await mongoose.disconnect();
}

add500().catch(console.error);
