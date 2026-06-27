import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IDiscussion extends Document {
  problemId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  upvotes: number;
  upvotedBy: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const discussionSchema = new Schema<IDiscussion>(
  {
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    content: { type: String, required: true },
    upvotes: { type: Number, default: 0 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

discussionSchema.index({ problemId: 1, createdAt: -1 });

export const Discussion: Model<IDiscussion> = mongoose.model<IDiscussion>('Discussion', discussionSchema);

export interface IComment extends Document {
  discussionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  content: string;
  upvotes: number;
  upvotedBy: mongoose.Types.ObjectId[];
  parentCommentId?: mongoose.Types.ObjectId; // For nested replies
  createdAt: Date;
  updatedAt: Date;
}

const commentSchema = new Schema<IComment>(
  {
    discussionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    upvotes: { type: Number, default: 0 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment' },
  },
  { timestamps: true }
);

commentSchema.index({ discussionId: 1, createdAt: 1 });

export const Comment: Model<IComment> = mongoose.model<IComment>('Comment', commentSchema);
