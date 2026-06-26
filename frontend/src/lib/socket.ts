import { io, Socket } from 'socket.io-client';

const BACKEND_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

let socket: Socket | null = null;

/**
 * Returns the Socket.IO singleton, connecting if not already connected.
 * Uses HTTP-only cookie for authentication (credentials: true).
 */
export function getSocket(): Socket {
  if (!socket || !socket.connected) {
    socket = io(BACKEND_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });
  }
  return socket;
}

/**
 * Disconnects and clears the socket singleton (e.g., on logout).
 */
export function disconnectSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
