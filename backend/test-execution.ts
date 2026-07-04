import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';
import { executionService } from './src/features/execution/execution.service';
import { Contest } from './src/features/contests/contest.model';
import { User } from './src/features/users/user.model';
import { ContestSubmission } from './src/features/contests/contestSubmission.model';
import { updateContestStandingAfterVerdict } from './src/features/contests/contest.controller';
import { userStatsService } from './src/features/users/userStats.service';
import { achievementService } from './src/features/achievements/achievement.service';
import { leaderboardService } from './src/features/leaderboard/leaderboard.service';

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

    console.log('\n--- Testing Contest Submission Standing Update ---');
    let user = await User.findOne({ email: 'testuser_contest@example.com' });
    if (!user) {
      user = await User.create({
        username: 'testuser_contest',
        email: 'testuser_contest@example.com',
        password: 'Password123!',
        role: 'user'
      });
    }

    let contest = await Contest.findOne({ title: 'Test Execution Contest' });
    if (!contest) {
      contest = await Contest.create({
        title: 'Test Execution Contest',
        description: 'Test Contest for execution',
        startTime: new Date(Date.now() - 3600000),
        endTime: new Date(Date.now() + 3600000),
        duration: 120,
        status: 'active',
        problemIds: [problem._id],
        createdBy: user._id
      });
    }

    const dummySubmissionId = new mongoose.Types.ObjectId();
    const contestSub = await ContestSubmission.create({
      contestId: contest._id,
      userId: user._id,
      problemId: problem._id,
      submissionId: dummySubmissionId,
      verdict: null,
      score: 0,
      penalty: 10,
      submittedAt: new Date()
    });

    console.log('Created ContestSubmission:', contestSub._id);
    console.log('Calling updateContestStandingAfterVerdict...');
    await updateContestStandingAfterVerdict(contestSub._id.toString(), 'ACCEPTED');
    console.log('Successfully updated contest standing!');

    console.log('Calling userStatsService.recordSolve...');
    await userStatsService.recordSolve(user._id, problem._id, problem.difficulty);
    console.log('Calling achievementService.checkAchievements...');
    await achievementService.checkAchievements(user._id.toString());
    console.log('Calling leaderboardService.updateScore...');
    await leaderboardService.updateScore(user._id.toString(), 1);
    console.log('All services executed successfully without crashing!');

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
    console.log('Disconnected.');
  }
}

runTest();
