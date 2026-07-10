import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getPlaybackManifest, getPlaybackEvents } from '../api/playback.api';

export const usePlayback = (roomId: string) => {
  const [currentOffset, setCurrentOffset] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const { data: manifest, isLoading: isLoadingManifest } = useQuery({
    queryKey: ['playbackManifest', roomId],
    queryFn: async () => {
      const res = await getPlaybackManifest(roomId);
      return res.data;
    },
    enabled: !!roomId,
  });

  // Fetch events in chunks based on current offset (e.g., 5-minute windows)
  const windowMs = 5 * 60 * 1000;
  const chunkStart = Math.floor(currentOffset / windowMs) * windowMs;

  const { data: events } = useQuery({
    queryKey: ['playbackEvents', roomId, chunkStart],
    queryFn: async () => {
      const res = await getPlaybackEvents(roomId, chunkStart, chunkStart + windowMs);
      return res.data;
    },
    enabled: !!roomId && !!manifest,
    staleTime: Infinity, // Playback events don't change
  });

  return {
    manifest,
    isLoadingManifest,
    events: events || [],
    currentOffset,
    setCurrentOffset,
    isPlaying,
    setIsPlaying,
    speed,
    setSpeed,
  };
};
