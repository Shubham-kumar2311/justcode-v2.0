import crypto from 'crypto';
import { ExecutionProvider, ExecutionRequest, ExecutionResult } from './execution.types';
import { Judge0Provider } from './providers/judge0.provider';
import { DockerProvider } from './providers/docker.provider';
import { executionQueue } from './execution.queue';
import { env } from '../../config/env';
import { Problem, IProblemMetadata } from '../problems/problem.model';
import { Testcase } from '../problems/testcase.model';
import { NotFoundError, AppError } from '../../shared/errors';
import { LANGUAGE_MAP } from '../../shared/constants/languages';
import { compareOutput } from './sandbox/comparator';
import { composeSource } from './CodeComposer';
import { serializeAllTestCases } from './generator/StdinSerializer';
import { serializeExpectedOutput } from './generator/OutputSerializer';
import { parseDriverOutput } from './generator/OutputParser';

// ─── Result Types ─────────────────────────────────────────────────────────────

export interface TestCaseResult {
  input: any;
  expectedOutput: string;
  actualOutput: string | null;
  passed: boolean;
  error: string | null;
}

export interface RunCodeResult {
  testCaseResults: TestCaseResult[];
  submissionStatus: string;
  compilationError?: string | null;
  runtimeMs?: number;
  memoryKB?: number;
}

export interface RunFreeformResult {
  stdout: string | null;
  stderr: string | null;
  compileOutput: string | null;
  statusId: number;
  statusDescription: string;
  runtimeMs: number;
  memoryKB: number;
}

// ─── Execution Service ────────────────────────────────────────────────────────

export class ExecutionService {
  private provider: ExecutionProvider;

  constructor() {
    this.provider = env.EXECUTION_PROVIDER === 'judge0'
      ? new Judge0Provider()
      : new DockerProvider();
  }

