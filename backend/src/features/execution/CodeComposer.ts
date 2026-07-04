import { IProblemMetadata } from '../problems/problem.model';
import { getHelpers } from './registry/HelperRegistry';
import { composeDriver } from './generator/StdinDriverComposer';

// ─── Layer order (must be respected for compilation) ─────────────────────────
//
//  Java:       imports → helpers → Solution class → Main class
//  C++:        #includes → helpers (structs) → Solution class → main()
//  Python:     imports → helpers → Solution class → main block
//  JavaScript: helpers → Solution function → main block

/**
 * Assembles the full source file from four layers:
 *
 * 1. Imports       — from metadata.imports[lang]
 * 2. Helper classes — from HelperRegistry (ListNode, TreeNode, etc.)
 * 3. User code     — the Solution class/function submitted by the user
 * 4. Driver        — generated Main/main() that reads stdin and calls solution
 *
 * @param meta     Problem metadata (functionName, parameters, returnType, etc.)
 * @param userCode The user's submitted Solution class (no main, no imports)
 * @param lang     Target language: 'java' | 'cpp' | 'python' | 'javascript'
 * @returns        Complete source file ready for compilation/execution
 */
export function composeSource(
  meta: IProblemMetadata,
  userCode: string,
  lang: string
): string {
  const defaultImports: Record<string, string> = {
    cpp: `#include <iostream>\n#include <vector>\n#include <string>\n#include <queue>\n#include <stack>\n#include <map>\n#include <unordered_map>\n#include <set>\n#include <unordered_set>\n#include <algorithm>\n#include <cmath>\n#include <climits>\nusing namespace std;`,
    java: `import java.util.*;\nimport java.io.*;`,
    python: `from typing import *\nfrom collections import deque, defaultdict, Counter\nimport math\nimport heapq`,
    javascript: '',
  };

  const metaImports = meta.imports?.[lang as keyof typeof meta.imports] ?? '';
  const imports = [defaultImports[lang] ?? '', metaImports].filter(Boolean).join('\n');
  const helpers = getHelpers(meta.requiredHelpers, lang);
  const driver  = composeDriver(meta, lang);

  // Join non-empty layers with a blank line separator
  return [imports, helpers, userCode.trim(), driver]
    .filter((layer) => layer.trim().length > 0)
    .join('\n\n');
}
