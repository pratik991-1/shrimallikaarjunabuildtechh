import axiosClient from '../services/axiosClient';

export const authApi = {
  login: (credentials) => axiosClient.post('/auth/login', credentials),
  loginWithFirebase: (idToken) => axiosClient.post('/auth/firebase', { idToken }),
  register: (userData) => axiosClient.post('/auth/register', userData),
  changePassword: (data) => axiosClient.put('/auth/password', data),
  logout: (refreshToken) => axiosClient.post('/auth/logout', { refreshToken }),
  refreshToken: (token) => axiosClient.post('/auth/refresh', { refreshToken: token }),
};

export default authApi;
