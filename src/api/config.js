import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Base URL for API - Update this when deploying
// For React Native, we need to use IP address instead of localhost
const BASE_URL = __DEV__ 
  ? 'http://172.7.37.0:5000' // Development IP - Updated to current network IP
  : 'https://your-production-url.com'; // Replace with your actual production URL

// Alternative for local development if IP doesn't work:
// const BASE_URL = 'http://10.0.2.2:5000'; // Android Emulator
// const BASE_URL = 'http://localhost:5000'; // iOS Simulator

// Create axios instance
const api = axios.create({
  baseURL: BASE_URL,
  timeout: 1200000, // 20 minutes for AI operations
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    console.error('API Error:', error.response?.data || error.message);
    
    // Handle 401 Unauthorized errors
    if (error.response?.status === 401) {
      // Token expired or invalid
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
      // You might want to redirect to login here or handle the logout
    }
    
    return Promise.reject(error);
  }
);

// Export both the base URL and the axios instance
export { BASE_URL, api };

// Export API URLs
export const API_URL = BASE_URL;
export const API_BASE_URL = BASE_URL;

// Default export for other configurations
export default {
  API_BASE_URL: BASE_URL,
  API_URL: BASE_URL,
  api: api // Also include api in default export as fallback
};
