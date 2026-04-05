import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
});

// Response interceptor for consistent error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error.response?.data?.message || 'Network error';
    return Promise.reject({ ...error, friendlyMessage: message });
  }
);

export const loginAdmin = (username, password) => 
  api.post('/api/auth/login', { username, password });

export const registerTeam = (formData) =>
  api.post('/api/register', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });

export const verifyQR = (qr_data) =>
  api.post('/api/verify', { qr_data });

export const getStats = () => api.get('/api/admin/stats');
export const getScanLogs = (limit = 50, offset = 0) =>
  api.get(`/api/admin/logs?limit=${limit}&offset=${offset}`);
export const getAllTeams = (search = '') =>
  api.get(`/api/register?search=${encodeURIComponent(search)}`);
export const resetCheckIn = (team_id) =>
  api.patch(`/api/admin/reset/${team_id}`);
export const deleteTeam = (team_id) =>
  api.delete(`/api/admin/team/${team_id}`);

export const manualVerify = (fallback_query) =>
  api.post('/api/verify/manual', { fallback_query });
export const exportCSVUrl = () => `${BASE_URL}/api/admin/export`;

export default api;
