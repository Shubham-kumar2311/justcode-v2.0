import mongoose from 'mongoose';
import fs from 'fs';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';
import { Testcase } from './src/features/problems/testcase.model';

async function restore() {
  await mongoose.connect(env.MONGODB_URL);
  
  try {
    console.log('Loading testcases.json...');
    const data = JSON.parse(fs.readFileSync('./data/testcases.json', 'utf8'));
    
    // 1. Two Sum
    const twoSumProblem = await Problem.findOne({ title: /Two Sum/i });
    if (twoSumProblem) {
      const tsData = data.find((d: any) => d.problemId === 1);
      if (tsData && tsData.hiddenTests) {
        let tc = await Testcase.findOne({ problemId: twoSumProblem._id });
        if (!tc) tc = new Testcase({ problemId: twoSumProblem._id });
        await Testcase.updateOne({ _id: tc._id }, { $set: { hiddenTests: tsData.hiddenTests } }, { upsert: true });
        console.log(`Restored ${tsData.hiddenTests.length} hidden testcases for Two Sum`);
      }
    }

    // 2. Add Two Numbers
    const addTwoNumbersProblem = await Problem.findOne({ title: /Add Two Numbers/i });
    if (addTwoNumbersProblem) {
      const atnData = data.find((d: any) => d.problemId === 2);
      if (atnData && atnData.hiddenTests) {
        let tc = await Testcase.findOne({ problemId: addTwoNumbersProblem._id });
        if (!tc) tc = new Testcase({ problemId: addTwoNumbersProblem._id });
        await Testcase.updateOne({ _id: tc._id }, { $set: { hiddenTests: atnData.hiddenTests } }, { upsert: true });
        console.log(`Restored ${atnData.hiddenTests.length} hidden testcases for Add Two Numbers`);
      }
    }

    console.log('Done restoring testcases!');
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await mongoose.disconnect();
  }
}

restore();
