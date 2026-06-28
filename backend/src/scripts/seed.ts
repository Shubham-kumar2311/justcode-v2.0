import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { Problem } from '../features/problems/problem.model';
import { Testcase } from '../features/problems/testcase.model';
import { logger } from '../utils/logger';

async function seed() {
  const startTime = Date.now();

  try {
    await mongoose.connect(env.MONGODB_URL);
    logger.info('Connected to MongoDB');

    const problemsPath = path.resolve(process.cwd(), 'data/problems.json');
    const testcasesPath = path.resolve(process.cwd(), 'data/testcases.json');

    if (!fs.existsSync(problemsPath) || !fs.existsSync(testcasesPath)) {
      logger.error(`problems.json or testcases.json not found in data directory: ${problemsPath}`);
      process.exit(1);
    }

    // Load problems.json
    const rawProblems = fs.readFileSync(problemsPath, 'utf8').trim();
    let parsedProblems: any;
    try {
      parsedProblems = JSON.parse(`{${rawProblems}}`);
    } catch {
      parsedProblems = JSON.parse(rawProblems);
    }
    const problemsList: any[] = Array.isArray(parsedProblems)
      ? parsedProblems
      : (parsedProblems.questions ?? []);

    // Load testcases.json
    const testcasesList: any[] = JSON.parse(fs.readFileSync(testcasesPath, 'utf8'));



    // 1. Seed Problems
    const problemOps: any[] = problemsList.map(p => {
      const problemId = parseInt(p.problem_id || p.id, 10);
      const frontendId = parseInt(p.frontend_id || p.problem_id || p.id, 10);

      const examples = (p.examples || []).map((ex: any, idx: number) => ({
        exampleNum: idx + 1,
        exampleText: ex.example_text || ex.input + '\n' + ex.output || '',
        images: [],
      }));

      const constraints = Array.isArray(p.constraints)
        ? p.constraints
        : (p.constraints ? [p.constraints] : []);

      return {
        updateOne: {
          filter: { id: problemId },
          update: {
            $set: {
              frontendId: frontendId,
              title: p.title,
              slug: p.problem_slug || p.slug || p.title.toLowerCase().replace(/\s+/g, '-'),
              difficulty: p.difficulty,
              description: p.description || '',
              examples,
              constraints,
              topics: p.topics || [],
              companies: p.companies || [],
              hints: p.hints || [],
              codeSnippets: p.code_snippets || {},
              solution: p.solution || undefined,
              followUps: p.follow_ups || [],
              acceptanceRate: p.acceptance_rate || 0,
              totalSubmissions: p.total_submissions || 0,
              totalAccepted: p.total_accepted || 0,
              isPremium: p.is_premium || false,
              likes: p.likes || 0,
              dislikes: p.dislikes || 0,
              status: 'published',
            }
          },
          upsert: true,
        }
      };
    });

    let problemsUpserted = 0;
    let problemsUpdated = 0;
    
    if (problemOps.length > 0) {
      const BATCH_SIZE = 100;
      for (let i = 0; i < problemOps.length; i += BATCH_SIZE) {
        const chunk = problemOps.slice(i, i + BATCH_SIZE);
        const problemResult = await Problem.bulkWrite(chunk);
        problemsUpserted += problemResult.upsertedCount || 0;
        problemsUpdated += problemResult.modifiedCount || 0;
      }
    }
    
    logger.info(`Bulk write problems: ${problemsUpserted} upserted, ${problemsUpdated} updated`);

    // Fetch all problems to build problem_id -> _id mapping
    const allProblems = await Problem.find({}, { id: 1, _id: 1 }).lean();
    const problemMap = new Map<number, mongoose.Types.ObjectId>();
    for (const p of allProblems) {
      problemMap.set(p.id, p._id as mongoose.Types.ObjectId);
    }

    // 2. Seed Testcases
    const testcaseOps: any[] = [];
    
    for (const tcGroup of testcasesList) {
      const problemId = parseInt(String(tcGroup.problemId), 10);
      const mongoId = problemMap.get(problemId);

      if (!mongoId) {
        logger.warn(`Skipping testcases for unknown problemId: ${problemId}`);
        continue;
      }

      const hiddenTests = tcGroup.hiddenTests;
      if (!Array.isArray(hiddenTests)) continue;

      const hiddenTestsToInsert = [];
      for (let i = 0; i < hiddenTests.length; i++) {
        const ht = hiddenTests[i];
        if (!ht || ht.output === undefined || ht.output === null) continue;

        hiddenTestsToInsert.push({
          input: ht.input,
          output: ht.output,
        });
      }

      if (hiddenTestsToInsert.length > 0) {
        testcaseOps.push({
          updateOne: {
            filter: { problemId: mongoId },
            update: {
              $set: {
                hiddenTests: hiddenTestsToInsert,
                isActive: true,
              },
              $setOnInsert: { sampleTests: [] }
            },
            upsert: true,
          }
        });
      }
    }

    let testcasesUpserted = 0;
    let testcasesUpdated = 0;

    if (testcaseOps.length > 0) {
      const BATCH_SIZE = 100;
      for (let i = 0; i < testcaseOps.length; i += BATCH_SIZE) {
        const chunk = testcaseOps.slice(i, i + BATCH_SIZE);
        const testcaseResult = await Testcase.bulkWrite(chunk);
        testcasesUpserted += testcaseResult.upsertedCount || 0;
        testcasesUpdated += testcaseResult.modifiedCount || 0;
      }
    }

    logger.info(`Bulk write testcases: ${testcasesUpserted} upserted, ${testcasesUpdated} updated`);



    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    
    // Summary
    console.log('\n--- Seeding Summary ---');
    console.log(`Problems Inserted/Updated: ${problemsUpserted + problemsUpdated} (Upserted: ${problemsUpserted}, Updated: ${problemsUpdated})`);
    console.log(`Testcases Inserted/Updated: ${testcasesUpserted + testcasesUpdated} (Upserted: ${testcasesUpserted}, Updated: ${testcasesUpdated})`);
    console.log(`Total Execution Time: ${totalTime}s`);
    console.log('-----------------------\n');

    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
