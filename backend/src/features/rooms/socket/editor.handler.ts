import { Namespace } from 'socket.io';
import { RoomSocket } from './rooms.namespace';
import { playbackService } from '../playback.service';
import { snapshotService } from '../snapshot.service';
import { logger } from '../../../utils/logger';
import mongoose from 'mongoose';
import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';

// In-memory store for Yjs documents
const yDocs = new Map<string, Y.Doc>();

function getYDoc(roomId: string): Y.Doc {
  let doc = yDocs.get(roomId);
  if (!doc) {
    doc = new Y.Doc();
    yDocs.set(roomId, doc);
  }
  return doc;
}

export function registerEditorHandlers(io: Namespace, socket: RoomSocket) {
  socket.on('sync-step-1', (stateVector: number[], ack?: (res: any) => void) => {
    if (!socket.roomId) return;
    try {
      const doc = getYDoc(socket.roomId);
      const sv = stateVector && stateVector.length > 0 ? new Uint8Array(stateVector) : undefined;
      const update = Y.encodeStateAsUpdate(doc, sv);
      if (ack) ack({ success: true, update: Array.from(update) });
    } catch (err) {
      logger.error('sync-step-1 error', err);
      if (ack) ack({ success: false });
    }
  });

  socket.on('editor-update', async (update: number[] | Uint8Array) => {
    if (!socket.user || !socket.roomId) return;
    
    // Apply update to in-memory doc
    const doc = getYDoc(socket.roomId);
    const uint8Update = update instanceof Uint8Array ? update : new Uint8Array(update as number[]);
    Y.applyUpdate(doc, uint8Update);

    // Broadcast to others as Array
    const updateArray = Array.from(uint8Update);
    socket.to(`room_${socket.roomId}`).emit('editor-update', updateArray);

    // Optional: Log playback
    playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'editor-update', { update: updateArray }, new mongoose.Types.ObjectId(socket.user._id));
  });

  socket.on('cursor-update', (cursor: any) => {
    if (!socket.user || !socket.roomId) return;
    socket.to(`room_${socket.roomId}`).emit('cursor-update', { userId: socket.user._id, cursor });
    playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'cursor-update', { cursor }, new mongoose.Types.ObjectId(socket.user._id));
  });

  socket.on('selection-update', (selection: any) => {
    if (!socket.user || !socket.roomId) return;
    socket.to(`room_${socket.roomId}`).emit('selection-update', { userId: socket.user._id, selection });
    playbackService.appendEvent(new mongoose.Types.ObjectId(socket.roomId), 'selection-update', { selection }, new mongoose.Types.ObjectId(socket.user._id));
  });

  socket.on('snapshot-request', async (data: { content: string, language: string, label?: string }, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    try {
      const doc = getYDoc(socket.roomId);
      const state = Y.encodeStateAsUpdate(doc);

      await snapshotService.createSnapshot(
        new mongoose.Types.ObjectId(socket.roomId),
        'manual',
        data.content,
        data.language,
        Buffer.from(state),
        new mongoose.Types.ObjectId(socket.user._id),
        data.label
      );

      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('snapshot-request error', err);
      if (ack) ack({ success: false });
    }
  });

  socket.on('restore-snapshot', async (snapshotId: string, ack?: (res: any) => void) => {
    if (!socket.user || !socket.roomId) return;
    try {
      const snapshot = await snapshotService.getSnapshot(snapshotId);
      if (!snapshot) {
        if (ack) ack({ success: false, error: 'Snapshot not found' });
        return;
      }
      
      io.to(`room_${socket.roomId}`).emit('snapshot-restored', {
        snapshotId: snapshot._id,
        content: snapshot.content,
        language: snapshot.language,
      });

      if (ack) ack({ success: true });
    } catch (err) {
      logger.error('restore-snapshot error', err);
      if (ack) ack({ success: false });
    }
  });
}
