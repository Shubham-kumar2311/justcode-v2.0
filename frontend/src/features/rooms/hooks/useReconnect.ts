import { useState, useEffect } from 'react';

export const useReconnect = () => {
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    // When Socket.io triggers reconnect
    const handleReconnecting = () => {
      setIsReconnecting(true);
      setHasFailed(false);
    };

    const handleRestored = () => {
      setIsReconnecting(false);
      setHasFailed(false);
    };

    const handleFailed = () => {
      setIsReconnecting(false);
      setHasFailed(true);
    };

    // Assuming we hook into the socket events via our socket service
    // For now we use the custom DOM events we dispatched in roomSocket.ts
    window.addEventListener('room-session-restored', handleRestored);
    window.addEventListener('room-reconnect-failed', handleFailed);

    return () => {
      window.removeEventListener('room-session-restored', handleRestored);
      window.removeEventListener('room-reconnect-failed', handleFailed);
    };
  }, []);

  return { isReconnecting, setIsReconnecting, hasFailed };
};
