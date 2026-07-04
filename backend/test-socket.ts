import { io } from 'socket.io-client';
import jwt from 'jsonwebtoken';
import { env } from './src/config/env';
import Redis from 'ioredis';
import { connectToMongoDB } from './src/config/db';
import { User } from './src/features/users/user.model';

async function main() {
  await connectToMongoDB();
  const user = await User.findOne();
  if (!user) {
    console.log('No user found');
    process.exit(1);
  }
  
  const userId = user._id.toString();
  console.log('Found user:', userId);
  
  const payload = {
    _id: userId,
    email: user.email,
    username: user.username,
    role: user.role
  };
  
  const token = jwt.sign(payload, env.JWT_SECRET, { expiresIn: '1h' });
  
  console.log('Generated token');
  
  const socket = io('http://localhost:8001', {
    extraHeaders: {
      cookie: `access_token=${token}`
    }
  });
  
  socket.on('connect', () => {
    console.log('Socket connected successfully!');
    
    // Now trigger a redis publish
    setTimeout(async () => {
      console.log('Publishing test event to redis...');
      const r = new Redis('redis://localhost:6379');
      await r.publish('socket:emit', JSON.stringify({
        room: `user:${userId}`,
        event: 'submission:status_update',
        data: {
          submissionId: 'test-sub-123',
          status: 'RUNNING'
        }
      }));
      console.log('Published!');
    }, 1000);
  });
  
  socket.on('submission:status_update', (data: any) => {
    console.log('RECEIVED EVENT OVER SOCKET!', data);
    process.exit(0);
  });
  
  socket.on('connect_error', (err: any) => {
    console.error('Socket connect error:', err);
    process.exit(1);
  });
  
  setTimeout(() => {
    console.log('Timeout waiting for event');
    process.exit(1);
  }, 5000);
}

main().catch(console.error);
