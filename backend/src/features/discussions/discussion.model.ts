import mongoose, { Document, Model, Schema } from 'mongoose';

export interface IDiscussion extends Document {
  problemId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  title: string;
  content: string;
  upvotedBy: mongoose.Types.ObjectId[];
  commentCount: number;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  upvotes: number; // Virtual field
}

const discussionSchema = new Schema<IDiscussion>(
  {
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, required: true, trim: true, maxlength: 10000 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    commentCount: { type: Number, default: 0 },
    isDeleted: { type: Boolean, default: false },
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

discussionSchema.virtual('upvotes').get(function () {
  return this.upvotedBy ? this.upvotedBy.length : 0;
});

discussionSchema.index({ problemId: 1, createdAt: -1 });
discussionSchema.index({ userId: 1 });

export const Discussion: Model<IDiscussion> = mongoose.model<IDiscussion>('Discussion', discussionSchema);

export interface IComment extends Document {
  discussionId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  content: string;
  upvotedBy: mongoose.Types.ObjectId[];
  parentCommentId?: mongoose.Types.ObjectId; // For nested replies
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  upvotes: number; // Virtual field
}

const commentSchema = new Schema<IComment>(
  {
    discussionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Discussion', required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 5000 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    parentCommentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Comment' },
    isDeleted: { type: Boolean, default: false },
  },
  { 
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

commentSchema.virtual('upvotes').get(function () {
  return this.upvotedBy ? this.upvotedBy.length : 0;
});

commentSchema.index({ discussionId: 1, createdAt: 1 });
commentSchema.index({ parentCommentId: 1 });
commentSchema.index({ userId: 1 });

export const Comment: Model<IComment> = mongoose.model<IComment>('Comment', commentSchema);
