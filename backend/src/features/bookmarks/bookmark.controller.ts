import { Request, Response, NextFunction } from 'express';
import { bookmarkService } from './bookmark.service';

export class BookmarkController {
  public toggleBookmark = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await bookmarkService.toggleBookmark(
        req.user!._id,
        req.params.problemId
      );
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  };

  public getUserBookmarks = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { page = 1, limit = 20 } = req.query as any;
      const result = await bookmarkService.getUserBookmarks(
        req.user!._id,
        Number(page),
        Number(limit)
      );
      res.status(200).json({ success: true, ...result });
    } catch (err) {
      next(err);
    }
  };

  public isBookmarked = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bookmarked = await bookmarkService.isBookmarked(
        req.user!._id,
        req.params.problemId
      );
      res.status(200).json({ success: true, bookmarked });
    } catch (err) {
      next(err);
    }
  };
}

export const bookmarkController = new BookmarkController();
