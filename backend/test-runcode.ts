import mongoose from 'mongoose';
import { executionService } from './src/features/execution/execution.service';
import { connectToMongoDB } from './src/config/db';

async function main() {
  await connectToMongoDB();
  console.log('Connected to DB');

  const code = `class Solution {
    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {
    }
}`;

  console.log('Running code...');
  const result = await executionService.runCode(code, 'java', '66854b41a388b17b3f94c03b', 'submit');
  
  console.log('Result:', JSON.stringify({
    submissionStatus: result.submissionStatus,
    compilationError: result.compilationError,
    time: result.runtimeMs,
  }, null, 2));

  process.exit(0);
}

main().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
