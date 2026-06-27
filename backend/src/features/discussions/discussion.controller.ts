import { Request, Response, NextFunction } from 'express';
import { Discussion, Comment } from './discussion.model';
import { NotFoundError } from '../../shared/errors';

export class DiscussionController {
  // DISCUSSIONS
  public getProblemDiscussions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { problemId } = req.params;
      const discussions = await Discussion.find({ problemId })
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
      const { title, content } = req.body;
      const discussion = await Discussion.create({
        problemId,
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
      const discussion = await Discussion.findById(req.params.id).populate('userId', 'username avatar');
      if (!discussion) throw new NotFoundError('Discussion not found');
      res.status(200).json({ success: true, data: discussion });
    } catch (error) {
      next(error);
    }
  };

  public voteDiscussion = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const discussion = await Discussion.findById(req.params.id);
      if (!discussion) throw new NotFoundError('Discussion not found');

      const userId = req.user!._id;
      const hasVoted = discussion.upvotedBy.some(id => id.toString() === userId.toString());

      if (hasVoted) {
        discussion.upvotedBy = discussion.upvotedBy.filter(id => id.toString() !== userId.toString()) as any;
        discussion.upvotes -= 1;
      } else {
        discussion.upvotedBy.push(userId as any);
        discussion.upvotes += 1;
      }

      await discussion.save();
      res.status(200).json({ success: true, upvotes: discussion.upvotes, hasVoted: !hasVoted });
    } catch (error) {
      next(error);
    }
  };

  // COMMENTS
  public getDiscussionComments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id: discussionId } = req.params;
      const comments = await Comment.find({ discussionId })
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
      const comment = await Comment.create({
        discussionId,
        userId: req.user!._id,
        content,
        parentCommentId
      });
      await comment.populate('userId', 'username avatar');
      res.status(201).json({ success: true, data: comment });
    } catch (error) {
      next(error);
    }
  };

  public voteComment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const comment = await Comment.findById(req.params.commentId);
      if (!comment) throw new NotFoundError('Comment not found');

      const userId = req.user!._id;
      const hasVoted = comment.upvotedBy.some(id => id.toString() === userId.toString());

      if (hasVoted) {
        comment.upvotedBy = comment.upvotedBy.filter(id => id.toString() !== userId.toString()) as any;
        comment.upvotes -= 1;
      } else {
        comment.upvotedBy.push(userId as any);
        comment.upvotes += 1;
      }

      await comment.save();
      res.status(200).json({ success: true, upvotes: comment.upvotes, hasVoted: !hasVoted });
    } catch (error) {
      next(error);
    }
  };
}

export const discussionController = new DiscussionController();
