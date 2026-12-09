import axios from 'axios';

export const TOKEN_STORAGE_KEY = 'pulseworks_token';
export const USER_STORAGE_KEY = 'pulseworks_user';

function resolveApiBaseUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '/api';
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const API_BASE_URL = resolveApiBaseUrl(import.meta.env.VITE_API_BASE_URL);

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 8000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem(TOKEN_STORAGE_KEY);
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    const isAuthAttempt =
      url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthAttempt && typeof window !== 'undefined') {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export function extractApiError(error, fallback = 'Request failed') {
  return error?.response?.data?.message || error?.message || fallback;
}

export async function fetchHealth() {
  const response = await apiClient.get('/health');
  return response.data;
}

export async function fetchTasks() {
  const response = await apiClient.get('/tasks');
  return response.data;
}

export async function getTaskById(id) {
  const response = await apiClient.get(`/tasks/${id}`);
  return response.data;
}

export async function createTask(payload) {
  const response = await apiClient.post('/tasks', payload);
  return response.data;
}

export async function updateTask(id, payload) {
  const response = await apiClient.put(`/tasks/${id}`, payload);
  return response.data;
}

export async function toggleTaskStatus(id, completed) {
  const response = await apiClient.patch(`/tasks/${id}`, { completed });
  return response.data;
}

export async function deleteTask(id) {
  const response = await apiClient.delete(`/tasks/${id}`);
  return response.data;
}

export async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/uploads', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return response.data.file;
}

export async function uploadTaskReport(taskId, file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post(`/tasks/${taskId}/report`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return response.data.task;
}

export async function deleteTaskReport(taskId) {
  const response = await apiClient.delete(`/tasks/${taskId}/report`);
  return response.data.task;
}

export async function fetchUsers() {
  const response = await apiClient.get('/users');
  return response.data;
}

export async function createUser(payload) {
  const response = await apiClient.post('/users', payload);
  return response.data;
}

export async function updateUser(id, payload) {
  const response = await apiClient.put(`/users/${id}`, payload);
  return response.data;
}

export async function deleteUser(id) {
  const response = await apiClient.delete(`/users/${id}`);
  return response.data;
}

export async function registerUser(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
}

export async function logoutUser() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

export async function fetchMe() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function updateUserProfile(payload) {
  const response = await apiClient.put('/auth/profile', payload);
  return response.data;
}

export async function uploadProfileImage(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/auth/profile/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return response.data;
}

export async function deleteProfileImage() {
  const response = await apiClient.delete('/auth/profile/image');
  return response.data;
}

export async function fetchPhotos() {
  const response = await apiClient.get('/photos');
  return response.data;
}

export async function uploadPhoto(file) {
  const formData = new FormData();
  formData.append('image', file);
  const response = await apiClient.post('/photos', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    timeout: 30000,
  });
  return response.data;
}

export async function deletePhoto(id) {
  const response = await apiClient.delete(`/photos/${id}`);
  return response.data;
}

export async function askGeneralAi(prompt) {
  const response = await apiClient.post(
    '/ai/ask',
    { prompt },
    { timeout: 30000 }
  );
  return response.data;
}

export async function addTaskComment(taskId, text) {
  const response = await apiClient.post(`/tasks/${taskId}/comments`, { text });
  return response.data;
}

export async function fetchActivities(params = {}) {
  const response = await apiClient.get('/activities', { params });
  return response.data;
}

export async function fetchNotifications(params = {}) {
  const response = await apiClient.get('/notifications', { params });
  return response.data;
}

export async function markNotificationRead(id) {
  const response = await apiClient.patch(`/notifications/${id}/read`);
  return response.data;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.patch('/notifications/read-all');
  return response.data;
}

export async function fetchTeams() {
  const response = await apiClient.get('/teams');
  return response.data;
}

export async function createTeam(payload) {
  const response = await apiClient.post('/teams', payload);
  return response.data;
}

export async function addTeamMember(teamId, userId) {
  const response = await apiClient.post(`/teams/${teamId}/members`, { userId });
  return response.data;
}

export async function removeTeamMember(teamId, userId) {
  const response = await apiClient.delete(`/teams/${teamId}/members/${userId}`);
  return response.data;
}

export async function fetchProjects() {
  const response = await apiClient.get('/projects');
  return response.data;
}

export async function createProject(payload) {
  const response = await apiClient.post('/projects', payload);
  return response.data;
}

export async function updateProject(id, payload) {
  const response = await apiClient.put(`/projects/${id}`, payload);
  return response.data;
}
