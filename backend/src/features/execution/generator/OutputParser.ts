// ─── Output Parser ─────────────────────────────────────────────────────────────
//
// The driver prints one result per line (one line per test case).
// This module splits the raw stdout from Docker into per-test-case result strings.

/**
 * Splits the raw stdout from the driver into an array of per-test-case output strings.
 *
 * The driver prints exactly one line per test case.
 * Empty lines between results are ignored.
 *
 * @param stdout   Raw stdout string from Docker
 * @param expected Number of test cases expected
 * @returns        Array of output strings, one per test case
 */
export function parseDriverOutput(stdout: string, expected: number): string[] {
  const lines = stdout
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);         // drop blank lines

  // Pad with empty string if fewer lines than expected (e.g. runtime error mid-run)
  while (lines.length < expected) {
    lines.push('');
  }

  // Return exactly `expected` results; extra lines (e.g. debug prints) are dropped
  return lines.slice(0, expected);
}
