import { useState, useEffect, useCallback, useRef } from 'react';
import { roomSocket } from '../../../lib/roomSocket';

export const usePresence = (roomId: string) => {
  const [participants, setParticipants] = useState<any[]>([]);
  const idleTimerRef = useRef<any>(null);
  
  useEffect(() => {
    if (!roomId) return;

    const handleUserJoined = (user: any) => {
      setParticipants((prev) => {
        const idx = prev.findIndex((p) => p.userId === user.userId);
        if (idx >= 0) {
          const newArr = [...prev];
          newArr[idx] = { ...newArr[idx], ...user };
          return newArr;
        }
        return [...prev, user];
      });
    };

    const handleUserLeft = (data: { userId: string }) => {
      setParticipants((prev) => prev.filter((p) => p.userId !== data.userId));
    };

    const handleUserPresence = (data: { userId: string, presenceState: string }) => {
      setParticipants((prev) => {
        const idx = prev.findIndex((p) => p.userId === data.userId);
        if (idx >= 0) {
          const newArr = [...prev];
          newArr[idx] = { ...newArr[idx], presenceState: data.presenceState };
          return newArr;
        }
        return prev;
      });
    };

    roomSocket.on('user-joined', handleUserJoined);
    roomSocket.on('user-left', handleUserLeft);
    roomSocket.on('user-presence', handleUserPresence);

    // Listen for initial participant list from join-room or reconnect-session
    const handleRestore = (e: any) => {
      if (e.detail?.participants && Array.isArray(e.detail.participants)) {
        setParticipants(e.detail.participants);
      }
    };
    window.addEventListener('room-session-restored', handleRestore);

    return () => {
      roomSocket.off('user-joined', handleUserJoined);
      roomSocket.off('user-left', handleUserLeft);
      roomSocket.off('user-presence', handleUserPresence);
      window.removeEventListener('room-session-restored', handleRestore);
    };
  }, [roomId]);

  const updatePresence = useCallback((state: string) => {
    roomSocket.emitNoAck('presence-update', state);
  }, []);

  const resetIdleTimer = useCallback(() => {
    updatePresence('online');
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      updatePresence('idle');
    }, 60000);
  }, [updatePresence]);

  useEffect(() => {
    const events = ['mousemove', 'keydown', 'mousedown', 'touchstart'];
    const handleActivity = () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      idleTimerRef.current = setTimeout(() => {
        updatePresence('idle');
      }, 60000);
    };

    events.forEach((evt) => window.addEventListener(evt, handleActivity));

    return () => {
      events.forEach((evt) => window.removeEventListener(evt, handleActivity));
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, [updatePresence]);

  return { participants, setParticipants, updatePresence, resetIdleTimer };
};
