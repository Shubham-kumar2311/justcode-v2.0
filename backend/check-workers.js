require('dotenv').config({ path: 'e:/JUSTCODE/.env' });
const { Queue } = require('bullmq');

async function main() {
  const queue = new Queue('submission-queue', {
    connection: { url: process.env.REDIS_URL || 'redis://localhost:6379' }
  });

  // Check existing pending jobs
  const waiting = await queue.getWaiting();
  const active = await queue.getActive();
  const failed = await queue.getFailed();
  
  console.log('Queue stats:');
  console.log('  waiting:', waiting.length);
  console.log('  active:', active.length);
  console.log('  failed:', failed.length);
  
  // Check if new worker is alive
  const workers = await queue.getWorkers();
  console.log('\nWorkers connected:', workers.length);
  for (const w of workers) {
    console.log(' -', w.id, 'addr:', w.addr);
  }
  
  await queue.close();
  console.log('\nDone.');
}
main().catch(e => { console.error(e.message); process.exit(1); });
