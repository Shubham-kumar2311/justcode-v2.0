/**
 * Normalizes a string for comparison:
 * - Trim leading/trailing whitespace
 * - Normalize line endings to \n
 * - Trim each line
 */
function normalize(s: string): string {
  return s
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Strict comparison: trims trailing whitespace/newlines and compares line by line.
 * Returns true if both outputs match after normalization.
 */
export function compareOutput(expected: string, actual: string): boolean {
  const normalizedExpected = normalize(expected);
  const normalizedActual = normalize(actual);
  return normalizedExpected === normalizedActual;
}

/**
 * Lenient comparison: same as strict but also ignores differences in
 * consecutive blank lines (collapses multiple blank lines to one).
 */
export function compareOutputLenient(expected: string, actual: string): boolean {
  const collapse = (s: string) =>
    normalize(s).replace(/\n{2,}/g, '\n');
  return collapse(expected) === collapse(actual);
}
