import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem, IProblemMetadata, ProblemType, HelperName } from './src/features/problems/problem.model';
import { normalizeType } from './src/features/execution/generator/StdinDriverComposer';

function parseJavaSnippet(code: string): { functionName: string; returnType: string; parameters: { name: string; type: string }[] } | null {
  const match = code.match(/public\s+([\w<>\[\]]+)\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)/);
  if (!match) return null;

  const returnType = match[1].trim();
  const functionName = match[2].trim();
  const paramsRaw = match[3].trim();

  const parameters: { name: string; type: string }[] = [];
  if (paramsRaw) {
    const parts = paramsRaw.split(',');
    for (const part of parts) {
      const tokens = part.trim().split(/\s+/);
      if (tokens.length >= 2) {
        const name = tokens.pop()!;
        const type = tokens.join(' ');
        parameters.push({ name, type });
      }
    }
  }

  return { functionName, returnType, parameters };
}

function parseTsSnippet(code: string): { functionName: string; returnType: string; parameters: { name: string; type: string }[] } | null {
  const match = code.match(/function\s+([a-zA-Z0-9_]+)\s*\(([^)]*)\)\s*:\s*([a-zA-Z0-9_\[\]\s|]+)/);
  if (!match) return null;

  const functionName = match[1].trim();
  const paramsRaw = match[2].trim();
  let returnType = match[3].trim().replace(/\s*\|\s*null/g, '');
  
  const mapTsType = (t: string) => {
    t = t.replace(/\s*\|\s*null/g, '').trim();
    if (t === 'number') return 'int';
    if (t === 'number[]') return 'int[]';
    if (t === 'number[][]') return 'int[][]';
    if (t === 'string') return 'String';
    if (t === 'string[]') return 'String[]';
    if (t === 'boolean') return 'boolean';
    if (t === 'boolean[]') return 'boolean[]';
    return t;
  };

  returnType = mapTsType(returnType);

  const parameters: { name: string; type: string }[] = [];
  if (paramsRaw) {
    const parts = paramsRaw.split(',');
    for (const part of parts) {
      const [namePart, typePart] = part.split(':');
      if (namePart && typePart) {
        parameters.push({
          name: namePart.trim().replace(/[\?\s]/g, ''),
          type: mapTsType(typePart)
        });
      }
    }
  }

  return { functionName, returnType, parameters };
}

function inferMetadata(problem: any): IProblemMetadata | null {
  const javaCode = problem.codeSnippets?.get ? problem.codeSnippets.get('java') : problem.codeSnippets?.java;
  const tsCode = problem.codeSnippets?.get ? problem.codeSnippets.get('typescript') : problem.codeSnippets?.typescript;

  let parsed = javaCode ? parseJavaSnippet(javaCode) : null;
  if (!parsed && tsCode) {
    parsed = parseTsSnippet(tsCode);
  }

  if (!parsed) return null;

  const { functionName, returnType, parameters } = parsed;

  const requiredHelpers: HelperName[] = [];
  const allTypes = [returnType, ...parameters.map((p: any) => p.type)];
  for (const t of allTypes) {
    const nt = normalizeType(t);
    if (nt === 'ListNode' && !requiredHelpers.includes('ListNode')) requiredHelpers.push('ListNode');
    if (nt === 'TreeNode' && !requiredHelpers.includes('TreeNode')) requiredHelpers.push('TreeNode');
    if (nt === 'Interval' && !requiredHelpers.includes('Interval')) requiredHelpers.push('Interval');
  }

  let problemType: ProblemType = 'primitive';
  if (requiredHelpers.includes('ListNode')) problemType = 'linked_list';
  else if (requiredHelpers.includes('TreeNode')) problemType = 'binary_tree';
  else if (returnType.includes('[][]')) problemType = 'matrix';
  else if (returnType.includes('[]')) problemType = 'array';
  else if (returnType.toLowerCase() === 'string') problemType = 'string';

  return {
    metadataVersion: 1,
    problemType,
    functionName,
    returnType: normalizeType(returnType),
    parameters: parameters.map((p: any) => ({ name: p.name, type: normalizeType(p.type) })),
    requiredHelpers,
    imports: {
      java: '',
      cpp: '',
      python: '',
      javascript: ''
    }
  };
}

async function run() {
  console.log('Connecting to MongoDB...');
  await mongoose.connect(env.MONGODB_URL);
  console.log('Connected!');

  const problems = await Problem.find({});
  console.log(`Found ${problems.length} problems in DB.`);

  let updatedCount = 0;
  let failedCount = 0;
  const ops: any[] = [];

  for (const problem of problems) {
    const meta = inferMetadata(problem);
    if (meta) {
      ops.push({
        updateOne: {
          filter: { _id: problem._id },
          update: { $set: { metadata: meta } }
        }
      });
      updatedCount++;
    } else {
      failedCount++;
    }

    if (ops.length >= 100) {
      await Problem.bulkWrite(ops);
      ops.length = 0;
    }
  }

  if (ops.length > 0) {
    await Problem.bulkWrite(ops);
  }

  console.log(`Successfully generated and updated metadata for ${updatedCount} problems.`);
  if (failedCount > 0) {
    console.log(`Could not infer metadata for ${failedCount} problems (unsupported format/snippet missing).`);
  }

  await mongoose.disconnect();
  console.log('Disconnected. Done!');
}

run().catch(console.error);
