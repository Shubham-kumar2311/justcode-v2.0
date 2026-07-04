import mongoose from 'mongoose';
import { env } from '../config/env';
import { Problem } from '../features/problems/problem.model';
import { User } from '../features/users/user.model';
import { Contest } from '../features/contests/contest.model';
import { ContestRegistration } from '../features/contests/contestRegistration.model';
import { ContestSubmission } from '../features/contests/contestSubmission.model';
import { Submission } from '../features/submissions/submission.model';
import { logger } from '../utils/logger';

async function seedContests() {
  const startTime = Date.now();
  const mongoUrl = process.env.MONGODB_URL || env.MONGODB_URL || 'mongodb://127.0.0.1:27017/justcode';

  try {
    await mongoose.connect(mongoUrl);
    console.log(`Connected to MongoDB at ${mongoUrl}`);

    // 1. Find or create an Admin / Contest Creator user
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      admin = await User.findOne();
    }
    if (!admin) {
      console.log('No user found. Creating default admin creator user...');
      admin = await User.create({
        username: 'contest_master',
        email: 'contests@justcode.io',
        displayName: 'Contest Master',
        role: 'admin',
        emailVerified: true,
      });
    }
    console.log(`Using user [${admin.username}] (${admin._id}) as contest creator.`);

    // 2. Fetch available problems from the database
    const p1 = await Problem.findOne({ frontendId: 1 }) || await Problem.findOne({ title: /Two Sum/i });
    const p2 = await Problem.findOne({ frontendId: 2 }) || await Problem.findOne({ title: /Add Two Numbers/i });
    const p3 = await Problem.findOne({ frontendId: 3 }) || await Problem.findOne({ title: /Longest Substring/i });
    const p4 = await Problem.findOne({ frontendId: 4 }) || await Problem.findOne({ title: /Median of Two Sorted/i });
    const p5 = await Problem.findOne({ frontendId: 5 }) || await Problem.findOne({ title: /Longest Palindromic/i });

    const allProblems = [p1, p2, p3, p4, p5].filter(Boolean) as any[];
    if (allProblems.length === 0) {
      const anyProblems = await Problem.find().limit(5);
      allProblems.push(...anyProblems);
    }

    if (allProblems.length === 0) {
      console.error('ERROR: No problems found in the database. Please seed problems first (npm run seed:local or npm run seed).');
      process.exit(1);
    }
    console.log(`Found ${allProblems.length} problem(s) to attach to contests.`);

    // 3. Define Contest data (Active, Upcoming, Ended)
    const now = Date.now();
    const contestsData = [
      {
        title: 'Weekly Contest 401',
        description: 'Welcome to Weekly Contest 401! Compete against developers worldwide. Solve 4 algorithmic challenges of increasing difficulty within 3 hours.',
        startTime: new Date(now - 60 * 60 * 1000), // Started 1 hour ago
        endTime: new Date(now + 2 * 60 * 60 * 1000), // Ends in 2 hours
        duration: 180,
        problemIds: allProblems.slice(0, Math.min(4, allProblems.length)).map(p => p._id),
        createdBy: admin._id,
        status: 'active' as const,
        rules: 'Standard ICPC scoring rules apply. Each incorrect submission adds a 20-minute penalty time.',
        scoringType: 'icpc' as const,
      },
      {
        title: 'Biweekly Contest 134',
        description: 'Join us for Biweekly Contest 134! Test your data structure and algorithm skills with fresh problems tailored for competitive programmers.',
        startTime: new Date(now + 48 * 60 * 60 * 1000), // Starts in 2 days
        endTime: new Date(now + 51 * 60 * 60 * 1000), // Ends in 2 days + 3 hours
        duration: 180,
        problemIds: allProblems.slice(0, Math.min(3, allProblems.length)).map(p => p._id),
        createdBy: admin._id,
        status: 'upcoming' as const,
        rules: 'IOI scoring rules apply. Partial credit is awarded based on the percentage of testcases passed.',
        scoringType: 'ioi' as const,
      },
      {
        title: 'Weekly Contest 400 (Milestone Special)',
        description: 'Our milestone 400th weekly contest! A look back at classic algorithmic challenges and dynamic programming.',
        startTime: new Date(now - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        endTime: new Date(now - 5 * 24 * 60 * 60 * 1000 + 2 * 60 * 60 * 1000), // 2 hours duration
        duration: 120,
        problemIds: allProblems.slice(0, Math.min(2, allProblems.length)).map(p => p._id),
        createdBy: admin._id,
        status: 'ended' as const,
        rules: 'Standard ICPC scoring rules apply.',
        scoringType: 'icpc' as const,
      }
    ];

    const createdContests = [];
    for (const cData of contestsData) {
      const contest = await Contest.findOneAndUpdate(
        { title: cData.title },
        { $set: cData },
        { upsert: true, new: true }
      );
      createdContests.push(contest);
      console.log(`Upserted Contest: [${contest.status.toUpperCase()}] ${contest.title} (${contest._id})`);
    }

    // 4. Create Simulated Users for Leaderboards
    const simUsernames = ['alex_wizard', 'beta_coder', 'code_ninja', 'algo_queen'];
    const simUsers = [];
    for (const username of simUsernames) {
      let u = await User.findOne({ username });
      if (!u) {
        u = await User.create({
          username,
          email: `${username}@justcode.io`,
          displayName: username.replace('_', ' ').toUpperCase(),
          role: 'user',
          emailVerified: true,
        });
      }
      simUsers.push(u);
    }
    console.log(`Prepared ${simUsers.length} simulated users for contest leaderboards.`);

    // 5. Register Users and Add Sample Submissions for Active & Ended Contests
    for (const contest of createdContests) {
      if (contest.status === 'upcoming') continue;

      // Register users
      for (const user of simUsers) {
        await ContestRegistration.findOneAndUpdate(
          { contestId: contest._id, userId: user._id },
          { $set: { registeredAt: new Date(contest.startTime.getTime() - 1000 * 60 * 30) } },
          { upsert: true }
        );
      }

      // Add dummy submissions & leaderboard scores
      const sampleScores = [100, 85, 60, 40];
      const samplePenalties = [15, 30, 45, 60];

      for (let i = 0; i < simUsers.length; i++) {
        const user = simUsers[i];
        const problem = allProblems[i % allProblems.length];
        if (!problem) continue;

        // Create a dummy submission record
        let sub = await Submission.findOne({ userId: user._id, problemId: problem._id });
        if (!sub) {
          sub = await Submission.create({
            userId: user._id,
            problemId: problem._id,
            code: '// Solved during contest arena',
            language: 'javascript',
            status: 'ACCEPTED',
            verdict: 'ACCEPTED',
            score: sampleScores[i],
            runtime: 42,
            memory: 38400,
            totalTestcases: 10,
            passedTestcases: 10,
            submittedAt: new Date(contest.startTime.getTime() + samplePenalties[i] * 60000),
          });
        }

        // Create contest submission
        await ContestSubmission.findOneAndUpdate(
          { contestId: contest._id, userId: user._id, problemId: problem._id },
          {
            $set: {
              submissionId: sub._id,
              score: sampleScores[i],
              penalty: samplePenalties[i],
              submittedAt: sub.submittedAt,
            }
          },
          { upsert: true }
        );
      }
      console.log(`Populated leaderboard submissions for contest: ${contest.title}`);
    }

    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    console.log('\n--- Contest Seeding Summary ---');
    console.log(`Contests Upserted: ${createdContests.length}`);
    console.log(`Simulated Competitors: ${simUsers.length}`);
    console.log(`Total Execution Time: ${totalTime}s`);
    console.log('-------------------------------\n');

    process.exit(0);
  } catch (error) {
    console.error('Error seeding contests:', error);
    process.exit(1);
  }
}

seedContests();
