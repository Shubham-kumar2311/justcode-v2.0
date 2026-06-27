import { Request, Response, NextFunction } from 'express';
import { submissionService } from './submission.service';

export class SubmissionController {
  public submitCode = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await submissionService.submitCode(req.user!._id, req.body);

      res.status(202).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  public getSubmission = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const submission = await submissionService.getSubmissionById(
        req.params.id,
        req.user!._id
      );
      res.status(200).json({ success: true, submission });
    } catch (error) {
      next(error);
    }
  };

  public getSubmissionResult = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const submission = await submissionService.getSubmissionResult(
        req.params.id,
        req.user!._id
      );
      res.status(200).json({ success: true, submission });
    } catch (error) {
      next(error);
    }
  };

  public getHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await submissionService.getHistory(req.user!._id, req.query as any);

      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/users/:id/submissions — public submission history for any user
   */
  public getUserSubmissions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await submissionService.getUserSubmissions(
        req.params.id,
        req.query as any
      );
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * GET /api/problems/:id/submissions — admin sees all; regular users see own only
   */
  public getProblemSubmissions = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const isAdmin = req.user?.role === 'admin';
      const result = await submissionService.getProblemSubmissions(
        req.params.id,
        req.user!._id,
        isAdmin,
        req.query as any
      );
      res.status(200).json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };
}

export const submissionController = new SubmissionController();
