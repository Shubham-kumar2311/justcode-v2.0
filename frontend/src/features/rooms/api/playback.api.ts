import api from '../../../lib/api';

export const getPlaybackManifest = (roomId: string) => api.get(`/api/rooms/${roomId}/playback`);
export const getPlaybackEvents = (roomId: string, fromOffsetMs: number, toOffsetMs: number, limit = 1000) => 
  api.get(`/api/rooms/${roomId}/playback/events?fromOffsetMs=${fromOffsetMs}&toOffsetMs=${toOffsetMs}&limit=${limit}`);
