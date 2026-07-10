import Docker from 'dockerode';
import { Readable } from 'stream';
import { execSync } from 'child_process';
import { logger } from '../../../utils/logger';

function createDockerClient(): Docker {
  const defaultClient = new Docker();
  if (process.platform === 'win32') {
    try {
      const wslIp = execSync('wsl hostname -I', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] })
        .trim()
        .split(/\s+/)[0];
      if (wslIp) {
        const hostUrl = process.env.DOCKER_HOST || '';
        if (!hostUrl || hostUrl.includes('127.0.0.1') || hostUrl.includes('localhost')) {
          logger.info(`[Docker Sandbox] Windows detected. Connecting to Docker via WSL IP: ${wslIp}:2375`);
          return new Docker({ host: wslIp, port: 2375 });
        }
      }
    } catch (err: any) {
      logger.warn(`[Docker Sandbox] Failed to resolve WSL IP: ${err?.message || err}`);
    }
  }
  return defaultClient;
}

let docker = createDockerClient();

export interface ContainerRunOptions {
  language: string;
  sourceCode: string;
  stdin: string;
  timeLimitMs: number;
  memoryLimitMB: number;
}

export interface ContainerRunResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  runtimeMs: number;
  memoryKB: number;
  timedOut: boolean;
}

// Map language to judge image name
const LANGUAGE_IMAGES: Record<string, string> = {
  c: 'justcode-judge-c',
  cpp: 'justcode-judge-cpp',
  java: 'justcode-judge-java',
  python: 'justcode-judge-python',
  javascript: 'justcode-judge-node',
};

// Map language to file extension
const LANGUAGE_EXTENSIONS: Record<string, string> = {
  c: 'c',
  cpp: 'cpp',
  java: 'java',
  python: 'py',
  javascript: 'js',
};

// Map language to run command (after compile step)
const RUN_COMMANDS: Record<string, string[]> = {
  c: ['/sandbox/solution'],
  cpp: ['/sandbox/solution'],
  java: ['java', '-cp', '/sandbox', 'Solution'],
  python: ['python3', '/sandbox/solution.py'],
  javascript: ['node', '/sandbox/solution.js'],
};

export { LANGUAGE_IMAGES, LANGUAGE_EXTENSIONS, RUN_COMMANDS };

/**
 * Runs code in an isolated Docker container.
 * Returns stdout, stderr, exit code, runtime, and memory usage.
 */
export async function runInSandbox(options: ContainerRunOptions): Promise<ContainerRunResult> {
  const { language, stdin, timeLimitMs, memoryLimitMB } = options;

  const image = LANGUAGE_IMAGES[language];
  if (!image) {
    throw new Error(`Unsupported language for Docker execution: ${language}`);
  }

  const runCmd = RUN_COMMANDS[language];
  const memoryBytes = memoryLimitMB * 1024 * 1024;

  let container: Docker.Container | null = null;
  const startTime = Date.now();
  let timedOut = false;
  let peakMemoryKB = 0;

  try {
    // Create container with strict resource limits
    container = await docker.createContainer({
      Image: image,
      Cmd: runCmd,
      NetworkDisabled: true,
      AttachStdin: true,
      AttachStdout: true,
      AttachStderr: true,
      OpenStdin: true,
      StdinOnce: true,
      HostConfig: {
        Memory: memoryBytes,
        MemorySwap: memoryBytes,          // no swap
        CpuPeriod: 100000,
        CpuQuota: 100000,                 // 1 CPU
        PidsLimit: 64,
        ReadonlyRootfs: true,
        Tmpfs: { '/sandbox': 'rw,exec,nosuid,size=64m,mode=1777' },
        CapDrop: ['ALL'],
        SecurityOpt: ['no-new-privileges'],
        NetworkMode: 'none',
      },
    });

    await container.start();

    // Attach streams
    const stream = await container.attach({
      stream: true,
      stdin: true,
      stdout: true,
      stderr: true,
    });

    // Write stdin and close
    if (stdin) {
      stream.write(stdin);
    }
    stream.end();

    // Collect stdout and stderr via demuxing
    const stdoutChunks: Buffer[] = [];
    const stderrChunks: Buffer[] = [];

    const demuxPromise = new Promise<void>((resolve, reject) => {
      container!.modem.demuxStream(
        stream as unknown as Readable,
        {
          write: (chunk: Buffer) => stdoutChunks.push(chunk),
          end: () => { },
        } as any,
        {
          write: (chunk: Buffer) => stderrChunks.push(chunk),
          end: () => { },
        } as any
      );
      stream.on('end', resolve);
      stream.on('error', reject);
    });

    // Timeout enforcement
    const timeoutHandle = setTimeout(async () => {
      timedOut = true;
      try {
        await container!.kill();
      } catch {
        // Container may have already exited
      }
    }, timeLimitMs);

    // Wait for container to finish
    const waitResult = await Promise.race([
      container.wait(),
      demuxPromise.then(() => container!.wait()),
    ]);

    clearTimeout(timeoutHandle);

    // Collect memory stats if available (best-effort)
    try {
      const stats = await container.stats({ stream: false }) as any;
      if (stats?.memory_stats?.max_usage) {
        peakMemoryKB = Math.ceil(stats.memory_stats.max_usage / 1024);
      }
    } catch {
      // Stats not available after container exits — use 0
    }

    const runtimeMs = Date.now() - startTime;
    const stdout = Buffer.concat(stdoutChunks).toString('utf8');
    const stderr = Buffer.concat(stderrChunks).toString('utf8');
    const exitCode = (waitResult as any)?.StatusCode ?? 1;

    return {
      stdout,
      stderr,
      exitCode,
      runtimeMs,
      memoryKB: peakMemoryKB,
      timedOut,
    };
  } finally {
    if (container) {
      try {
        await container.remove({ force: true });
      } catch (err) {
        logger.warn('Failed to remove container', { err });
      }
    }
  }
}

/**
 * Checks whether Docker is available on this host.
 */
export async function isDockerAvailable(): Promise<boolean> {
  try {
    await docker.ping();
    return true;
  } catch (err: any) {
    logger.warn(`[Docker Sandbox] Initial Docker ping failed: ${err?.message || err}`);
    if (process.platform === 'win32') {
      try {
        const wslIp = execSync('wsl hostname -I', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] })
          .trim()
          .split(/\s+/)[0];
        if (wslIp) {
          logger.info(`[Docker Sandbox] Retrying Docker ping with WSL IP: ${wslIp}:2375`);
          const fallbackDocker = new Docker({ host: wslIp, port: 2375 });
          await fallbackDocker.ping();
          docker = fallbackDocker;
          logger.info(`[Docker Sandbox] Connected to Docker in WSL successfully (${wslIp}:2375)`);
          return true;
        }
      } catch (fallbackErr: any) {
        logger.warn(`[Docker Sandbox] WSL fallback check also failed: ${fallbackErr?.message || fallbackErr}`);
      }
    }
    return false;
  }
}

export function getDocker(): Docker {
  return docker;
}

export { docker };
