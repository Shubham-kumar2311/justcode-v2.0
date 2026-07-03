import mongoose from 'mongoose';
import { env } from './src/config/env';
import { executionService } from './src/features/execution/execution.service';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';

async function test500() {
  await mongoose.connect(env.MONGODB_URL);
  
  const problem = await Problem.findOne({ title: /Two Sum/i });
  if (!problem) throw new Error('No problem found');
  
  let testcaseDoc = await Testcase.findOne({ problemId: problem._id });
  if (!testcaseDoc) throw new Error('No testcases found');
  
  console.log('Original hidden testcase count:', testcaseDoc.hiddenTests.length);
  
  // Generate 500 hidden testcases
  const hugeHiddenTests = [];
  for (let i = 0; i < 500; i++) {
    // nums: [i, i+1], target: 2i+1 -> output: [0, 1]
    hugeHiddenTests.push({
      input: { nums: [i, i + 1], target: (2 * i) + 1 },
      output: [0, 1]
    });
  }
  
  testcaseDoc.hiddenTests = hugeHiddenTests as any;
  await testcaseDoc.save();
  
  console.log('Saved 500 testcases to the database!');
  
  const code = `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        for (int i=0; i<nums.length; i++) {
            for (int j=i+1; j<nums.length; j++) {
                if (nums[i] + nums[j] == target) {
                    return new int[]{i, j};
                }
            }
        }
        return new int[]{-1, -1};
    }
}
  `;
  
  try {
    console.log('Running code against 500 testcases...');
    const startTime = Date.now();
    const result = await executionService.runCode(code, 'java', problem._id.toString(), 'submit');
    const elapsed = Date.now() - startTime;
    
    const passed = result.testCaseResults.filter(tc => tc.passed).length;
    console.log(`Execution completed in ${elapsed}ms!`);
    console.log(`Passed ${passed}/${result.testCaseResults.length} testcases.`);
    console.log(`Submission Status: ${result.submissionStatus}`);
    console.log(`Runtime: ${result.runtimeMs}ms, Memory: ${result.memoryKB}KB`);
    
  } catch (err) {
    console.error('Execution failed:', err);
  } finally {
    // Restore original
    testcaseDoc.hiddenTests = [
      {
        input: { nums: [3, 3], target: 6 },
        output: [0, 1]
      }
    ] as any;
    await testcaseDoc.save();
    console.log('Restored original testcases.');
    
    await mongoose.disconnect();
    process.exit(0);
  }
}

test500();
