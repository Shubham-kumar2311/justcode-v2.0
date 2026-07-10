import mongoose, { Document, Model, Schema } from 'mongoose';
import { RoomSettings } from './codingRoom.model';

export interface IRoomTemplate extends Document {
  name: string;
  description: string;
  mode: 'collaborative' | 'contest' | 'interview' | 'classroom' | 'practice';
  defaultSettings: Partial<RoomSettings>;
  isSystemTemplate: boolean;
  createdBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const roomTemplateSchema = new Schema<IRoomTemplate>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    mode: {
      type: String,
      enum: ['collaborative', 'contest', 'interview', 'classroom', 'practice'],
      required: true,
    },
    defaultSettings: { type: Schema.Types.Mixed, default: {} },
    isSystemTemplate: { type: Boolean, default: false },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export const RoomTemplate: Model<IRoomTemplate> = mongoose.model<IRoomTemplate>('RoomTemplate', roomTemplateSchema);
