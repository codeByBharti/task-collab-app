import api from './axios';

export async function loginRequest(credentials) {
  const response = await api.post('/auth/login', credentials);
  return response.data.data; // { token, user }
}

export async function registerRequest(payload) {
  const response = await api.post('/auth/register', payload);
  return response.data.data; // { token, user }
}

export async function getMeRequest() {
  const response = await api.get('/auth/me');
  return response.data.data; // { user }
}
