import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IPlaylist extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  problemIds: mongoose.Types.ObjectId[];
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const playlistSchema = new Schema<IPlaylist>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Playlist: Model<IPlaylist> = mongoose.model<IPlaylist>('Playlist', playlistSchema);
