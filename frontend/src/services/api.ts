import axios, { AxiosInstance } from 'axios'
import { useAuthStore } from '../store/authStore'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

const api: AxiosInstance = axios.create({
  baseURL: `${API_URL}/api`,
})

// Add token to requests
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 responses
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().logout()
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export const authService = {
  register: (email: string, password: string, first_name: string, last_name: string, role: string) =>
    api.post('/auth/register', { email, password, first_name, last_name, role }),
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
}

export const userService = {
  getProfile: () => api.get('/users/profile'),
  getUsers: (role?: string) => api.get('/users', { params: { role } }),
  getClients: () => api.get('/users/clients'),
  getAssignableUsers: () => api.get('/users/assignable'),
  updateProfile: (first_name: string, last_name: string) =>
    api.put('/users/profile', { first_name, last_name }),
}

export const matterService = {
  create: (title: string, description: string, client_id: string) =>
    api.post('/matters', { title, description, client_id }),
  getAll: (params?: { q?: string; status?: string }) => api.get('/matters', { params }),
  getRecentActivity: () => api.get('/matters/recent-activity'),
  getById: (id: string) => api.get(`/matters/${id}`),
  getComments: (id: string) => api.get(`/matters/${id}/comments`),
  addComment: (id: string, content: string) => api.post(`/matters/${id}/comments`, { content }),
  getActivity: (id: string) => api.get(`/matters/${id}/activity`),
  update: (id: string, title?: string, description?: string, status?: string) =>
    api.put(`/matters/${id}`, { title, description, status }),
  delete: (id: string) => api.delete(`/matters/${id}`),
}

export const documentService = {
  getByMatter: (matterId: string) => api.get(`/documents/matter/${matterId}`),
  upload: (matterId: string, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return api.post(`/documents/matter/${matterId}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
  delete: (documentId: string) => api.delete(`/documents/${documentId}`),
  download: (documentId: string) =>
    api.get(`/documents/${documentId}/download`, { responseType: 'blob' }),
}

export const taskService = {
  create: (matterId: string, title: string, description: string, assigned_to: string, due_date?: string, priority?: string) =>
    api.post(`/tasks/matter/${matterId}`, { title, description, assigned_to, due_date, priority }),
  getByMatter: (matterId: string) => api.get(`/tasks/matter/${matterId}`),
  update: (taskId: string, title?: string, description?: string, status?: string, assigned_to?: string, due_date?: string, priority?: string) =>
    api.put(`/tasks/${taskId}`, { title, description, status, assigned_to, due_date, priority }),
  delete: (taskId: string) => api.delete(`/tasks/${taskId}`),
}

export const timeEntryService = {
  create: (matterId: string, hours: number, description: string, date: string, rate_per_hour?: number) =>
    api.post(`/time-entries/matter/${matterId}`, { hours, description, date, rate_per_hour }),
  getByMatter: (matterId: string) => api.get(`/time-entries/matter/${matterId}`),
  getSummary: () => api.get('/time-entries/summary'),
  getMatterSummary: (matterId: string) => api.get(`/time-entries/matter/${matterId}/summary`),
  delete: (timeEntryId: string) => api.delete(`/time-entries/${timeEntryId}`),
}

export default api
