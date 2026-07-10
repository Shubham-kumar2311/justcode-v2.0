import { io, Socket } from 'socket.io-client';
import { getRoomStorage } from './roomStorage';

// Connect to the same origin — Vite proxies /socket.io to the backend.
// In production set VITE_API_URL to your backend URL.
const SOCKET_URL = import.meta.env.VITE_API_URL || '';

class RoomSocketService {
  private socket: Socket | null = null;
  private currentRoomId: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  public connect() {
    if (this.socket) return this.socket;

    this.socket = io(`${SOCKET_URL}/rooms`, {
      withCredentials: true,
      path: '/socket.io',
      reconnection: true,
      reconnectionAttempts: this.maxReconnectAttempts,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 16000,
      randomizationFactor: 0.5,
      transports: ['websocket'], // Force WebSocket to prevent Vite polling proxy crashes
    });

    this.socket.on('connect', async () => {
      console.log('Connected to /rooms namespace with ID:', this.socket?.id);
      this.reconnectAttempts = 0;

      // Handle reconnect session if we were in a room
      if (this.currentRoomId) {
        try {
          const storage = await getRoomStorage();
          const pendingUpdates = await storage.getPendingUpdates(this.currentRoomId);
          
          this.socket?.emit('reconnect-session', { roomId: this.currentRoomId, pendingYjsUpdates: pendingUpdates }, (res: any) => {
            if (res && res.success) {
              console.log('Session restored successfully');
              // Clear pending updates as they are now sync'd or will be sync'd via Yjs protocol
              storage.clearPendingUpdates(this.currentRoomId!);
              
              // We could dispatch an event here to let React know we restored
              window.dispatchEvent(new CustomEvent('room-session-restored', { detail: res }));
            } else {
              console.error('Session restore failed', res?.error);
              window.dispatchEvent(new CustomEvent('room-reconnect-failed'));
            }
          });
        } catch (err) {
          console.error('Error during reconnect-session', err);
        }
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.warn('Disconnected from /rooms namespace, reason:', reason);
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connect_error:', error.message);
    });

    this.socket.io.on('reconnect_attempt', (attempt) => {
      this.reconnectAttempts = attempt;
      console.log(`Reconnect attempt ${attempt}`);
    });

    this.socket.io.on('reconnect_failed', () => {
      console.error('Max reconnection attempts reached');
      window.dispatchEvent(new CustomEvent('room-reconnect-failed'));
    });

    return this.socket;
  }

  public getSocket(): Socket {
    if (!this.socket) {
      return this.connect();
    }
    return this.socket;
  }

  public joinRoom(roomId: string): Promise<any> {
    this.currentRoomId = roomId;
    return new Promise((resolve, reject) => {
      this.getSocket().emit('join-room', roomId, (res: any) => {
        if (res && res.success) {
          window.dispatchEvent(new CustomEvent('room-session-restored', { detail: res }));
          resolve(res);
        }
        else reject(new Error(res?.error || 'Failed to join room'));
      });
    });
  }

  public leaveRoom(roomId: string): Promise<any> {
    if (this.currentRoomId === roomId) {
      this.currentRoomId = null;
    }
    return new Promise((resolve, reject) => {
      this.getSocket().emit('leave-room', roomId, (res: any) => {
        if (res && res.success) resolve(res);
        else reject(new Error(res?.error || 'Failed to leave room'));
      });
    });
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  // Type-safe emitters
  public emit<T = any>(event: string, data?: any): Promise<T> {
    return new Promise((resolve, reject) => {
      if (data !== undefined) {
        this.getSocket().emit(event, data, (res: any) => {
          if (res && res.success !== false) resolve(res as T);
          else reject(new Error(res?.error || `Failed to emit ${event}`));
        });
      } else {
        this.getSocket().emit(event, (res: any) => {
          if (res && res.success !== false) resolve(res as T);
          else reject(new Error(res?.error || `Failed to emit ${event}`));
        });
      }
    });
  }

  public emitNoAck(event: string, data?: any) {
    if (data !== undefined) {
      this.getSocket().emit(event, data);
    } else {
      this.getSocket().emit(event);
    }
  }

  public on(event: string, callback: (...args: any[]) => void) {
    this.getSocket().on(event, callback);
  }

  public off(event: string, callback?: (...args: any[]) => void) {
    if (callback) {
      this.getSocket().off(event, callback);
    } else {
      this.getSocket().off(event);
    }
  }
}

export const roomSocket = new RoomSocketService();
