import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IRoomChatMessage extends Document {
  roomId: mongoose.Types.ObjectId;
  userId?: mongoose.Types.ObjectId;
  type: 'message' | 'system';
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

const roomChatMessageSchema = new Schema<IRoomChatMessage>(
  {
    roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'CodingRoom', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    type: { type: String, enum: ['message', 'system'], default: 'message' },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

roomChatMessageSchema.index({ roomId: 1, createdAt: -1 });

export const RoomChatMessage: Model<IRoomChatMessage> = mongoose.model<IRoomChatMessage>('RoomChatMessage', roomChatMessageSchema);
