import axios from 'axios';

const instance = axios.create({
  baseURL: '/api', // because of proxy in package.json
  withCredentials: false,  // disables cookie-based authentication as JWT token is used
});

export function setAuthToken(token) {
  if (token) {
    instance.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete instance.defaults.headers.common['Authorization'];
  }
}

// interceptor to attempt refresh and retry requests when 401 occurs
instance.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {  // _retry used to prevent infinite looping by ensuring the same request is retried only once after token refresh
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refresh');
      if (refreshToken) {
        try {
          // adjust endpoint if backend path differs
          const res = await instance.post('/token/refresh/', { refresh: refreshToken });
          const { access } = res.data; 
          localStorage.setItem('access', access);
          setAuthToken(access);
          originalRequest.headers['Authorization'] = `Bearer ${access}`;
          return instance(originalRequest); 
        } catch (refreshError) {
          // refresh failed -> clear storage, remove header, redirect to login
          setAuthToken(null);
          localStorage.removeItem('access');
          localStorage.removeItem('refresh');
          window.location.href = '/login';
          return Promise.reject(refreshError);
        }
      }
    }
    return Promise.reject(error);
  }
);

export default instance;
