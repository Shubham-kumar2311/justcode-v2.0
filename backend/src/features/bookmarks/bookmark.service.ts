import { Bookmark, IBookmark } from './bookmark.model';
import { NotFoundError } from '../../shared/errors';
import mongoose from 'mongoose';

export class BookmarkService {
  public async toggleBookmark(userId: string, problemId: string): Promise<{ bookmarked: boolean }> {
    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      throw new NotFoundError('Problem');
    }

    const existing = await Bookmark.findOne({ userId, problemId });
    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return { bookmarked: false };
    } else {
      await Bookmark.create({ userId, problemId });
      return { bookmarked: true };
    }
  }

  public async getUserBookmarks(userId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      Bookmark.find({ userId })
        .populate('problemId', 'title difficulty frontend_id slug topics')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Bookmark.countDocuments({ userId }),
    ]);

    return {
      data,
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  public async isBookmarked(userId: string, problemId: string): Promise<boolean> {
    const bookmark = await Bookmark.findOne({ userId, problemId });
    return !!bookmark;
  }
}

export const bookmarkService = new BookmarkService();
