import { useEffect, useState } from 'react';
import { roomSocket } from '../../../lib/roomSocket';
import { Socket } from 'socket.io-client';

export const useRoomSocket = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const s = roomSocket.connect();
    setSocket(s);

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    if (s.connected) setIsConnected(true);

    s.on('connect', onConnect);
    s.on('disconnect', onDisconnect);

    return () => {
      s.off('connect', onConnect);
      s.off('disconnect', onDisconnect);
      // We don't necessarily disconnect the shared socket here,
      // as other components might be using it. It's disconnected when leaving the room.
    };
  }, []);

  return { socket, isConnected };
};
