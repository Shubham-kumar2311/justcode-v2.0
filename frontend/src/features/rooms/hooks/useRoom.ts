import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getRoom, joinRoomById, leaveRoom, updateRoomSettings } from '../api/rooms.api';
import { roomSocket } from '../../../lib/roomSocket';

export const useRoom = (roomId: string) => {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  
  const { data: roomData, isLoading, refetch } = useQuery({
    queryKey: ['room', roomId],
    queryFn: async () => {
      const res = await getRoom(roomId);
      return res.data.data;
    },
    enabled: !!roomId,
    retry: 1,
  });

  const joinMutation = useMutation({
    mutationFn: async () => {
      await joinRoomById(roomId);
      const res = await roomSocket.joinRoom(roomId);
      return res; // returns { success, participants }
    },
    onSuccess: () => refetch(),
    onError: (err: any) => setError(err.response?.data?.message || err.response?.data?.error || 'Failed to join room'),
  });

  const leaveMutation = useMutation({
    mutationFn: () => leaveRoom(roomId),
    onSuccess: () => {
      roomSocket.leaveRoom(roomId);
      queryClient.invalidateQueries({ queryKey: ['room', roomId] });
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: (settings: any) => updateRoomSettings(roomId, settings),
    onSuccess: (res: any) => {
      queryClient.setQueryData(['room', roomId], res.data);
    },
  });

  useEffect(() => {
    // Listen for room-settings-updated event
    const handleSettingsUpdate = (newSettings: any) => {
      queryClient.setQueryData(['room', roomId], (oldData: any) => {
        if (!oldData) return oldData;
        return { ...oldData, settings: newSettings };
      });
    };

    roomSocket.on('room-settings-updated', handleSettingsUpdate);

    return () => {
      roomSocket.off('room-settings-updated', handleSettingsUpdate);
    };
  }, [roomId, queryClient]);

  return {
    room: roomData,
    isLoading,
    error,
    refetch,
    joinRoom: joinMutation.mutate,
    isJoining: joinMutation.isPending,
    leaveRoom: leaveMutation.mutate,
    updateSettings: updateSettingsMutation.mutate,
  };
};
