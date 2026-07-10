import { api } from '../../../lib/axios';

export const getPublicRooms = (page = 1, limit = 20) => api.get(`/rooms?page=${page}&limit=${limit}`);
export const getRoom = (roomId: string) => api.get(`/rooms/${roomId}`);
export const createRoom = (data: any) => api.post('/rooms', data);
export const joinRoomByCode = (inviteCode: string) => api.post('/rooms/join-by-code', { inviteCode });
export const joinRoomById = (roomId: string) => api.post(`/rooms/${roomId}/join`);
export const leaveRoom = (roomId: string) => api.post(`/rooms/${roomId}/leave`);
export const updateRoomSettings = (roomId: string, settings: any) => api.patch(`/rooms/${roomId}/settings`, settings);

export const approveParticipant = (roomId: string, userId: string) => api.post(`/rooms/${roomId}/approve/${userId}`);
export const rejectParticipant = (roomId: string, userId: string) => api.post(`/rooms/${roomId}/reject/${userId}`);
export const promoteParticipant = (roomId: string, userId: string, newRole: string) => api.post(`/rooms/${roomId}/promote/${userId}`, { newRole });
export const transferHost = (roomId: string, userId: string) => api.post(`/rooms/${roomId}/transfer-host/${userId}`);
export const revokeInvite = (roomId: string) => api.post(`/rooms/${roomId}/revoke-invite`);
export const regenerateInvite = (roomId: string) => api.post(`/rooms/${roomId}/regenerate-invite`);

export const getContestAnalytics = (roomId: string) => api.get(`/rooms/${roomId}/analytics`);
export const getPerProblemLeaderboard = (roomId: string, problemId: string) => api.get(`/rooms/${roomId}/leaderboard/${problemId}`);
export const unlockEditorial = (roomId: string, problemId: string) => api.post(`/rooms/${roomId}/problems/${problemId}/unlock-editorial`);
