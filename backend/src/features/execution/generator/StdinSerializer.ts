import { IProblemParameter } from '../../problems/problem.model';
import { normalizeType } from './StdinDriverComposer';

// ─── Single-value serializer ───────────────────────────────────────────────────

function serializeValue(value: any, type: string): string {
  const nt = normalizeType(type);
  switch (nt) {
    case 'int':
    case 'long':
    case 'double':
    case 'float':
      return String(value);

    case 'boolean':
      return value === true || value === 'true' ? 'true' : 'false';

    case 'String':
    case 'string':
      return String(value);

    case 'char':
      return String(value);

    // Arrays: length on first line, space-separated values on second
    case 'int[]':
    case 'long[]':
    case 'double[]':
    case 'float[]': {
      const arr: any[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '0';
      return `${arr.length}\n${arr.join(' ')}`;
    }

    case 'boolean[]': {
      const arr: boolean[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '0';
      return `${arr.length}\n${arr.map((v) => (v ? 'true' : 'false')).join(' ')}`;
    }

    case 'char[]': {
      const arr: string[] = Array.isArray(value) ? value : (typeof value === 'string' ? value.split('') : []);
      if (arr.length === 0) return '0';
      return `${arr.length}\n${arr.join(' ')}`;
    }

    // String array: length, then each string on its own line (supports spaces)
    case 'String[]': {
      const arr: string[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '0';
      return `${arr.length}\n${arr.join('\n')}`;
    }

    // 2D int array: "rows cols" on first line, then each row space-separated
    case 'int[][]':
    case 'long[][]': {
      const matrix: number[][] = Array.isArray(value) ? value : [];
      if (matrix.length === 0) return '0 0';
      const rows = matrix.length;
      const cols = matrix[0]?.length ?? 0;
      const rowLines = matrix.map((row) => row.join(' ')).join('\n');
      return `${rows} ${cols}\n${rowLines}`;
    }

    case 'String[][]': {
      const matrix: string[][] = Array.isArray(value) ? value : [];
      if (matrix.length === 0) return '0 0';
      const rows = matrix.length;
      const cols = matrix[0]?.length ?? 0;
      const rowLines = matrix.map((row) => row.join(' ')).join('\n');
      return `${rows} ${cols}\n${rowLines}`;
    }

    // ListNode: stored as int[] in test case, driver builds the chain
    case 'ListNode': {
      const arr: number[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '0';
      return `${arr.length}\n${arr.join(' ')}`;
    }

    // TreeNode: stored as level-order array (with null for missing), driver builds tree
    case 'TreeNode': {
      const arr: (number | null)[] = Array.isArray(value) ? value : [];
      if (arr.length === 0) return '0';
      const vals = arr.map((v) => (v === null || v === undefined ? 'null' : String(v)));
      return `${vals.length}\n${vals.join(' ')}`;
    }

    default:
      // Fallback: JSON-serialize if object/array, otherwise stringify
      if (Array.isArray(value)) return `${value.length}\n${value.join(' ')}`;
      if (typeof value === 'object' && value !== null) return JSON.stringify(value);
      return String(value ?? '');
  }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Converts a single test case input object into the stdin string expected by the driver.
 *
 * For each parameter (in order), appends the serialized value.
 * Parameters are separated by newlines.
 */
export function serializeTestCaseInput(
  input: Record<string, any>,
  parameters: IProblemParameter[]
): string {
  return parameters
    .map((p) => serializeValue(input[p.name], p.type))
    .join('\n');
}

/**
 * Packs ALL test cases into one stdin string.
 *
 * Format:
 *   Line 1: T (number of test cases)
 *   Lines 2..N: each test case's serialized inputs, in parameter order
 */
export function serializeAllTestCases(
  testCases: Array<{ input: Record<string, any> }>,
  parameters: IProblemParameter[]
): string {
  const caseBlocks = testCases.map((tc) =>
    serializeTestCaseInput(tc.input, parameters)
  );
  return `${testCases.length}\n${caseBlocks.join('\n')}`;
}
