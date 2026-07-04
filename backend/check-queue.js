const Redis = require('ioredis');

async function main() {
  const r = new Redis('redis://localhost:6379', { lazyConnect: true, connectTimeout: 3000 });
  
  try {
    await r.connect();
    
    // Get all submission queue job keys sorted by timestamp
    const allJobKeys = (await r.keys('bull:submission-queue:*')).filter(k => /[0-9a-f]{24}$/.test(k));
    console.log('Total jobs in Redis:', allJobKeys.length);
    
    // Get last 10 jobs sorted by key (roughly chronological)
    allJobKeys.sort();
    const recent = allJobKeys.slice(-10);
    
    for (const key of recent) {
      const job = await r.hgetall(key);
      const id = key.split(':').pop();
      console.log(`\nJob ${id}:`);
      console.log('  name:', job.name);
      console.log('  queued:', new Date(parseInt(job.timestamp)).toISOString());
      console.log('  processedOn:', job.processedOn ? new Date(parseInt(job.processedOn)).toISOString() : 'NOT PROCESSED');
      console.log('  finishedOn:', job.finishedOn ? new Date(parseInt(job.finishedOn)).toISOString() : 'NOT FINISHED');
      console.log('  failedReason:', job.failedReason ? job.failedReason.substring(0, 80) : null);
      console.log('  attempts:', job.ats, '/', job.atm);
      // Is it still in any state queue?
      const inCompleted = await r.zscore('bull:submission-queue:completed', id);
      const inFailed = await r.zscore('bull:submission-queue:failed', id);
      console.log('  state:', inCompleted ? 'completed' : inFailed ? 'failed' : 'UNKNOWN/ACTIVE');
    }
    
    // Check current 'wait' and 'active' state
    console.log('\n--- Current queue state ---');
    const waitCount = await r.llen('bull:submission-queue:wait').catch(() => 0);
    console.log('wait (list):', waitCount);
    
  } catch (e) {
    console.error('Error:', e.message);
    console.error(e.stack);
  } finally {
    r.disconnect();
  }
}

main();
