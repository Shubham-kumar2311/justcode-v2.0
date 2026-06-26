export type SubmissionVerdict =
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
  | 'INTERNAL_ERROR';

export interface TestcaseVerdict {
  index: number;
  passed: boolean;
  verdict: SubmissionVerdict;
  stdout: string;
  stderr: string;
  expectedOutput: string;
  runtimeMs: number;
  memoryKB: number;
}

export interface OverallVerdict {
  verdict: SubmissionVerdict;
  passedTestcases: number;
  totalTestcases: number;
  score: number;             // percentage 0–100
  runtimeMs: number;         // total wall time across all testcases
  memoryKB: number;          // peak memory across all testcases
  compilationOutput: string | null;
}

/**
 * Derives the verdict for a single testcase execution result.
 */
export function getTestcaseVerdict(params: {
  passed: boolean;
  timedOut: boolean;
  exitCode: number;
  memoryKB: number;
  memoryLimitKB: number;
  stderr: string;
}): SubmissionVerdict {
  const { passed, timedOut, exitCode, memoryKB, memoryLimitKB } = params;

  if (timedOut) return 'TIME_LIMIT_EXCEEDED';
  if (memoryKB > memoryLimitKB) return 'MEMORY_LIMIT_EXCEEDED';
  if (exitCode === 100) return 'COMPILATION_ERROR';   // special exit code from executor
  if (exitCode !== 0) return 'RUNTIME_ERROR';
  if (!passed) return 'WRONG_ANSWER';
  return 'ACCEPTED';
}

/**
 * Calculates the overall submission verdict from per-testcase results.
 */
export function calculateOverallVerdict(
  testcaseResults: TestcaseVerdict[],
  compilationOutput: string | null,
  compilationFailed: boolean
): OverallVerdict {
  const total = testcaseResults.length;

  if (compilationFailed) {
    return {
      verdict: 'COMPILATION_ERROR',
      passedTestcases: 0,
      totalTestcases: total,
      score: 0,
      runtimeMs: 0,
      memoryKB: 0,
      compilationOutput,
    };
  }

  if (total === 0) {
    return {
      verdict: 'INTERNAL_ERROR',
      passedTestcases: 0,
      totalTestcases: 0,
      score: 0,
      runtimeMs: 0,
      memoryKB: 0,
      compilationOutput: null,
    };
  }

  const passed = testcaseResults.filter((r) => r.passed).length;
  const totalRuntime = testcaseResults.reduce((acc, r) => acc + r.runtimeMs, 0);
  const peakMemory = Math.max(...testcaseResults.map((r) => r.memoryKB), 0);

  // Overall verdict: first non-ACCEPTED result wins (in order of severity)
  const severityOrder: SubmissionVerdict[] = [
    'COMPILATION_ERROR',
    'INTERNAL_ERROR',
    'TIME_LIMIT_EXCEEDED',
    'MEMORY_LIMIT_EXCEEDED',
    'RUNTIME_ERROR',
    'WRONG_ANSWER',
    'ACCEPTED',
  ];

  const worstVerdict = testcaseResults.reduce<SubmissionVerdict>((worst, r) => {
    const currentIdx = severityOrder.indexOf(r.verdict);
    const worstIdx = severityOrder.indexOf(worst);
    return currentIdx < worstIdx ? r.verdict : worst;
  }, 'ACCEPTED');

  return {
    verdict: worstVerdict,
    passedTestcases: passed,
    totalTestcases: total,
    score: Math.round((passed / total) * 100),
    runtimeMs: totalRuntime,
    memoryKB: peakMemory,
    compilationOutput,
  };
}
