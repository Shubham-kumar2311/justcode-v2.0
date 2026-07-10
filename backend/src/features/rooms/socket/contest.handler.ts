import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { roomContestService } from '../roomContest.service';
import { snapshotService } from '../snapshot.service';
import { CodingRoom } from '../models/codingRoom.model';
import { logger } from '../../../utils/logger';
import mongoose from 'mongoose';

export function registerContestHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('contest-submit', async (data: { problemId: string, code: string, language: string }, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;

    try {
      const room = await CodingRoom.findById(socket.roomId);
      if (!room || room.status !== 'active') {
        if (ack) ack({ success: false, error: 'Room is not active' });
        return;
      }

      if (room.settings.enableSnapshots) {
        await snapshotService.createSnapshot(
          new mongoose.Types.ObjectId(socket.roomId),
          'pre-submission',
          data.code,
          data.language,
          undefined,
          new mongoose.Types.ObjectId(socket.user._id),
          'Pre-Submission Snapshot'
        );
      }

      // Call service to submit
      const result = await roomContestService.submitCode(
        socket.roomId,
        new mongoose.Types.ObjectId(socket.user._id),
        data.problemId,
        data.code,
        data.language
      );

      if (ack) ack({ success: true, submissionId: result.submissionId });

      // In real implementation, the Judge0 webhook would call updateStandingAfterVerdict
      // We simulate immediate grading for MVP without actual webhook config overhead
      setTimeout(async () => {
        // Random outcome for testing, replace with real hook listener
        const verdict = Math.random() > 0.5 ? 'ACCEPTED' : 'WRONG_ANSWER';
        await roomContestService.updateStandingAfterVerdict(result.roomContestSubmissionId.toString(), verdict);
      }, 3000);

    } catch (err: any) {
      logger.error('contest-submit error', err);
      if (ack) ack({ success: false, error: err.message || 'Submission failed' });
    }
  });
}
