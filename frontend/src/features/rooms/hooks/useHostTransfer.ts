import { useEffect } from 'react';
import { roomSocket } from '../../../lib/roomSocket';

export const useHostTransfer = (currentUserId: string | undefined, onTransfer: (oldHostId: string, newHostId: string) => void) => {
  useEffect(() => {
    const handleHostTransferred = (data: { oldHostId: string, newHostId: string }) => {
      onTransfer(data.oldHostId, data.newHostId);
      
      // Optional: Dispatch a global event to show a toast
      window.dispatchEvent(new CustomEvent('host-transferred-toast', { detail: data }));
    };

    roomSocket.on('host-transferred', handleHostTransferred);

    return () => {
      roomSocket.off('host-transferred', handleHostTransferred);
    };
  }, [currentUserId, onTransfer]);
};
