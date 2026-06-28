import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IPlaylist extends Document {
  userId: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  description: string;
  problemIds: mongoose.Types.ObjectId[];
  problemCount: number;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const playlistSchema = new Schema<IPlaylist>(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, trim: true, lowercase: true },
    description: { type: String, default: '', trim: true, maxlength: 1000 },
    problemIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Problem' }],
    problemCount: { type: Number, default: 0 },
    isPublic: { type: Boolean, default: false },
  },
  { timestamps: true }
);

playlistSchema.index({ userId: 1, createdAt: -1 });
playlistSchema.index({ isPublic: 1 });
playlistSchema.index({ slug: 1, userId: 1 }, { unique: true });

export const Playlist: Model<IPlaylist> = mongoose.model<IPlaylist>('Playlist', playlistSchema);
