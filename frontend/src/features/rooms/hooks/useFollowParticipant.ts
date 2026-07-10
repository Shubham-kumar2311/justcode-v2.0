import { useState, useCallback } from 'react';
import { roomSocket } from '../../../lib/roomSocket';

export const useFollowParticipant = () => {
  const [followingUserId, setFollowingUserId] = useState<string | null>(null);

  const follow = useCallback(async (userId: string) => {
    try {
      await roomSocket.emit('follow-participant', userId);
      setFollowingUserId(userId);
    } catch (err) {
      console.error('Failed to follow participant', err);
    }
  }, []);

  const unfollow = useCallback(async () => {
    try {
      await roomSocket.emit('unfollow-participant');
      setFollowingUserId(null);
    } catch (err) {
      console.error('Failed to unfollow participant', err);
    }
  }, []);

  return { followingUserId, follow, unfollow };
};
