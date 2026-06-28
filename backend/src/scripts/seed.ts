import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { Problem } from '../features/problems/problem.model';
import { Testcase } from '../features/problems/testcase.model';
import { logger } from '../utils/logger';





async function seed() {
  try {
    await mongoose.connect(env.MONGODB_URL);
    logger.info('Connected to MongoDB');

    const problemsPath = path.resolve(process.cwd(), '../problems.json');
    const testcasesPath = path.resolve(process.cwd(), '../testcases.json');

    if (!fs.existsSync(problemsPath) || !fs.existsSync(testcasesPath)) {
      logger.error('problems.json or testcases.json not found in root directory');
      process.exit(1);
    }

    // problems.json is stored as a JSON fragment: `"questions": [...]` without outer braces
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

    // testcases.json is a valid JSON array
    const testcasesList: any[] = JSON.parse(fs.readFileSync(testcasesPath, 'utf8'));

    // Clear existing
    await Problem.deleteMany({});
    await Testcase.deleteMany({});
    logger.info('Cleared existing Problem and Testcase collections');

    const problemMap = new Map<number, mongoose.Types.ObjectId>();

    // Seed Problems
    for (const p of problemsList) {
      const problemId = parseInt(p.problem_id || p.id, 10);
      const frontendId = parseInt(p.frontend_id || p.problem_id || p.id, 10);

      // Parse examples
      const examples = (p.examples || []).map((ex: any, idx: number) => {
        return {
          exampleNum: idx + 1,
          exampleText: ex.example_text || ex.input + '\n' + ex.output || '', // Keep exact text or fallback
          images: [],
        };
      });

      // Constraints: keep as array of strings
      const constraints = Array.isArray(p.constraints)
        ? p.constraints
        : (p.constraints ? [p.constraints] : []);

      const problem = await Problem.create({
        id: problemId,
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
      });

      problemMap.set(problemId, problem._id as mongoose.Types.ObjectId);
      logger.info(`Seeded problem: ${p.title} (id=${problemId})`);
    }

    // Seed Testcases from hiddenTests structure
    for (const tcGroup of testcasesList) {
      const { problemId: rawProblemId, hiddenTests } = tcGroup;
      const problemId = parseInt(String(rawProblemId), 10);
      const mongoId = problemMap.get(problemId);

      if (!mongoId) {
        logger.warn(`Skipping testcases for unknown problemId: ${problemId}`);
        continue;
      }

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
        await Testcase.create({
          problemId: mongoId,
          hiddenTests: hiddenTestsToInsert,
          sampleTests: [],
          isActive: true,
        });
      }

      logger.info(`Seeded ${hiddenTestsToInsert.length} testcases for problem ${problemId}`);
    }

    logger.info('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
