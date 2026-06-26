import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env';
import { Problem } from '../features/problems/problem.model';
import { Testcase } from '../features/problems/testcase.model';
import { logger } from '../utils/logger';

/**
 * Parse example_text to extract input and output strings.
 * Example text format: "Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: ..."
 */
function parseExample(exampleText: string): { input: string; output: string } {
  const lines = exampleText.split('\n');
  const inputLine = lines.find((l) => l.startsWith('Input:'));
  const outputLine = lines.find((l) => l.startsWith('Output:'));
  return {
    input: inputLine ? inputLine.replace(/^Input:\s*/, '').trim() : '',
    output: outputLine ? outputLine.replace(/^Output:\s*/, '').trim() : '',
  };
}

/**
 * Serialize a testcase output value to a string for comparison.
 * Arrays → space-separated, primitives → their string form.
 */
function serializeOutput(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value)) return value.join(' ');
  return String(value);
}

/**
 * Serialize a testcase input object to a multi-line stdin string.
 * Each value in the object becomes a line of stdin.
 * Arrays are space-joined on their line.
 */
function serializeInput(inputObj: Record<string, unknown>): string {
  return Object.values(inputObj)
    .map((val) => {
      if (Array.isArray(val)) return val.join(' ');
      return String(val);
    })
    .join('\n');
}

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

      // Parse examples from example_text format or use existing { input, output } format
      const examples = (p.examples || []).map((ex: any) => {
        if (ex.example_text) return parseExample(ex.example_text);
        return { input: ex.input || '', output: ex.output || '' };
      });

      // Constraints: join array to string if needed
      const constraints = Array.isArray(p.constraints)
        ? p.constraints.join('\n')
        : (p.constraints || '');

      const problem = await Problem.create({
        id: problemId,
        frontend_id: frontendId,
        title: p.title,
        slug: p.problem_slug || p.slug || p.title.toLowerCase().replace(/\s+/g, '-'),
        difficulty: p.difficulty,
        description: p.description || '',
        examples,
        run_test: p.run_test || [],
        constraints,
        input_form: p.input_form || '',
        topics: p.topics || [],
        companies: p.companies || [],
        hints: p.hints || [],
        code_snippets: p.code_snippets || {},
        solution: p.solution || undefined,
        follow_ups: p.follow_ups || [],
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

      let seededCount = 0;
      for (let i = 0; i < hiddenTests.length; i++) {
        const ht = hiddenTests[i];
        if (!ht || ht.output === undefined || ht.output === null) continue;

        const inputStr = typeof ht.input === 'object' && ht.input !== null
          ? serializeInput(ht.input as Record<string, unknown>)
          : String(ht.input ?? '');

        const expectedStr = serializeOutput(ht.output);

        await Testcase.create({
          problemId: mongoId,
          input: inputStr,
          expected_output: expectedStr,
          is_sample: false,
          order: i,
          is_active: true,
        });
        seededCount++;
      }

      logger.info(`Seeded ${seededCount} testcases for problem ${problemId}`);
    }

    logger.info('Database seeded successfully');
    process.exit(0);
  } catch (error) {
    logger.error('Error seeding database:', error);
    process.exit(1);
  }
}

seed();
