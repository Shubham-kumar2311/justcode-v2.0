import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';
import { executionService } from './src/features/execution/execution.service';

async function runTest() {
  console.log('Connecting to database...');
  await mongoose.connect(env.MONGODB_URL);
  console.log('Connected.');

  try {
    // 1. Create or find a problem
    let problem = await Problem.findOne({ title: 'Test Two Sum (Execution)' });
    if (!problem) {
      problem = await Problem.create({
        id: 9999,
        frontendId: 9999,
        title: 'Test Two Sum (Execution)',
        slug: 'test-two-sum-execution',
        difficulty: 'Easy',
        description: 'Return indices of the two numbers such that they add up to target.',
        topics: ['Array', 'Hash Table'],
        status: 'published'
      });
      console.log('Created dummy problem:', problem._id);
    } else {
      console.log('Found dummy problem:', problem._id);
    }

    // 2. Add metadata
    problem.metadata = {
      functionName: 'twoSum',
      returnType: 'int[]',
      parameters: [
        { name: 'nums', type: 'int[]' },
        { name: 'target', type: 'int' }
      ],
      requiredHelpers: []
    } as any;
    
    // Set snippet
    problem.codeSnippets.set('javascript', 'function twoSum(nums, target) {\n    \n}');
    await problem.save();
    console.log('Added metadata to problem.');

    // 3. Add testcases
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

    // 4. Run execution
    console.log('\n--- Running Execution (Java) ---');
    const userCode = `
class Solution {
    public int[] twoSum(int[] nums, int target) {
        java.util.Map<Integer, Integer> map = new java.util.HashMap<>();
        for (int i = 0; i < nums.length; i++) {
            int comp = target - nums[i];
            if (map.containsKey(comp)) {
                return new int[] { map.get(comp), i };
            }
            map.put(nums[i], i);
        }
        return new int[0];
    }
}
    `;

    const result = await executionService.runCode(userCode, 'java', problem._id.toString(), 'submit');
    console.log('\nExecution Result:');
    console.log(JSON.stringify(result, null, 2));

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
  }
}

runTest();
