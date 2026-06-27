import { Notification } from './notification.model';
import { getIO } from '../../config/socket';

export class NotificationService {
  /**
   * Create a new notification and emit it via Socket.IO in real-time.
   */
  public async createNotification(userId: string, type: string, title: string, message: string, data?: any) {
    try {
      const notification = await Notification.create({
        userId,
        type,
        title,
        message,
        data
      });

      // Emit to the user's personal room
      const io = getIO();
      if (io) {
        io.to(`user_${userId}`).emit('notification', notification);
      }

      return notification;
    } catch (error) {
      console.error('Failed to create notification', error);
    }
  }

  /**
   * Helper for achievements
   */
  public async notifyAchievement(userId: string, title: string, message: string, achievementId: string) {
    return this.createNotification(userId, 'achievement', title, message, { achievementId });
  }

  /**
   * Helper for contest starts
   */
  public async notifyContest(userId: string, title: string, message: string, contestId: string) {
    return this.createNotification(userId, 'contest', title, message, { contestId });
  }
}

export const notificationService = new NotificationService();
