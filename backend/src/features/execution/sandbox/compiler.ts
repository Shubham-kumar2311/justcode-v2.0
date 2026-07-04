import Docker from 'dockerode';
import { Readable } from 'stream';
import { LANGUAGE_IMAGES, LANGUAGE_EXTENSIONS } from './docker-sandbox';
import { logger } from '../../../utils/logger';
import { docker } from './docker-sandbox';

export interface CompileResult {
  success: boolean;
  compilationOutput: string | null;
}

// Languages that require compilation
const COMPILED_LANGUAGES = new Set(['c', 'cpp', 'java']);

// Compile commands: [compiler, ...args, outputFlag?, outputPath, sourceFile]
function getCompileCommand(language: string): string[] {
  switch (language) {
    case 'c':
      return ['gcc', '-O2', '-o', '/sandbox/solution', '/sandbox/solution.c', '-lm'];
    case 'cpp':
      return ['g++', '-O2', '-std=c++17', '-o', '/sandbox/solution', '/sandbox/solution.cpp', '-lm'];
    case 'java':
      return ['javac', '-d', '/sandbox', '/sandbox/Solution.java'];
    default:
      throw new Error(`Language ${language} does not require compilation`);
  }
}

/**
 * Returns true if this language requires a compilation step.
 */
export function needsCompilation(language: string): boolean {
  return COMPILED_LANGUAGES.has(language);
}

/**
 * Returns the source file name for a given language.
 * Java requires the class to be named 'Solution'.
 */
export function getSourceFileName(language: string): string {
  const ext = LANGUAGE_EXTENSIONS[language];
  if (!ext) throw new Error(`Unknown language: ${language}`);
  // Java requires filename to match public class name
  return language === 'java' ? `Solution.${ext}` : `solution.${ext}`;
}

/**
 * Compiles source code inside a temporary Docker container.
 * Returns compilation success and any compiler output.
 */
export async function compileCode(
  language: string,
  sourceCode: string
): Promise<CompileResult> {
  if (!needsCompilation(language)) {
    return { success: true, compilationOutput: null };
  }

  const image = LANGUAGE_IMAGES[language];
  if (!image) {
    throw new Error(`No Docker image for language: ${language}`);
  }

  const compileCmd = getCompileCommand(language);
  const sourceFileName = getSourceFileName(language);

  // We use a compile container to:
  // 1. Write the source file into /sandbox via stdin (echo-based tar injection)
  // 2. Run the compile command
  // Since Docker containers can't easily write files before Cmd runs,
  // we use a shell wrapper to write source + compile.

  const escapedCode = sourceCode.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
  const shellCmd = [
    'sh', '-c',
    `printf '%s' '${escapedCode}' > /sandbox/${sourceFileName} && ${compileCmd.join(' ')} 2>&1`
  ];

  let container: Docker.Container | null = null;
  const stdoutChunks: Buffer[] = [];

  try {
    container = await docker.createContainer({
      Image: image,
      Cmd: shellCmd,
      NetworkDisabled: true,
      AttachStdout: true,
      AttachStderr: true,
      HostConfig: {
        Memory: 256 * 1024 * 1024,
        MemorySwap: 256 * 1024 * 1024,
        CpuPeriod: 100000,
        CpuQuota: 100000,
        PidsLimit: 32,
        ReadonlyRootfs: false,      // need writable FS for compilation output
        Tmpfs: { '/sandbox': 'rw,exec,nosuid,size=128m,mode=1777' },
        CapDrop: ['ALL'],
        SecurityOpt: ['no-new-privileges'],
        NetworkMode: 'none',
      },
    });

    await container.start();

    const stream = await container.attach({
      stream: true,
      stdout: true,
      stderr: true,
    });

    container.modem.demuxStream(
      stream as unknown as Readable,
      { write: (c: Buffer) => stdoutChunks.push(c), end: () => {} } as any,
      { write: (c: Buffer) => stdoutChunks.push(c), end: () => {} } as any
    );

    const result = await container.wait() as any;
    const output = Buffer.concat(stdoutChunks).toString('utf8').trim();
    const success = result.StatusCode === 0;

    return {
      success,
      compilationOutput: output || null,
    };
  } catch (err) {
    logger.error('Compilation container error', { err });
    throw err;
  } finally {
    if (container) {
      try { await container.remove({ force: true }); } catch { /* ignore */ }
    }
  }
}
