import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IBookmark extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  problemId: mongoose.Types.ObjectId;
  createdAt: Date;
}

const bookmarkSchema = new Schema<IBookmark>(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    problemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Problem',
      required: true,
    },
  },
  { timestamps: true }
);

// One bookmark per user/problem — enforces toggle uniqueness
bookmarkSchema.index({ userId: 1, problemId: 1 }, { unique: true });
// Fast lookup of all bookmarks for a user
bookmarkSchema.index({ userId: 1, createdAt: -1 });

export const Bookmark: Model<IBookmark> = mongoose.model<IBookmark>('Bookmark', bookmarkSchema);
