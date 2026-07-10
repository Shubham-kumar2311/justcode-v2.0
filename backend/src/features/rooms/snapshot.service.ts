import mongoose from 'mongoose';
import { RoomSnapshot, IRoomSnapshot } from './models/roomSnapshot.model';
import { CodingRoom } from './models/codingRoom.model';
import { RoomActivityLog } from './models/roomActivityLog.model';
import { getIOSafely } from '../../config/socket';

export class SnapshotService {
  private autoSnapshotIntervals: Map<string, NodeJS.Timeout> = new Map();

  public async createSnapshot(
    roomId: mongoose.Types.ObjectId,
    trigger: 'auto' | 'manual' | 'pre-execution' | 'pre-submission' | 'pre-end',
    content: string,
    language: string,
    yDocState?: Buffer,
    createdBy?: mongoose.Types.ObjectId,
    label?: string,
    participantCount: number = 0,
    cursorPositions: { userId: string; position: number }[] = []
  ): Promise<IRoomSnapshot> {
    const snapshot = await RoomSnapshot.create({
      roomId,
      createdBy,
      trigger,
      label,
      content,
      language,
      yDocState,
      metadata: {
        participantCount,
        cursorPositions,
      },
    });

    try {
      await RoomActivityLog.create({ roomId, action: 'snapshot-created', userId: createdBy, meta: { snapshotId: snapshot._id, trigger } });
      
      const io = getIOSafely();
      if (io) {
        io.to(`room_${roomId.toString()}`).emit('snapshot-created', {
          snapshotId: snapshot._id,
          label: snapshot.label,
          trigger: snapshot.trigger,
          createdAt: snapshot.createdAt,
        });
      }
    } catch (err) {
      console.error('Failed to log snapshot creation or emit event', err);
    }

    return snapshot;
  }

  public async listSnapshots(roomId: string | mongoose.Types.ObjectId, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;
    const snapshots = await RoomSnapshot.find({ roomId })
      .select('-content -yDocState') // Exclude heavy fields for list
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('createdBy', 'username');

    const total = await RoomSnapshot.countDocuments({ roomId });

    return { snapshots, total, page, totalPages: Math.ceil(total / limit) };
  }

  public async getSnapshot(snapshotId: string | mongoose.Types.ObjectId): Promise<IRoomSnapshot | null> {
    return RoomSnapshot.findById(snapshotId).populate('createdBy', 'username');
  }

  // Returns diff in a simplified way or just the two snapshots. For simplicity, just return them and let frontend diff.
  public async getSnapshotsForCompare(snapshotIdA: string, snapshotIdB: string) {
    const [snapA, snapB] = await Promise.all([
      RoomSnapshot.findById(snapshotIdA),
      RoomSnapshot.findById(snapshotIdB),
    ]);
    return { snapA, snapB };
  }

  // Auto Snapshots
  public scheduleAutoSnapshots(roomId: string, intervalMinutes: number, getRoomStateFn: () => { content: string, language: string, yDocState: Buffer, participantCount: number }) {
    this.stopAutoSnapshots(roomId); // Ensure no duplicate
    
    if (intervalMinutes <= 0) return;

    const intervalMs = intervalMinutes * 60 * 1000;
    const timeout = setInterval(async () => {
      try {
        const room = await CodingRoom.findById(roomId);
        if (!room || room.status === 'ended') {
          this.stopAutoSnapshots(roomId);
          return;
        }

        const state = getRoomStateFn();
        if (state) {
          await this.createSnapshot(
            room._id as mongoose.Types.ObjectId,
            'auto',
            state.content,
            state.language,
            state.yDocState,
            undefined, // No createdBy for auto
            'Auto Snapshot',
            state.participantCount,
            []
          );
        }
      } catch (err) {
        console.error('Auto snapshot failed for room', roomId, err);
      }
    }, intervalMs);

    this.autoSnapshotIntervals.set(roomId, timeout);
  }

  public stopAutoSnapshots(roomId: string) {
    const timeout = this.autoSnapshotIntervals.get(roomId);
    if (timeout) {
      clearInterval(timeout);
      this.autoSnapshotIntervals.delete(roomId);
    }
  }
}

export const snapshotService = new SnapshotService();
