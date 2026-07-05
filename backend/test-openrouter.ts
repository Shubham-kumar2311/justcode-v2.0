import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const MODELS_TO_TEST = [
  'google/gemini-2.0-flash-lite-preview-02-05:free',
  'google/gemini-2.5-pro:free',
  'deepseek/deepseek-r1-distill-llama-70b:free',
  'meta-llama/llama-3.1-8b-instruct:free',
  'qwen/qwen-2.5-coder-32b-instruct:free',
  'google/gemini-2.0-pro-exp-02-05:free',
  'deepseek/deepseek-r1:free',
  'cognitivecomputations/dolphin3.0-r1-mistral-24b:free',
  'mistralai/mistral-nemo:free',
  'meta-llama/llama-3.2-3b-instruct:free',
  'openai/gpt-oss-120b:free',
  'meta-llama/llama-3.3-70b-instruct:free'
];

async function testModels() {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    console.error('No OPENROUTER_API_KEY found in .env');
    process.exit(1);
  }

  console.log('Testing OpenRouter models...\n');

  for (const model of MODELS_TO_TEST) {
    try {
      process.stdout.write(`Testing ${model}... `);
      
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'user', content: 'Say strictly the word "OK"' }],
          max_tokens: 10
        })
      });

      if (res.ok) {
        const data = await res.json();
        console.log(`✅ SUCCESS (Responded: ${data.choices?.[0]?.message?.content})`);
      } else {
        const err = await res.json();
        console.log(`❌ FAILED (${res.status}): ${err.error?.message || 'Unknown error'}`);
      }
    } catch (e: any) {
      console.log(`❌ FAILED (Network Error): ${e.message}`);
    }
  }
}

testModels();
