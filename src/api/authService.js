import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Create a new axios instance directly to avoid import issues
const BASE_URL = __DEV__ 
  ? 'http://172.7.37.0:5000' 
  : 'http://localhost:5000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for auth token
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

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
    }
    return Promise.reject(error);
  }
);

const authService = {
  // Sign up new user
  signup: async (userData) => {
    try {
      const response = await api.post('/api/auth/signup', userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Login user
  login: async (credentials) => {
    try {
      const response = await api.post('/api/auth/login', credentials);
      
      // Save token and user data if login successful
      if (response.data.success && response.data.data.token) {
        await AsyncStorage.setItem('authToken', response.data.data.token);
        await AsyncStorage.setItem('userData', JSON.stringify(response.data.data.user));
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Verify OTP
  verifyOTP: async (userId, otp) => {
    try {
      const response = await api.post('/api/auth/verify-otp', { userId, otp });
      
      // Save token and user data if verification successful
      if (response.data.success && response.data.data.token) {
        await AsyncStorage.setItem('authToken', response.data.data.token);
        await AsyncStorage.setItem('userData', JSON.stringify(response.data.data.user));
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Resend OTP
  resendOTP: async (userId) => {
    try {
      const response = await api.post('/api/auth/resend-otp', { userId });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Logout
  logout: async () => {
    try {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
      return true;
    } catch (error) {
      console.error('Logout error:', error);
      return false;
    }
  },

  // Get current user
  getCurrentUser: async () => {
    try {
      const userData = await AsyncStorage.getItem('userData');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },

  // Check if user is logged in
  isLoggedIn: async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      return !!token;
    } catch (error) {
      return false;
    }
  },

  // Validate current token with server
  validateToken: async () => {
    try {
      const token = await AsyncStorage.getItem('authToken');
      
      if (!token || token === 'null' || token === 'undefined') {
        console.log('No valid token found in storage');
        return false;
      }

      // Basic client-side token format validation
      const tokenParts = token.split('.');
      if (tokenParts.length !== 3) {
        console.log('Invalid token format detected, removing from storage');
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('userData');
        return false;
      }

      // Try to make an authenticated request to validate the token
      try {
        const response = await api.get('/api/auth/me');
        return response.data.success;
      } catch (apiError) {
        // If /auth/me endpoint doesn't exist (404), just return true if we have a valid token format
        if (apiError.response?.status === 404) {
          console.log('auth/me endpoint not found, assuming token is valid based on format');
          return true;
        }
        throw apiError; // Re-throw other errors
      }
    } catch (error) {
      console.log('Token validation error:', error.message);
      
      // If token is invalid, remove it
      if (error.response?.status === 401) {
        console.log('Token expired or invalid, clearing storage');
        await AsyncStorage.removeItem('authToken');
        await AsyncStorage.removeItem('userData');
      }
      return false;
    }
  },

  // Get authentication token
  getToken: async () => {
    try {
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.error('Get token error:', error);
      return null;
    }
  },

  // Forgot password - send reset OTP
  forgotPassword: async (email) => {
    try {
      const response = await api.post('/api/auth/forgot-password', { email });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Reset password with OTP
  resetPassword: async (userId, otp, newPassword) => {
    try {
      const response = await api.post('/api/auth/reset-password', { 
        userId, 
        otp, 
        newPassword 
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Save user data to AsyncStorage
  saveUserData: async (userData) => {
    try {
      await AsyncStorage.setItem('userData', JSON.stringify(userData));
      return true;
    } catch (error) {
      console.error('Save user data error:', error);
      return false;
    }
  }
};

export default authService;
