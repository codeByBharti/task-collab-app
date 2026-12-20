import api from './axios';

export async function listUsers(params = {}) {
  const response = await api.get('/users', { params });
  return response.data.data; // { users, pagination }
}

export async function getAssignableUsers(params = {}) {
  const response = await api.get('/users/assignable', { params });
  return response.data.data; // { users }
}

export async function updateUserRole(userId, role) {
  const response = await api.patch(`/users/${userId}/role`, { role });
  return response.data.data; // { user }
}

export async function updateUserStatus(userId, isActive) {
  const response = await api.patch(`/users/${userId}/status`, { isActive });
  return response.data.data; // { user }
}
