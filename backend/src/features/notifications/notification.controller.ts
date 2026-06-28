import { Request, Response, NextFunction } from 'express';
import { Notification } from './notification.model';
import { NotFoundError } from '../../shared/errors';

export class NotificationController {
  
  public getNotifications = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const notifications = await Notification.find({ userId: req.user!._id })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit);

      const unreadCount = await Notification.countDocuments({ userId: req.user!._id, read: false });

      res.status(200).json({
        success: true,
        data: notifications,
        meta: {
          unreadCount,
          page,
          limit
        }
      });
    } catch (error) {
      next(error);
    }
  };

  public markAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const notification = await Notification.findOneAndUpdate(
        { _id: id, userId: req.user!._id },
        { read: true, readAt: new Date() },
        { new: true }
      );

      if (!notification) throw new NotFoundError('Notification not found');

      res.status(200).json({ success: true, data: notification });
    } catch (error) {
      next(error);
    }
  };

  public markAsUnread = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { id } = req.params;
      
      const notification = await Notification.findOneAndUpdate(
        { _id: id, userId: req.user!._id },
        { read: false, $unset: { readAt: 1 } },
        { new: true }
      );

      if (!notification) throw new NotFoundError('Notification not found');

      res.status(200).json({ success: true, data: notification });
    } catch (error) {
      next(error);
    }
  };

  public markAllAsRead = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await Notification.updateMany(
        { userId: req.user!._id, read: false },
        { $set: { read: true, readAt: new Date() } }
      );

      res.status(200).json({ success: true, message: 'All notifications marked as read' });
    } catch (error) {
      next(error);
    }
  };
}

export const notificationController = new NotificationController();
