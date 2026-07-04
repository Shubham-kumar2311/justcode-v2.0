import { useEffect, useState, useCallback } from 'react';
import { getSocket } from '../lib/socket';

export type SubmissionStatus =
  | 'PENDING'
  | 'COMPILING'
  | 'RUNNING'
  | 'JUDGING'
  | 'ACCEPTED'
  | 'WRONG_ANSWER'
  | 'TIME_LIMIT_EXCEEDED'
  | 'MEMORY_LIMIT_EXCEEDED'
  | 'RUNTIME_ERROR'
  | 'COMPILATION_ERROR'
  | 'INTERNAL_ERROR';

export interface SubmissionUpdate {
  submissionId: string;
  status: SubmissionStatus;
  verdict?: SubmissionStatus;
  score?: number;
  passedTestcases?: number;
  totalTestcases?: number;
  runtimeMs?: number;
  memoryKB?: number;
}

/**
 * Hook that listens for real-time submission status updates via Socket.IO.
 * Returns the latest status update for the given submissionId.
 */
export function useSubmissionSocket(submissionId: string | null) {
  const [update, setUpdate] = useState<SubmissionUpdate | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  const reset = useCallback(() => setUpdate(null), []);

  useEffect(() => {
    if (!submissionId) return;

    const socket = getSocket();

    const handleConnect = () => {
      console.log('[Socket] Connected!', socket.id);
      setIsConnected(true);
    };
    const handleDisconnect = () => {
      console.log('[Socket] Disconnected!');
      setIsConnected(false);
    };

    const handleStatusUpdate = (data: SubmissionUpdate) => {
      console.log('[Socket] Received update:', data, 'Expected ID:', submissionId);
      if (data.submissionId === submissionId) {
        setUpdate(data);
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('submission:status_update', handleStatusUpdate);

    if (socket.connected) setIsConnected(true);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('submission:status_update', handleStatusUpdate);
    };
  }, [submissionId]);

  return { update, isConnected, reset };
}
