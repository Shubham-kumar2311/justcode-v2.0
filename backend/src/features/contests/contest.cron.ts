import cron from 'node-cron';
import { Contest } from './contest.model';
import { getIOSafely } from '../../config/socket';
import { logger } from '../../utils/logger';

/**
 * Reconciles contest statuses based on current time.
 * - upcoming → active  (when startTime <= now)
 * - active   → ended   (when endTime   <= now)
 *
 * Emits Socket.IO events to contest rooms so clients react in real-time.
 */
export async function reconcileContestStatuses(): Promise<void> {
  const now = new Date();
  const io = getIOSafely();

  try {
    // Upcoming → Active
    const toActivate = await Contest.find({
      status: 'upcoming',
      startTime: { $lte: now },
    }).lean();

    if (toActivate.length > 0) {
      const ids = toActivate.map((c) => c._id);
      await Contest.updateMany({ _id: { $in: ids } }, { $set: { status: 'active' } });
      logger.info(`Contest cron: activated ${toActivate.length} contest(s)`);

      for (const contest of toActivate) {
        if (io) {
          io.to(`contest_${contest._id.toString()}`).emit('contest_started', {
            contestId: contest._id.toString(),
            title: contest.title,
          });
        }
      }
    }

    // Active → Ended
    const toEnd = await Contest.find({
      status: 'active',
      endTime: { $lte: now },
    }).lean();

    if (toEnd.length > 0) {
      const ids = toEnd.map((c) => c._id);
      await Contest.updateMany({ _id: { $in: ids } }, { $set: { status: 'ended' } });
      logger.info(`Contest cron: ended ${toEnd.length} contest(s)`);

      for (const contest of toEnd) {
        if (io) {
          io.to(`contest_${contest._id.toString()}`).emit('contest_ended', {
            contestId: contest._id.toString(),
            title: contest.title,
          });
        }
      }
    }
  } catch (err) {
    logger.error('Contest status reconciliation failed', err);
  }
}

/**
 * Starts the contest status cron job (runs every minute).
 * Also performs an immediate reconciliation on startup so the backend
 * never waits up to one minute after a restart for statuses to be correct.
 */
export function startContestCron(): void {
  // Immediate startup reconciliation
  reconcileContestStatuses().catch((err) => {
    logger.error('Startup contest reconciliation failed', err);
  });

  // Then run every minute
  cron.schedule('* * * * *', () => {
    reconcileContestStatuses().catch((err) => {
      logger.error('Contest cron job failed', err);
    });
  });

  logger.info('Contest status cron job started (runs every minute)');
}
