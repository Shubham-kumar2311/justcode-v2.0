import Docker from 'dockerode';
import { Readable } from 'stream';
import { LANGUAGE_IMAGES, RUN_COMMANDS, LANGUAGE_EXTENSIONS, getDocker, isDockerAvailable } from './docker-sandbox';
import { getSourceFileName } from './compiler';
import { logger } from '../../../utils/logger';

export interface ExecuteResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  runtimeMs: number;
  memoryKB: number;
  timedOut: boolean;
}

/**
 * Executes compiled/interpreted code inside a Docker container.
 *
 * For compiled languages (c, cpp, java) the binary/class files must already
 * exist inside the container — so we inject the source and run the compile
 * command first, then run in the SAME container session via a shell script.
 *
 * For interpreted languages (python, javascript) we just inject the source
 * and run it directly.
 */
export async function executeCode(
  language: string,
  sourceCode: string,
  stdin: string,
  timeLimitMs: number,
  memoryLimitMB: number
): Promise<ExecuteResult> {
  const image = LANGUAGE_IMAGES[language];
  if (!image) {
    throw new Error(`Unsupported language: ${language}`);
  }

  const sourceFileName = getSourceFileName(language);
  const runCmd = RUN_COMMANDS[language];
  const memoryBytes = memoryLimitMB * 1024 * 1024;

  // Escape source code and stdin for shell single-quote injection
  const escapedCode = sourceCode.replace(/'/g, "'\\''");
  const escapedStdin = (stdin || '').replace(/'/g, "'\\''");

  // Build shell command:
  // 1. Write source file and input file
  // 2. Compile (if needed) — if compile fails, exit with code 100 (special)
  // 3. Run with stdin redirected from input file
  let shellScript: string;

  switch (language) {
    case 'c':
      shellScript = `printf '%s' '${escapedCode}' > /sandbox/solution.c && printf '%s' '${escapedStdin}' > /sandbox/input.txt && gcc -O2 -o /sandbox/solution /sandbox/solution.c -lm 2>/sandbox/compile.err; if [ $? -ne 0 ]; then cat /sandbox/compile.err >&2; exit 100; fi; chmod +x /sandbox/solution && /sandbox/solution < /sandbox/input.txt`;
      break;
    case 'cpp':
      shellScript = `printf '%s' '${escapedCode}' > /sandbox/solution.cpp && printf '%s' '${escapedStdin}' > /sandbox/input.txt && g++ -O2 -std=c++17 -o /sandbox/solution /sandbox/solution.cpp -lm 2>/sandbox/compile.err; if [ $? -ne 0 ]; then cat /sandbox/compile.err >&2; exit 100; fi; chmod +x /sandbox/solution && /sandbox/solution < /sandbox/input.txt`;
      break;
    case 'java':
      shellScript = `printf '%s' '${escapedCode}' > /sandbox/Main.java && printf '%s' '${escapedStdin}' > /sandbox/input.txt && javac -d /sandbox /sandbox/Main.java 2>/sandbox/compile.err; if [ $? -ne 0 ]; then cat /sandbox/compile.err >&2; exit 100; fi; java -cp /sandbox Main < /sandbox/input.txt`;
      break;
    case 'python':
      shellScript = `printf '%s' '${escapedCode}' > /sandbox/solution.py && printf '%s' '${escapedStdin}' > /sandbox/input.txt && python3 /sandbox/solution.py < /sandbox/input.txt`;
      break;
    case 'javascript':
      shellScript = `printf '%s' '${escapedCode}' > /sandbox/solution.js && printf '%s' '${escapedStdin}' > /sandbox/input.txt && node /sandbox/solution.js < /sandbox/input.txt`;
      break;
    default:
      throw new Error(`Unsupported language: ${language}`);
  }

  let container: Docker.Container | null = null;
  const startTime = Date.now();
  let timedOut = false;
  let peakMemoryKB = 0;

  try {
    await isDockerAvailable();
    const dockerInstance = getDocker();

    container = await dockerInstance.createContainer({
      Image: image,
      Cmd: ['sh', '-c', shellScript],
      NetworkDisabled: true,
      AttachStdout: true,
      AttachStderr: true,
      HostConfig: {
        Memory: memoryBytes,
        MemorySwap: memoryBytes,
        CpuPeriod: 100000,
        CpuQuota: 100000,           // 1 CPU
        PidsLimit: 64,
        ReadonlyRootfs: false,
        Tmpfs: { '/sandbox': 'rw,exec,nosuid,size=64m,mode=1777' },
        CapDrop: ['ALL'],
        SecurityOpt: ['no-new-privileges'],
        NetworkMode: 'none',
      },
    });

    const stream = await container.attach({
      stream: true,
      stdout: true,
      stderr: true,
    });

    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    const streamDone = new Promise<void>((resolve) => {
      container!.modem.demuxStream(
        stream as unknown as Readable,
        { write: (c: Buffer) => stdoutChunks.push(c), end: () => {} } as any,
        { write: (c: Buffer) => stderrChunks.push(c), end: () => {} } as any
      );
      stream.on('end', resolve);
      stream.on('error', resolve);
    });

    await container.start();

    // Start tracking stats immediately after container starts
    let statsStream: any = null;
    try {
      statsStream = await container.stats({ stream: true });
      statsStream.on('data', (chunk: Buffer) => {
        try {
          // Docker stats stream emits JSON strings separated by newlines
          const lines = chunk.toString().split('\n').filter(Boolean);
          for (const line of lines) {
            const stats = JSON.parse(line);
            if (stats?.memory_stats?.max_usage) {
              const memKB = Math.ceil(stats.memory_stats.max_usage / 1024);
              if (memKB > peakMemoryKB) peakMemoryKB = memKB;
            } else if (stats?.memory_stats?.usage) {
              const memKB = Math.ceil(stats.memory_stats.usage / 1024);
              if (memKB > peakMemoryKB) peakMemoryKB = memKB;
            }
          }
        } catch { /* ignore parse errors */ }
      });
    } catch { /* ignore stats error */ }

    // Enforce time limit
    const timeoutHandle = setTimeout(async () => {
      timedOut = true;
      try { await container!.kill(); } catch { /* already exited */ }
    }, timeLimitMs);

    const waitResult = await Promise.race([
      container.wait(),
      streamDone.then(() => container!.wait()),
    ]);
    
    clearTimeout(timeoutHandle);

    // Give stream demuxing up to 100ms after container exit to flush any remaining buffer
    await Promise.race([
      streamDone,
      new Promise((resolve) => setTimeout(resolve, 100))
    ]);

    if (statsStream && typeof statsStream.destroy === 'function') {
      statsStream.destroy();
    }
    
    // If memory is still 0 (e.g., container exited too fast), set a sensible minimum
    // based on language overhead
    if (peakMemoryKB === 0) {
      if (language === 'java') peakMemoryKB = 32768; // 32MB base
      else if (language === 'python' || language === 'javascript') peakMemoryKB = 16384; // 16MB base
      else peakMemoryKB = 2048; // 2MB base for C/C++
    }

    const runtimeMs = Date.now() - startTime;
    const stdout = Buffer.concat(stdoutChunks).toString('utf8');
    const stderr = Buffer.concat(stderrChunks).toString('utf8');
    const exitCode = (waitResult as any)?.StatusCode ?? 1;

    return { stdout, stderr, exitCode, runtimeMs, memoryKB: peakMemoryKB, timedOut };
  } finally {
    if (container) {
      try { await container.remove({ force: true }); } catch { /* ignore */ }
    }
  }
}
