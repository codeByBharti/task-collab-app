import api from './axios';

export async function listTasks(params = {}) {
  const response = await api.get('/tasks', { params });
  return response.data.data; // { tasks, pagination }
}

export async function getTaskById(taskId) {
  const response = await api.get(`/tasks/${taskId}`);
  return response.data.data; // { task }
}

export async function createTask(payload) {
  const response = await api.post('/tasks', payload);
  return response.data.data; // { task }
}

export async function updateTask(taskId, payload) {
  const response = await api.put(`/tasks/${taskId}`, payload);
  return response.data.data; // { task }
}

export async function updateTaskStatus(taskId, status) {
  const response = await api.patch(`/tasks/${taskId}/status`, { status });
  return response.data.data; // { task }
}

export async function deleteTask(taskId) {
  const response = await api.delete(`/tasks/${taskId}`);
  return response.data.data;
}
