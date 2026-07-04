import Redis from 'ioredis';

async function main() {
  const r = new Redis('redis://localhost:6379');
  await r.subscribe('socket:emit');
  console.log('Listening on socket:emit...');
  
  r.on('message', (channel, message) => {
    console.log(`[${new Date().toISOString()}] Received on ${channel}: ${message}`);
  });
}

main().catch(console.error);
