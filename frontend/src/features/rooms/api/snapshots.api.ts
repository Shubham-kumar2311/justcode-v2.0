import { api } from '../../../lib/axios';

export const listSnapshots = (roomId: string, page = 1, limit = 20) => api.get(`/rooms/${roomId}/snapshots?page=${page}&limit=${limit}`);
export const getSnapshot = (roomId: string, snapshotId: string) => api.get(`/rooms/${roomId}/snapshots/${snapshotId}`);
export const createSnapshot = (roomId: string, data: { content: string, language: string, label?: string }) => api.post(`/rooms/${roomId}/snapshots`, data);
export const compareSnapshots = (roomId: string, snapshotIdA: string, snapshotIdB: string) => api.get(`/rooms/${roomId}/snapshots/compare?snapshotIdA=${snapshotIdA}&snapshotIdB=${snapshotIdB}`);

