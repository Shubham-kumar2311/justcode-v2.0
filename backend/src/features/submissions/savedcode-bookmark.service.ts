import { SavedCode, ISavedCode } from './savedcode.model';
import { Bookmark, IBookmark } from './bookmark.model';
import { NotFoundError } from '../../shared/errors';
import mongoose from 'mongoose';

// ─── Saved Code Service ──────────────────────────────────────────────────────

export class SavedCodeService {
  /**
   * Upsert a code draft for a user/problem/language combo.
   * Creates a new record or updates the existing one.
   */
  public async saveCode(
    userId: string,
    problemId: string,
    language: string,
    code: string
  ): Promise<ISavedCode> {
    const saved = await SavedCode.findOneAndUpdate(
      { userId, problemId, language },
      { 
        $set: { code },
        $setOnInsert: { userId, problemId, language }
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return saved;
  }

  /**
   * Get saved code for a specific problem + language.
   * Returns null if no saved code exists (not an error).
   */
  public async getSavedCode(
    userId: string,
    problemId: string,
    language?: string
  ): Promise<ISavedCode | ISavedCode[] | null> {
    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      throw new NotFoundError('Problem');
    }

    if (language) {
      // Get saved code for specific language
      return SavedCode.findOne({ userId, problemId, language }).lean() as unknown as Promise<ISavedCode | null>;
    } else {
      // Get saved code for all languages for this problem
      return SavedCode.find({ userId, problemId }).lean() as unknown as Promise<ISavedCode[]>;
    }
  }
}

// ─── Bookmark Service ────────────────────────────────────────────────────────

export class BookmarkService {
  /**
   * Toggle bookmark for a problem. Returns true if bookmarked, false if removed.
   */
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

  /**
   * Get all bookmarks for a user, with problem details populated.
   */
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

  /**
   * Check if a problem is bookmarked by the user.
   */
  public async isBookmarked(userId: string, problemId: string): Promise<boolean> {
    const bookmark = await Bookmark.findOne({ userId, problemId });
    return !!bookmark;
  }
}

export const savedCodeService = new SavedCodeService();
export const bookmarkService = new BookmarkService();
