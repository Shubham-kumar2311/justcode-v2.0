const DB_NAME = 'justcode_rooms';
const DB_VERSION = 1;
const STORE_NAME = 'room_sessions';

export interface RoomSessionState {
  roomId: string;
  pendingYjsUpdates: Uint8Array[];
  lastCursorPos?: any;
  lastContent?: string;
  lastUpdated: number;
}

export class RoomStorage {
  private db: IDBDatabase | null = null;
  private dbPromise: Promise<IDBDatabase> | null = null;

  public async init(): Promise<IDBDatabase> {
    if (this.db) return this.db;
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = (event) => {
        console.error('IndexedDB error:', event);
        reject('Could not open IndexedDB');
      };

      request.onsuccess = (event: any) => {
        this.db = event.target.result;
        resolve(this.db!);
      };

      request.onupgradeneeded = (event: any) => {
        const db = event.target.result as IDBDatabase;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'roomId' });
        }
      };
    });

    return this.dbPromise;
  }

  public async getSessionState(roomId: string): Promise<RoomSessionState | null> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get(roomId);

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject('Failed to get session state');
    });
  }

  public async saveSessionState(state: RoomSessionState): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(state);

      request.onsuccess = () => resolve();
      request.onerror = () => reject('Failed to save session state');
    });
  }

  public async appendPendingUpdate(roomId: string, update: Uint8Array): Promise<void> {
    const state = await this.getSessionState(roomId) || {
      roomId,
      pendingYjsUpdates: [],
      lastUpdated: Date.now(),
    };
    
    state.pendingYjsUpdates.push(update);
    state.lastUpdated = Date.now();
    await this.saveSessionState(state);
  }

  public async getPendingUpdates(roomId: string): Promise<Uint8Array[]> {
    const state = await this.getSessionState(roomId);
    return state?.pendingYjsUpdates || [];
  }

  public async clearPendingUpdates(roomId: string): Promise<void> {
    const state = await this.getSessionState(roomId);
    if (state) {
      state.pendingYjsUpdates = [];
      state.lastUpdated = Date.now();
      await this.saveSessionState(state);
    }
  }

  public async deleteSession(roomId: string): Promise<void> {
    const db = await this.init();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.delete(roomId);

      request.onsuccess = () => resolve();
      request.onerror = () => reject('Failed to delete session state');
    });
  }
}

// Singleton instance
let roomStorageInstance: RoomStorage | null = null;
export const getRoomStorage = async () => {
  if (!roomStorageInstance) {
    roomStorageInstance = new RoomStorage();
    await roomStorageInstance.init();
  }
  return roomStorageInstance;
};
