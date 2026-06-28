import { SavedCode, ISavedCode } from './savedcode.model';
import { NotFoundError } from '../../shared/errors';
import mongoose from 'mongoose';

export class SavedCodeService {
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

  public async getSavedCode(
    userId: string,
    problemId: string,
    language?: string
  ): Promise<ISavedCode | ISavedCode[] | null> {
    if (!mongoose.Types.ObjectId.isValid(problemId)) {
      throw new NotFoundError('Problem');
    }

    if (language) {
      return SavedCode.findOne({ userId, problemId, language }).lean() as unknown as Promise<ISavedCode | null>;
    } else {
      return SavedCode.find({ userId, problemId }).lean() as unknown as Promise<ISavedCode[]>;
    }
  }
}

export const savedCodeService = new SavedCodeService();
