import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IRoomPlaybackEvent extends Document {
  roomId: mongoose.Types.ObjectId;
  timestamp: Date;
  offsetMs: number;
  type:
    | 'editor-update'
    | 'cursor-update'
    | 'selection-update'
    | 'chat-message'
    | 'user-joined'
    | 'user-left'
    | 'execution-start'
    | 'execution-finished'
    | 'language-change'
    | 'snapshot'
    | 'room-start'
    | 'room-end';
  userId?: mongoose.Types.ObjectId;
  data: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const roomPlaybackEventSchema = new Schema<IRoomPlaybackEvent>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    timestamp: { type: Date, required: true, default: Date.now },
    offsetMs: { type: Number, required: true },
    type: {
      type: String,
      enum: [
        'editor-update',
        'cursor-update',
        'selection-update',
        'chat-message',
        'user-joined',
        'user-left',
        'execution-start',
        'execution-finished',
        'language-change',
        'snapshot',
        'room-start',
        'room-end',
      ],
      required: true,
    },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    data: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

roomPlaybackEventSchema.index({ roomId: 1, offsetMs: 1 });
roomPlaybackEventSchema.index({ timestamp: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 }); // 30 days TTL

export const RoomPlaybackEvent: Model<IRoomPlaybackEvent> = mongoose.model<IRoomPlaybackEvent>('RoomPlaybackEvent', roomPlaybackEventSchema);
