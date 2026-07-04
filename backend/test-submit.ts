import { connectToMongoDB } from './src/config/db';
import { User } from './src/features/users/user.model';
import { Problem } from './src/features/problems/problem.model';
import { submissionService } from './src/features/submissions/submission.service';

async function main() {
  await connectToMongoDB();
  
  const user = await User.findOne();
  if (!user) {
    console.log('No user');
    process.exit(1);
  }
  
  const problem = await Problem.findOne();
  if (!problem) {
    console.log('No problem');
    process.exit(1);
  }
  
  console.log(`Submitting for user ${user._id} and problem ${problem._id}`);
  
  const result = await submissionService.submitCode(user._id.toString(), {
    code: 'console.log("hello");',
    language: 'javascript',
    problemId: problem._id.toString()
  });
  
  console.log('Submitted!', result);
  process.exit(0);
}

main().catch(console.error);
