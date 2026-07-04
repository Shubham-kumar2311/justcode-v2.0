import mongoose from 'mongoose';
import { env } from './src/config/env';
import { Problem } from './src/features/problems/problem.model';

async function check() {
  await mongoose.connect(env.MONGODB_URL);
  
  const titles = [
    'Two Sum',
    'Add Two Numbers',
    'Longest Substring Without Repeating Characters',
    'Median of Two Sorted Arrays',
    'Merge Two Sorted Lists',
    'Number of Islands',
    'Valid Parentheses'
  ];

  const problems = await Problem.find({ title: { $in: titles } });
  for (const p of problems) {
    console.log(`\n=== ${p.title} (${p.difficulty}) ===`);
    console.log(JSON.stringify(p.metadata, null, 2));
  }

  await mongoose.disconnect();
}

check().catch(console.error);
