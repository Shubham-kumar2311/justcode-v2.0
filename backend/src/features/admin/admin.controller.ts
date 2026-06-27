import { Request, Response, NextFunction } from 'express';
import { AuditLog } from './auditLog.model';
import { User } from '../users/user.model';
import { Problem } from '../problems/problem.model';
import { Submission } from '../submissions/submission.model';
import { Contest } from '../contests/contest.model';
import { queueConnection } from '../../config/queue';
import { Queue } from 'bullmq';
import { submissionQueueName } from '../../queues/submission.queue';

export class AdminController {
  
  // ─── UTILITY (Task 185) ───────────────────────────────────────────────────
  public async logAction(userId: string, action: string, resource: string, resourceId?: string, details?: any, ip?: string) {
    try {
      await AuditLog.create({ userId, action, resource, resourceId, details, ip });
    } catch (error) {
      console.error('Failed to write audit log', error);
    }
  }

  // ─── AUDIT LOGS (Task 186) ────────────────────────────────────────────────
  public getAuditLogs = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const logs = await AuditLog.find()
        .populate('userId', 'username avatar')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const totalCount = await AuditLog.countDocuments();

      res.status(200).json({
        success: true,
        data: logs,
        pagination: {
          page,
          limit,
          totalCount,
          totalPages: Math.ceil(totalCount / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  };

  // ─── OVERVIEW & MONITORING (Task 181 & 187) ────────────────────────────────
  public getOverviewStats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const totalUsers = await User.countDocuments();
      const totalProblems = await Problem.countDocuments();
      const totalSubmissions = await Submission.countDocuments();
      const activeContests = await Contest.countDocuments({ status: 'active' });

      // Queue health
      const submissionQueue = new Queue(submissionQueueName, { connection: queueConnection });
      const jobCounts = await submissionQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed');

      res.status(200).json({
        success: true,
        data: {
          totalUsers,
          totalProblems,
          totalSubmissions,
          activeContests,
          queueHealth: jobCounts
        }
      });
    } catch (error) {
      next(error);
    }
  };
  // ─── USER MANAGEMENT (Task 183) ──────────────────────────────────────────
  public getUsers = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;

      const query: any = {};
      if (search) {
        query.username = { $regex: search, $options: 'i' };
      }

      const users = await User.find(query)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const totalCount = await User.countDocuments(query);

      res.status(200).json({
        success: true,
        data: users,
        pagination: { page, limit, totalCount, totalPages: Math.ceil(totalCount / limit) }
      });
    } catch (error) {
      next(error);
    }
  };

  public updateUserRole = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await User.findByIdAndUpdate(req.params.id, { role: req.body.role }, { new: true }).select('-password');
      if (user) {
        await this.logAction(req.user!._id, 'UPDATE_ROLE', 'User', user._id.toString(), { newRole: req.body.role }, req.ip);
      }
      res.status(200).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  };

  public toggleUserBan = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
         res.status(404).json({ success: false, message: 'User not found' });
         return;
      }
      
      user.isBanned = !user.isBanned;
      await user.save();
      
      await this.logAction(req.user!._id, user.isBanned ? 'BAN_USER' : 'UNBAN_USER', 'User', user._id.toString(), {}, req.ip);

      res.status(200).json({ success: true, data: user });
    } catch (error) {
      next(error);
    }
  };
}

export const adminController = new AdminController();
