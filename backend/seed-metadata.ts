import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';
import { executionService } from './src/features/execution/execution.service';

async function seed() {
  console.log('Connecting to database...');
  await mongoose.connect(env.MONGODB_URL);
  console.log('Connected.');

  try {
    // Find "Two Sum" problem or the first available problem
    let problem = await Problem.findOne({ title: /Two Sum/i });
    if (!problem) {
      problem = await Problem.findOne();
    }
    
    if (!problem) {
      console.log('No problems found to seed metadata.');
      return;
    }

    console.log(`Found problem: ${problem.title} (${problem._id})`);

    // Add metadata
    problem.metadata = {
      functionName: 'twoSum',
      returnType: 'int[]',
      parameters: [
        { name: 'nums', type: 'long[]' },
        { name: 'target', type: 'long' }
      ],
      requiredHelpers: []
    } as any;
    
    // Set snippet
    problem.codeSnippets.set('javascript', 'function twoSum(nums, target) {\n    \n}');
    problem.codeSnippets.set('cpp', 'class Solution {\npublic:\n    vector<int> twoSum(vector<long long>& nums, long long target) {\n        \n    }\n};');
    problem.codeSnippets.set('java', 'class Solution {\n    public int[] twoSum(long[] nums, long target) {\n        \n    }\n}');
    problem.codeSnippets.set('python', 'class Solution:\n    def twoSum(self, nums, target):\n        pass');

    await problem.save();
    console.log('Added metadata & snippets to problem.');

    // Add testcases
    let testcase = await Testcase.findOne({ problemId: problem._id });
    if (!testcase) {
      testcase = await Testcase.create({ problemId: problem._id, sampleTests: [], hiddenTests: [] });
    }
    
    // Clear existing and set new
    testcase.sampleTests = [
      {
        input: { nums: [2, 7, 11, 15], target: 9 },
        output: [0, 1]
      },
      {
        input: { nums: [3, 2, 4], target: 6 },
        output: [1, 2]
      }
    ] as any;
    
    testcase.hiddenTests = [
      {
        input: { nums: [3, 3], target: 6 },
        output: [0, 1]
      }
    ] as any;
    
    testcase.isActive = true;
    await testcase.save();
    console.log('Added testcases.');
    console.log('Done! You can now test execution on the frontend for problem:', problem.title);

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
  }
}

seed();
