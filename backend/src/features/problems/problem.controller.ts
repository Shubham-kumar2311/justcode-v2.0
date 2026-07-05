import { Request, Response, NextFunction } from 'express';
import { problemService } from './problem.service';

export class ProblemController {
  public getProblems = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const result = await problemService.getProblems(req.query as any);
      
      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };

  public getProblemById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      const userId = req.user?._id;
      const { contestId } = req.query;
      
      const result = await problemService.getProblemById(id, userId, contestId as string);
      
      res.status(200).json({
        success: true,
        ...result,
      });
    } catch (error) {
      next(error);
    }
  };
  public createProblem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const problem = await problemService.createProblem(req.body);
      res.status(201).json({ success: true, problem });
    } catch (error) {
      next(error);
    }
  };

  public updateProblem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const problem = await problemService.updateProblem(req.params.id, req.body);
      res.status(200).json({ success: true, problem });
    } catch (error) {
      next(error);
    }
  };

  public deleteProblem = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const problem = await problemService.deleteProblem(req.params.id);
      res.status(200).json({ success: true, problem });
    } catch (error) {
      next(error);
    }
  };

  public createTestcase = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const testcase = await problemService.createTestcase(req.params.id, req.body);
      res.status(201).json({ success: true, testcase });
    } catch (error) {
      next(error);
    }
  };

  public updateTestcase = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const testcase = await problemService.updateTestcase(req.params.id, req.params.testcaseId, req.body);
      res.status(200).json({ success: true, testcase });
    } catch (error) {
      next(error);
    }
  };

  public deleteTestcase = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const testcase = await problemService.deleteTestcase(req.params.id, req.params.testcaseId);
      res.status(200).json({ success: true, testcase });
    } catch (error) {
      next(error);
    }
  };
  public getTestcases = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const testcases = await problemService.getTestcases(req.params.id);
      res.status(200).json({ success: true, ...testcases });
    } catch (error) {
      next(error);
    }
  };

  public upsertMetadata = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const problem = await problemService.upsertMetadata(req.params.id, req.body);
      res.status(200).json({ success: true, problem });
    } catch (error) {
      next(error);
    }
  };
}

export const problemController = new ProblemController();
