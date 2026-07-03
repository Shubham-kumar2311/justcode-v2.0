import { normalizeType } from './StdinDriverComposer';

// ─── Output Serializer ────────────────────────────────────────────────────────
//
// Converts the stored JSON output value into the EXACT string the driver will print.
// This is used to generate the expectedOutput string for comparison.
//
// Critical rule: the format must match what the driver prints, per-language.
//   Java:       Arrays.toString([0,1])  → "[0, 1]"
//               Arrays.deepToString()   → "[[1, 2], [3, 4]]"
//               System.out.println(42)  → "42"
//               ListNode walk           → "1->2->3"
//   C++:        cout << val             → "42" / "true" / "false"
//               vector print loop       → "[0, 1]" (we format same as Java)
//   Python:     print([0,1])            → "[0, 1]"
//               print(True)             → "True"
//   JavaScript: console.log(JSON.str)  → "[0,1]"
//               console.log(42)         → "42"

// ─── Per-language formatters ──────────────────────────────────────────────────

function formatJava(value: any, returnType: string): string {
  const nt = normalizeType(returnType);

  if (nt === 'void') return '';

  if (nt === 'boolean') return String(value);

  if (nt === 'int[]' || nt === 'long[]' || nt === 'double[]') {
    const arr: any[] = Array.isArray(value) ? value : [];
    // Arrays.toString format: "[0, 1, 2]"
    return `[${arr.join(', ')}]`;
  }

  if (nt === 'String[]') {
    const arr: string[] = Array.isArray(value) ? value : [];
    return `[${arr.map((s) => s).join(', ')}]`;
  }

  if (nt === 'int[][]' || nt === 'String[][]') {
    const matrix: any[][] = Array.isArray(value) ? value : [];
    // Arrays.deepToString format: "[[1, 2], [3, 4]]"
    const inner = matrix.map((row) => `[${(Array.isArray(row) ? row : []).join(', ')}]`);
    return `[${inner.join(', ')}]`;
  }

  if (nt === 'ListNode') {
    const arr: any[] = Array.isArray(value) ? value : [];
    return arr.join('->');
  }

  if (nt === 'TreeNode') {
    // Level-order array → format same as treeToStr in driver: "[1,2,3]"
    if (!Array.isArray(value) || value.length === 0) return '[]';
    const vals = value.map((v: any) => (v === null ? 'null' : String(v)));
    // Strip trailing nulls
    let last = vals.length - 1;
    while (last >= 0 && vals[last] === 'null') last--;
    return `[${vals.slice(0, last + 1).join(',')}]`;
  }

  // Primitives and strings
  return String(value ?? '');
}

function formatCpp(value: any, returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void') return '';
  if (nt === 'boolean') return value ? 'true' : 'false';
  // C++ driver prints arrays in same "[a, b, c]" format
  if (nt === 'int[]' || nt === 'long[]' || nt === 'double[]') {
    const arr: any[] = Array.isArray(value) ? value : [];
    return `[${arr.join(', ')}]`;
  }
  if (nt === 'int[][]') {
    const matrix: any[][] = Array.isArray(value) ? value : [];
    const inner = matrix.map((row) => `[${(Array.isArray(row) ? row : []).join(', ')}]`);
    return `[${inner.join(', ')}]`;
  }
  if (nt === 'ListNode') {
    const arr: any[] = Array.isArray(value) ? value : [];
    return arr.join('->');
  }
  return String(value ?? '');
}

function formatPython(value: any, returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void') return '';

  if (nt === 'boolean') {
    // Python prints True/False (capital)
    return value ? 'True' : 'False';
  }

  if (nt === 'int[]' || nt === 'long[]') {
    // Python print([0, 1]) → "[0, 1]"
    const arr: number[] = Array.isArray(value) ? value : [];
    return `[${arr.join(', ')}]`;
  }

  if (nt === 'double[]' || nt === 'float[]') {
    const arr: number[] = Array.isArray(value) ? value : [];
    return `[${arr.join(', ')}]`;
  }

  if (nt === 'String[]') {
    const arr: string[] = Array.isArray(value) ? value : [];
    return `['${arr.join("', '")}']`;
  }

  if (nt === 'int[][]') {
    const matrix: number[][] = Array.isArray(value) ? value : [];
    const inner = matrix.map((row) => `[${(Array.isArray(row) ? row : []).join(', ')}]`);
    return `[${inner.join(', ')}]`;
  }

  if (nt === 'ListNode') {
    const arr: any[] = Array.isArray(value) ? value : [];
    return arr.join('->');
  }

  // int, long, float, string, char
  return String(value ?? '');
}

function formatJs(value: any, returnType: string): string {
  const nt = normalizeType(returnType);
  if (nt === 'void') return '';

  if (nt === 'boolean') return value ? 'true' : 'false';

  if (
    nt === 'int[]' || nt === 'long[]' || nt === 'double[]' ||
    nt === 'String[]' || nt === 'int[][]' || nt === 'String[][]'
  ) {
    // JavaScript uses JSON.stringify
    return JSON.stringify(value);
  }

  if (nt === 'ListNode') {
    const arr: any[] = Array.isArray(value) ? value : [];
    return arr.join('->');
  }

  return String(value ?? '');
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Converts the stored JSON output value to the exact string the driver will print
 * for the given language and return type.
 *
 * This is used to produce the `expectedOutput` string for comparison with docker stdout.
 */
export function serializeExpectedOutput(
  outputValue: any,
  returnType: string,
  lang: string
): string {
  switch (lang) {
    case 'java':       return formatJava(outputValue, returnType);
    case 'cpp':        return formatCpp(outputValue, returnType);
    case 'python':     return formatPython(outputValue, returnType);
    case 'javascript': return formatJs(outputValue, returnType);
    default:           return String(outputValue ?? '');
  }
}
