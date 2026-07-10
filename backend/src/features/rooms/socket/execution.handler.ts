import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { CodingRoom } from '../models/codingRoom.model';
import { playbackService } from '../playback.service';
import { snapshotService } from '../snapshot.service';
import { executionService } from '../../execution/execution.service';
import { logger } from '../../../utils/logger';
import mongoose from 'mongoose';

export function registerExecutionHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('execution-start', async (data: { code: string, language: string, stdin?: string }, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    
    try {
      const room = await CodingRoom.findById(socket.roomId);
      if (!room) return;

      if (!room.settings.allowCodeExecution) {
        if (ack) ack({ success: false, error: 'Execution is disabled' });
        return;
      }

      // Broadcast execution start
      io.to(`room_${socket.roomId}`).emit('execution-start', { userId: socket.user._id, username: socket.user.username });
      
      // Auto snapshot before execution
      if (room.settings.enableSnapshots) {
        await snapshotService.createSnapshot(
          new mongoose.Types.ObjectId(socket.roomId),
          'pre-execution',
          data.code,
          data.language,
          undefined,
          new mongoose.Types.ObjectId(socket.user._id),
          'Pre-Execution Snapshot'
        );
      }

      playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'execution-start', { language: data.language }, new mongoose.Types.ObjectId(socket.user._id));

      if (ack) ack({ success: true });

      try {
        const execRes = await executionService.runFreeformCode(data.code, data.language, data.stdin || '');
        const verdict = execRes.statusDescription || (execRes.statusId === 3 ? 'Success' : 'Error');
        const result = {
          stdout: execRes.stdout || '',
          stderr: execRes.stderr || execRes.compileOutput || '',
          compileOutput: execRes.compileOutput || '',
          runtime: execRes.runtimeMs || 0,
          memory: execRes.memoryKB || 0,
          verdict,
        };

        io.to(`room_${socket.roomId}`).emit('execution-output', result);
        io.to(`room_${socket.roomId}`).emit('execution-finished', {
          userId: socket.user._id,
          username: socket.user.username,
          verdict,
          result,
        });

        playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'execution-finished', result, new mongoose.Types.ObjectId(socket.user._id));
      } catch (execError: any) {
        logger.error('Room execution error', execError);
        const errorResult = {
          stdout: '',
          stderr: execError.message || 'Execution failed',
          compileOutput: '',
          runtime: 0,
          memory: 0,
          verdict: 'Error',
        };
        io.to(`room_${socket.roomId}`).emit('execution-output', errorResult);
        io.to(`room_${socket.roomId}`).emit('execution-finished', {
          userId: socket.user._id,
          username: socket.user.username,
          verdict: 'Error',
          result: errorResult,
        });
      }

    } catch (err) {
      logger.error('execution-start error', err);
      if (ack) ack({ success: false });
    }
  });
}

