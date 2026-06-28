import { Request, Response, NextFunction } from 'express';
import { savedCodeService } from './savedcode.service';

export class SavedCodeController {
  public saveCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { problemId, language, code } = req.body;
      const saved = await savedCodeService.saveCode(req.user!._id, problemId, language, code);
      res.status(200).json({ success: true, savedCode: saved });
    } catch (err) {
      next(err);
    }
  };

  public getSavedCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { language } = req.query as { language?: string };
      const result = await savedCodeService.getSavedCode(
        req.user!._id,
        req.params.problemId,
        language
      );
      res.status(200).json({ success: true, savedCode: result });
    } catch (err) {
      next(err);
    }
  };
}

export const savedCodeController = new SavedCodeController();
