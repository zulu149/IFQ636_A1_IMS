import axios from 'axios';
import { getStoredUser } from './utils/authStorage';

const defaultApiUrl = process.env.NODE_ENV === 'production' ? '/' : 'http://localhost:5001';

const axiosInstance = axios.create({
  baseURL: process.env.REACT_APP_API_URL || defaultApiUrl,
  headers: { 'Content-Type': 'application/json' },
});

axiosInstance.interceptors.request.use((config) => {
  const user = getStoredUser();
  if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  return config;
});

export default axiosInstance;
