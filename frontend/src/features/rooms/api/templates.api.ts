import api from '../../../lib/api';

export const listTemplates = () => api.get(`/api/rooms/templates`);
export const getTemplate = (id: string) => api.get(`/api/rooms/templates/${id}`);
export const createTemplate = (data: any) => api.post(`/api/rooms/templates`, data);
