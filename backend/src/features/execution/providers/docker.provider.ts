import { ExecutionProvider, ExecutionRequest, ExecutionResult } from '../execution.types';
import { executeCode } from '../sandbox/executor';
import { isDockerAvailable } from '../sandbox/docker-sandbox';
import { LANGUAGE_MAP } from '../../../shared/constants/languages';

// Map Judge0-style language IDs back to language keys
function getLanguageKey(languageId: number): string {
  for (const [key, config] of Object.entries(LANGUAGE_MAP)) {
    if (config.id === languageId) return key;
  }
  throw new Error(`Unknown languageId: ${languageId}`);
}

export class DockerProvider implements ExecutionProvider {
  name = 'Docker';

  public async isAvailable(): Promise<boolean> {
    return isDockerAvailable();
  }

  public async execute(request: ExecutionRequest): Promise<ExecutionResult> {
    const language = getLanguageKey(request.languageId);

    const result = await executeCode(
      language,
      request.sourceCode,
      request.stdin,
      5000,   // 5s time limit
      256     // 256MB memory limit
    );

    // Map executor result to ExecutionResult interface
    let statusId: number;
    let statusDescription: string;

    if (result.timedOut) {
      statusId = 5; // Time Limit Exceeded (Judge0 compatible)
      statusDescription = 'Time Limit Exceeded';
    } else if (result.exitCode === 100) {
      statusId = 6; // Compilation Error
      statusDescription = 'Compilation Error';
    } else if (result.exitCode !== 0) {
      statusId = 11; // Runtime Error
      statusDescription = 'Runtime Error (NZEC)';
    } else {
      statusId = 3; // Accepted (output comparison is done upstream)
      statusDescription = 'Accepted';
    }

    return {
      stdout: result.stdout || null,
      stderr: result.exitCode === 100 ? result.stderr || null : (result.stderr || null),
      compileOutput: result.exitCode === 100 ? result.stderr || null : null,
      statusId,
      statusDescription,
      time: (result.runtimeMs / 1000).toFixed(3),
      memory: result.memoryKB,
    };
  }
}
