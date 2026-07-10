import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { Discussion, Comment } from './discussion.model';
import { Problem } from '../problems/problem.model';
import { NotFoundError, ForbiddenError } from '../../shared/errors';

export class DiscussionController {
  // DISCUSSIONS
  public getProblemDiscussions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { problemId } = req.params;
      let actualProblemId = problemId;
      if (!mongoose.Types.ObjectId.isValid(problemId)) {
        const problem = await Problem.findOne({ slug: problemId }).select('_id');
        if (!problem) throw new NotFoundError('Problem not found');
        actualProblemId = problem._id.toString();
      }

      const discussions = await Discussion.find({ problemId: actualProblemId, isDeleted: false })
        .populate('userId', 'username avatar')
        .sort({ createdAt: -1 });
      res.status(200).json({ success: true, data: discussions });
    } catch (error) {
      next(error);
    }
  };

  public createDiscussion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { problemId } = req.params;
      let actualProblemId = problemId;
      if (!mongoose.Types.ObjectId.isValid(problemId)) {
        const problem = await Problem.findOne({ slug: problemId }).select('_id');
        if (!problem) throw new NotFoundError('Problem not found');
        actualProblemId = problem._id.toString();
      }

      const { title, content } = req.body;
      const discussion = await Discussion.create({
        problemId: actualProblemId,
        userId: req.user!._id,
        title,
        content
      });
      await discussion.populate('userId', 'username avatar');
      res.status(201).json({ success: true, data: discussion });
    } catch (error) {
      next(error);
    }
  };

  public getDiscussion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const discussion = await Discussion.findOne({ _id: req.params.id, isDeleted: false })
        .populate('userId', 'username avatar');
      if (!discussion) throw new NotFoundError('Discussion not found');
      res.status(200).json({ success: true, data: discussion });
    } catch (error) {
      next(error);
    }
  };

  public deleteDiscussion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const discussionId = req.params.id;
      const discussion = await Discussion.findOne({ _id: discussionId, isDeleted: false });
      if (!discussion) throw new NotFoundError('Discussion not found');
      
      if (discussion.userId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
        throw new ForbiddenError('Not authorized to delete this discussion');
      }

      await Discussion.findByIdAndUpdate(discussionId, { isDeleted: true });
      await Comment.updateMany({ discussionId }, { isDeleted: true });

      res.status(200).json({ success: true, message: 'Discussion deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  public voteDiscussion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const discussionId = req.params.id;
      const userId = req.user!._id;
      
      const discussion = await Discussion.findOne({ _id: discussionId, isDeleted: false });
      if (!discussion) throw new NotFoundError('Discussion not found');

      const hasVoted = discussion.upvotedBy.some(id => id.toString() === userId.toString());

      const updateOp = hasVoted
        ? { $pull: { upvotedBy: userId } }
        : { $addToSet: { upvotedBy: userId } };

      const updatedDiscussion = await Discussion.findByIdAndUpdate(discussionId, updateOp, { new: true });
      
      res.status(200).json({ 
        success: true, 
        upvotes: updatedDiscussion?.upvotes || 0, 
        hasVoted: !hasVoted 
      });
    } catch (error) {
      next(error);
    }
  };

  // COMMENTS
  public getDiscussionComments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: discussionId } = req.params;
      const comments = await Comment.find({ discussionId, isDeleted: false })
        .populate('userId', 'username avatar')
        .sort({ createdAt: 1 });
      res.status(200).json({ success: true, data: comments });
    } catch (error) {
      next(error);
    }
  };

  public createComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: discussionId } = req.params;
      const { content, parentCommentId } = req.body;
      
      const discussion = await Discussion.findOne({ _id: discussionId, isDeleted: false });
      if (!discussion) throw new NotFoundError('Discussion not found');

      const comment = await Comment.create({
        discussionId,
        userId: req.user!._id,
        content,
        parentCommentId
      });
      await comment.populate('userId', 'username avatar');
      
      await Discussion.findByIdAndUpdate(discussionId, { $inc: { commentCount: 1 } });

      res.status(201).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  };

  public deleteComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commentId = req.params.commentId;
      const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
      if (!comment) throw new NotFoundError('Comment not found');

      if (comment.userId.toString() !== req.user!._id.toString() && req.user!.role !== 'admin') {
        throw new ForbiddenError('Not authorized to delete this comment');
      }

      await Comment.findByIdAndUpdate(commentId, { isDeleted: true });
      await Discussion.findByIdAndUpdate(comment.discussionId, { $inc: { commentCount: -1 } });

      res.status(200).json({ success: true, message: 'Comment deleted successfully' });
    } catch (error) {
      next(error);
    }
  };

  public voteComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const commentId = req.params.commentId;
      const userId = req.user!._id;

      const comment = await Comment.findOne({ _id: commentId, isDeleted: false });
      if (!comment) throw new NotFoundError('Comment not found');

      const hasVoted = comment.upvotedBy.some(id => id.toString() === userId.toString());

      const updateOp = hasVoted
        ? { $pull: { upvotedBy: userId } }
        : { $addToSet: { upvotedBy: userId } };

      const updatedComment = await Comment.findByIdAndUpdate(commentId, updateOp, { new: true });

      res.status(200).json({ 
        success: true, 
        upvotes: updatedComment?.upvotes || 0, 
        hasVoted: !hasVoted 
      });
    } catch (error) {
      next(error);
    }
  };
}

export const discussionController = new DiscussionController();
