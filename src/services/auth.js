import api from './api';

export const authService = {
  async register(userData) {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  async verifyEmail(email, code) {
    const response = await api.post('/auth/verify-email', { email, code });
    return response.data;
  },

  async login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async verifyToken() {
     const response = await api.get('/users/me');
    return response.data;
  },

  async resetPassword(currentPassword, newPassword) {
    const response = await api.post('/auth/reset-password', { currentPassword, newPassword });
    return response.data;
  }
};