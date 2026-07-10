import { useState, useEffect, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getContestAnalytics, getPerProblemLeaderboard } from '../api/rooms.api';
import { roomSocket } from '../../../lib/roomSocket';

export const useContestRoom = (roomId: string, problemId?: string) => {
  const [standings, setStandings] = useState<any[]>([]);
  const [isLeaderboardFrozen, setIsLeaderboardFrozen] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  const { data: analytics, refetch: refetchAnalytics } = useQuery({
    queryKey: ['contestAnalytics', roomId],
    queryFn: async () => {
      const res = await getContestAnalytics(roomId);
      return res.data;
    },
    enabled: !!roomId,
  });

  const { data: problemLeaderboard, refetch: refetchProblemLeaderboard } = useQuery({
    queryKey: ['problemLeaderboard', roomId, problemId],
    queryFn: async () => {
      if (!problemId) return [];
      const res = await getPerProblemLeaderboard(roomId, problemId);
      return res.data;
    },
    enabled: !!roomId && !!problemId,
  });

  useEffect(() => {
    if (!roomId) return;

    const handleLeaderboardUpdate = (newStandings: any[]) => {
      setStandings(newStandings);
    };

    const handleLeaderboardFrozen = () => {
      setIsLeaderboardFrozen(true);
    };

    const handleLeaderboardUnfrozen = () => {
      setIsLeaderboardFrozen(false);
    };

    const handleCountdown = (data: { secondsRemaining: number }) => {
      setCountdown(data.secondsRemaining);
    };

    roomSocket.on('leaderboard-update', handleLeaderboardUpdate);
    roomSocket.on('leaderboard-frozen', handleLeaderboardFrozen);
    roomSocket.on('leaderboard-unfrozen', handleLeaderboardUnfrozen);
    roomSocket.on('contest-countdown', handleCountdown);

    return () => {
      roomSocket.off('leaderboard-update', handleLeaderboardUpdate);
      roomSocket.off('leaderboard-frozen', handleLeaderboardFrozen);
      roomSocket.off('leaderboard-unfrozen', handleLeaderboardUnfrozen);
      roomSocket.off('contest-countdown', handleCountdown);
    };
  }, [roomId]);

  const submitCode = useCallback(async (code: string, language: string, currentProblemId: string) => {
    return new Promise((resolve, reject) => {
      roomSocket.emit('contest-submit', { problemId: currentProblemId, code, language })
        .then(resolve)
        .catch(reject);
    });
  }, []);

  return {
    standings,
    isLeaderboardFrozen,
    countdown,
    analytics,
    problemLeaderboard,
    submitCode,
    refetchAnalytics,
    refetchProblemLeaderboard,
  };
};
