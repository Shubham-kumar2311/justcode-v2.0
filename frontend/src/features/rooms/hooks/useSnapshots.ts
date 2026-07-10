import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { listSnapshots, getSnapshot, createSnapshot, compareSnapshots } from '../api/snapshots.api';
import { roomSocket } from '../../../lib/roomSocket';

export const useSnapshots = (roomId: string) => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['snapshots', roomId, page],
    queryFn: async () => {
      const res = await listSnapshots(roomId, page);
      return res.data;
    },
    enabled: !!roomId,
  });

  const createMutation = useMutation({
    mutationFn: (data: { content: string, language: string, label?: string }) => createSnapshot(roomId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['snapshots', roomId] });
    },
  });

  const requestSnapshot = useCallback(async (content: string, language: string, label?: string) => {
    // We can use the REST API or socket. Here we use socket as per plan 'snapshot-request' event
    try {
      await roomSocket.emit('snapshot-request', { content, language, label });
      // The server will emit 'snapshot-created' when done
    } catch (err) {
      console.error('Failed to request snapshot via socket', err);
      // Fallback to REST
      createMutation.mutate({ content, language, label });
    }
  }, [createMutation]);

  const restoreSnapshot = useCallback(async (snapshotId: string) => {
    try {
      await roomSocket.emit('restore-snapshot', snapshotId);
    } catch (err) {
      console.error('Failed to restore snapshot', err);
    }
  }, []);

  return {
    snapshots: data?.snapshots || [],
    total: data?.total || 0,
    totalPages: data?.totalPages || 0,
    page,
    setPage,
    isLoading,
    createSnapshot: requestSnapshot,
    isCreating: createMutation.isPending,
    restoreSnapshot,
  };
};
