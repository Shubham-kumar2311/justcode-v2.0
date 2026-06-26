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

    const problemsData = JSON.parse(fs.readFileSync(problemsPath, 'utf8'));
    const testcasesData = JSON.parse(fs.readFileSync(testcasesPath, 'utf8'));

    // Clear existing
    await Problem.deleteMany({});
    await Testcase.deleteMany({});
    logger.info('Cleared existing collections');

    const problemMap = new Map();

    // Map problems.json fields to enriched Problem schema
    for (const p of problemsData) {
      const problem = await Problem.create({
        id: p.id,
        frontend_id: p.frontend_id || p.id,
        title: p.title,
        slug: p.slug,
        difficulty: p.difficulty,
        description: p.description,
        examples: p.examples || [],
        run_test: p.run_test || [],
        constraints: p.constraints || '',
        input_form: p.input_form || '',
        topics: p.topics || [],
        companies: p.companies || [],
        hints: p.hints || [],
        code_snippets: p.code_snippets || {},
        solution: p.solution,
        follow_ups: p.follow_ups || [],
        status: 'published',
      });
      problemMap.set(p.id, problem._id);
    }

    // Map testcases.json to Testcase collection
    for (const t of testcasesData) {
      const problemId = problemMap.get(t.problemId);
      if (!problemId) {
        logger.warn(`Skipping testcase for unknown problemId: ${t.problemId}`);
        continue;
      }
      
      await Testcase.create({
        problemId: problemId,
        input: t.input,
        expected_output: t.expected_output,
        is_sample: t.is_sample || false,
        explanation: t.explanation,
        order: t.order || 0,
        is_active: true,
      });
    }

    logger.info('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
