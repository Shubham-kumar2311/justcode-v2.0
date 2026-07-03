import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';

async function seedAddTwoNumbers() {
  await mongoose.connect(env.MONGODB_URL);
  
  try {
    let problem = await Problem.findOne({ title: /Add Two Numbers/i });
    
    if (!problem) {
      console.log('Add Two Numbers problem not found! Creating one...');
      problem = await Problem.create({
        title: 'Add Two Numbers',
        difficulty: 'Medium',
        description: 'You are given two non-empty linked lists representing two non-negative integers. The digits are stored in reverse order, and each of their nodes contains a single digit. Add the two numbers and return the sum as a linked list.',
        tags: ['Linked List', 'Math'],
        author: new mongoose.Types.ObjectId() // Mock author
      });
    }

    console.log(`Found/Created problem: ${problem.title} (${problem._id})`);

    // Add metadata for linked lists (we'll map it to arrays for simplicity, or we can use linked list parsing if supported)
    // Wait, the execution engine generator handles primitive arrays, but linked lists?
    // Let's check how we want to handle linked lists. If the engine doesn't support linked list deserialization natively yet,
    // we can define the parameter as int[] and the return as int[] and write the logic that way, or we can add support for ListNode.
    // For now, let's assume they want the array representation (which is how LeetCode inputs are formatted).
    
    problem.metadata = {
      functionName: 'addTwoNumbers',
      returnType: 'ListNode',
      parameters: [
        { name: 'l1', type: 'ListNode' },
        { name: 'l2', type: 'ListNode' }
      ],
      requiredHelpers: ['ListNode']
    } as any;
    
    // Set snippet
    problem.codeSnippets.set('javascript', '/**\n * @param {ListNode} l1\n * @param {ListNode} l2\n * @return {ListNode}\n */\nvar addTwoNumbers = function(l1, l2) {\n    \n};');
    problem.codeSnippets.set('cpp', 'class Solution {\npublic:\n    ListNode* addTwoNumbers(ListNode* l1, ListNode* l2) {\n        \n    }\n};');
    problem.codeSnippets.set('java', 'class Solution {\n    public ListNode addTwoNumbers(ListNode l1, ListNode l2) {\n        \n    }\n}');
    problem.codeSnippets.set('python', 'class Solution:\n    def addTwoNumbers(self, l1: Optional[ListNode], l2: Optional[ListNode]) -> Optional[ListNode]:\n        pass');

    await problem.save();
    console.log('Added metadata & snippets to problem.');

    // Add testcases
    let testcase = await Testcase.findOne({ problemId: problem._id });
    if (!testcase) {
      testcase = await Testcase.create({ problemId: problem._id, sampleTests: [], hiddenTests: [] });
    }
    
    testcase.sampleTests = [
      {
        input: { l1: [2, 4, 3], l2: [5, 6, 4] },
        output: [7, 0, 8],
        explanation: "342 + 465 = 807."
      },
      {
        input: { l1: [0], l2: [0] },
        output: [0],
        explanation: "0 + 0 = 0."
      },
      {
        input: { l1: [9,9,9,9,9,9,9], l2: [9,9,9,9] },
        output: [8,9,9,9,0,0,0,1],
        explanation: "9999999 + 9999 = 10009998."
      }
    ] as any;
    
    testcase.hiddenTests = [
      {
        input: { l1: [2, 4, 3], l2: [5, 6, 4] },
        output: [7, 0, 8]
      }
    ] as any;
    
    testcase.isActive = true;
    await testcase.save();
    console.log('Added testcases.');
    console.log('Done! You can now test execution on the frontend for problem:', problem.title);

  } catch (err) {
    console.error('Error during test:', err);
  } finally {
    await mongoose.disconnect();
  }
}

seedAddTwoNumbers();