  /**
   * Executes user code against all test cases for a problem.
   *
   * Optimised flow:
   *  1. Fetch problem metadata + test cases (one DB read each).
   *  2. Compose the full source file ONCE  (imports + helpers + userCode + driver).
   *  3. Pack all test cases into ONE stdin string.
   *  4. Spin up ONE Docker container → compile ONCE → run ONCE with all tests.
   *  5. Split the stdout into per-test-case results.
   *  6. Compare each result against the expected output.
   *
   * @param code       The user's Solution class/function (no main, no imports)
   * @param language   One of: 'java' | 'cpp' | 'python' | 'javascript'
   * @param problemId  MongoDB ObjectId of the problem
   * @param mode       'run' uses sampleTests only; 'submit' uses all hidden tests
   */
  public async runCode(
    code: string,
    language: string,
    problemId: string,
    mode: 'run' | 'submit' = 'run'
  ): Promise<RunCodeResult> {

    // ── 1. Provider availability check ────────────────────────────────────────
    const isAvailable = await this.provider.isAvailable();
    if (!isAvailable) {
      throw new AppError('Execution provider is not configured or unavailable', 503);
    }

    // ── 2. Fetch problem + metadata ───────────────────────────────────────────
    const problem = await Problem.findById(problemId).lean();
    if (!problem) {
      throw new NotFoundError('Problem');
    }

    const metadata = problem.metadata as IProblemMetadata | undefined;
    if (!metadata) {
      throw new AppError(
        'This problem does not have execution metadata configured yet.',
        422
      );
    }

    // ── 3. Validate language ──────────────────────────────────────────────────
    const languageConfig = LANGUAGE_MAP[language];
    if (!languageConfig) {
      throw new AppError(`Unsupported language: ${language}`, 400);
    }

    // ── 4. Fetch test cases ───────────────────────────────────────────────────
    const testcaseDoc = await Testcase.findOne({ problemId: problem._id, isActive: true }).lean();

    let testCases: Array<{ input: any; output: any }> = [];

    if (mode === 'submit') {
      // Submit mode evaluates against ALL test cases (sample + hidden)
      const samples = (testcaseDoc?.sampleTests ?? []) as any[];
      const hiddens = (testcaseDoc?.hiddenTests ?? []) as any[];
      testCases = [...samples, ...hiddens];
    } else {
      // 'run' mode: sample tests only (shown to the user)
      testCases = (testcaseDoc?.sampleTests ?? []) as any[];
      // Fall back to first 3 hidden tests when no sample tests are configured
      if (testCases.length === 0) {
        testCases = ((testcaseDoc?.hiddenTests ?? []) as any[]).slice(0, 3);
      }
    }

    if (testCases.length === 0) {
      throw new AppError('No test cases found for this problem', 400);
    }

    // ── 5. Compose source ONCE ────────────────────────────────────────────────
    // imports + helpers + userCode + stdin-loop driver
    const fullSource = composeSource(metadata, code, language);

    // ── 6. Serialize ALL test cases into one stdin string ─────────────────────
    // Format: T\n[case1 lines]\n[case2 lines]\n...
    const stdin = serializeAllTestCases(testCases, metadata.parameters);

    // ── 7. Pre-compute expected output per test case ──────────────────────────
    const expectedOutputs = testCases.map((tc) =>
      serializeExpectedOutput(tc.output, metadata.returnType, language)
    );

    // ── 8. Run ONE job (one container, one compilation) ───────────────────────
    const jobId = crypto.randomUUID();
    const job: ExecutionRequest = {
      sourceCode: fullSource,
      languageId: languageConfig.id,
      stdin,
    };
    
    let executionResult: ExecutionResult;
    try {
      executionResult = await executionQueue.enqueue({ id: jobId, ...job }, this.provider);
    } catch (err: any) {
      // Provider-level failure (Docker not running, etc.)
      throw new AppError(`Execution provider error: ${err.message}`, 500);
    }

    // ── 9. Handle compilation error early ────────────────────────────────────
    if (executionResult.statusId === 6 || executionResult.compileOutput) {
      const compilationError =
        executionResult.compileOutput?.trim() ??
        executionResult.stderr?.trim() ??
        'Compilation failed';

      const results: TestCaseResult[] = testCases.map((tc) => ({
        input: tc.input,
        expectedOutput: '',
        actualOutput: null,
        passed: false,
        error: compilationError,
      }));

      return {
        testCaseResults: results,
        submissionStatus: 'Compilation Error',
        compilationError,
        runtimeMs: executionResult.time ? Math.round(parseFloat(executionResult.time) * 1000) : 0,
        memoryKB: executionResult.memory || 0,
      };
    }

    // ── 10. Parse multi-test stdout into per-test results ─────────────────────
    const actualOutputs = parseDriverOutput(
      executionResult.stdout ?? '',
      testCases.length
    );

    // ── 11. Compare each result ───────────────────────────────────────────────
    const testCaseResults: TestCaseResult[] = testCases.map((tc, i) => {
      const expected = expectedOutputs[i];
      const actual = actualOutputs[i] ?? null;

      // Determine the error string for this test case
      // Runtime errors appear in stderr; for TLE/MLE the statusId signals it
      const error = (() => {
        if (executionResult.statusId === 5) return 'Time Limit Exceeded';
        if (executionResult.statusId === 7 || executionResult.statusId === 8) return 'Memory Limit Exceeded';
        if (executionResult.statusId >= 11 && executionResult.stderr?.trim()) {
          return executionResult.stderr.trim();
        }
        return actual === null || actual === '' ? 'Runtime Error' : null;
      })();

      const passed = actual !== null &&
        actual !== '' &&
        compareOutput(expected, actual);

      return {
        input: tc.input,
        expectedOutput: expected,
        actualOutput: actual,
        passed,
        error,
      };
    });

    // ── 12. Overall submission status ─────────────────────────────────────────
    const allPassed = testCaseResults.every((r) => r.passed);
    const submissionStatus = allPassed ? 'Solved' : 'Attempted';

    return {
      testCaseResults,
      submissionStatus,
      runtimeMs: executionResult.time ? Math.round(parseFloat(executionResult.time) * 1000) : 0,
      memoryKB: executionResult.memory || 0,
    };
  }

  /**
   * Executes free-form user code (e.g., from collaborative rooms or custom playground run).
   */
  public async runFreeformCode(
    code: string,
    language: string,
    stdin: string = ''
  ): Promise<RunFreeformResult> {
    const isAvailable = await this.provider.isAvailable();
    if (!isAvailable) {
      throw new AppError('Execution provider is not configured or unavailable', 503);
    }

    const langKey = (language || '').toLowerCase();
    const normalizedLang = langKey === 'js' ? 'javascript' : (langKey === 'py' ? 'python' : langKey);
    const languageConfig = LANGUAGE_MAP[normalizedLang];
    if (!languageConfig) {
      throw new AppError(`Unsupported language: ${language}`, 400);
    }

    const result = await this.provider.execute({
      sourceCode: code,
      languageId: languageConfig.id,
      stdin: stdin || '',
    });

    return {
      stdout: result.stdout || null,
      stderr: result.stderr || null,
      compileOutput: result.compileOutput || null,
      statusId: result.statusId,
      statusDescription: result.statusDescription,
      runtimeMs: result.time ? Math.round(parseFloat(result.time) * 1000) : 0,
      memoryKB: result.memory || 0,
    };
  }
}


export const executionService = new ExecutionService();
