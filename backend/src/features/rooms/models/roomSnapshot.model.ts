import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IRoomSnapshot extends Document {
  roomId: mongoose.Types.ObjectId;
  createdBy?: mongoose.Types.ObjectId;
  trigger: 'auto' | 'manual' | 'pre-execution' | 'pre-submission' | 'pre-end';
  label?: string;
  content: string;
  language: string;
  yDocState?: Buffer;
  metadata: {
    participantCount: number;
    cursorPositions: { userId: string; position: number }[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const roomSnapshotSchema = new Schema<IRoomSnapshot>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    trigger: {
      type: String,
      enum: ['auto', 'manual', 'pre-execution', 'pre-submission', 'pre-end'],
      required: true,
    },
    label: { type: String },
    content: { type: String, required: true },
    language: { type: String, required: true },
    yDocState: { type: Buffer },
    metadata: {
      participantCount: { type: Number, default: 0 },
      cursorPositions: [
        {
          userId: { type: String, required: true },
          position: { type: Number, required: true },
        },
      ],
    },
  },
  { timestamps: true }
);

roomSnapshotSchema.index({ roomId: 1, createdAt: -1 });
roomSnapshotSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 }); // 30 days TTL

export const RoomSnapshot: Model<IRoomSnapshot> = mongoose.model<IRoomSnapshot>('RoomSnapshot', roomSnapshotSchema);
