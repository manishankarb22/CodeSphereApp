import { api } from './config';
import { API_URL } from './config';
import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';

// Create a new axios instance directly to avoid import issues
const BASE_URL = __DEV__ 
  ? 'http://172.7.37.0:5000' 
  : 'http://localhost:5000';

const apiInstance = axios.create({
  baseURL: BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor for auth token
apiInstance.interceptors.request.use(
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
apiInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await AsyncStorage.removeItem('authToken');
      await AsyncStorage.removeItem('userData');
    }
    return Promise.reject(error);
  }
);

console.log('ProfileService: Direct API instance created:', typeof apiInstance);
console.log('ProfileService: API.post type:', typeof apiInstance?.post);

const profileService = {
  // Get user profile
  getProfile: async () => {
    try {
      const response = await apiInstance.get('/api/profile');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update user profile
  updateProfile: async (profileData) => {
    try {
      const response = await apiInstance.put('/api/profile', profileData);
      
      // Update local storage if successful
      if (response.data.success) {
        await AsyncStorage.setItem('userData', JSON.stringify(profileData));
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Change password
  changePassword: async (passwordData) => {
    try {
      const response = await apiInstance.post('/api/profile/change-password', passwordData);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Upload profile picture
  uploadProfilePicture: async (imageData) => {
    try {
      console.log('Uploading image data:', imageData);
      console.log('API Base URL:', apiInstance.defaults.baseURL);
      
      // Test basic connectivity first
      try {
        console.log('Testing server connection...');
        console.log('Attempting to connect to:', apiInstance.defaults.baseURL);
        
        // Try health endpoint with simple GET request
        const healthCheck = await apiInstance.get('/health', { 
          timeout: 10000,
          headers: {
            'Accept': 'application/json'
          }
        });
        console.log('✅ Health check passed:', healthCheck.data);
        
        // Test a simple API endpoint to confirm API routes work
        try {
          console.log('Testing API route accessibility...');
          await apiInstance.get('/api/profile', { timeout: 5000 });
          console.log('✅ API routes accessible');
        } catch (apiError) {
          if (apiError.response?.status === 401) {
            console.log('✅ API routes accessible (401 expected without auth)');
          } else {
            console.log('⚠️ API route test failed:', apiError.message);
          }
        }
        
      } catch (healthError) {
        console.error('❌ Basic connectivity failed:', healthError.message);
        throw new Error(`Cannot connect to server. Backend is running but React Native can't reach it. This might be a React Native network configuration issue.`);
      }
      
      // Create FormData with React Native specific format
      const formData = new FormData();
      
      // React Native FormData requires specific format for file uploads
      const imageFile = {
        uri: imageData.uri,
        type: imageData.mimeType || imageData.type || 'image/jpeg',
        name: imageData.fileName || imageData.name || `profile_${Date.now()}.jpg`
      };
      
      console.log('Image file object:', imageFile);
      console.log('Upload URL:', `${apiInstance.defaults.baseURL}/api/profile/upload-picture`);
      
      // Append file to FormData - React Native specific syntax
      formData.append('profilePicture', imageFile);
      
      console.log('FormData created, attempting upload...');

      // Use fetch instead of axios for React Native file uploads
      const uploadUrl = `${apiInstance.defaults.baseURL}/api/profile/upload-picture`;
      
      // Get auth token for the request
      const token = await AsyncStorage.getItem('authToken');
      if (!token) {
        throw new Error('No authentication token found');
      }
      
      console.log('Making fetch request with token...');
      
      const fetchResponse = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
          // Don't set Content-Type - let fetch handle it for FormData
        },
        body: formData,
      });
      
      console.log('Fetch response status:', fetchResponse.status);
      
      if (!fetchResponse.ok) {
        const errorText = await fetchResponse.text();
        console.error('Upload failed:', errorText);
        
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.message || `Upload failed: ${fetchResponse.status}`);
        } catch (parseError) {
          throw new Error(`Upload failed: ${fetchResponse.status} ${fetchResponse.statusText}`);
        }
      }
      
      const response = await fetchResponse.json();
      
      console.log('Upload response:', response);
      
      // Update local storage immediately after successful upload
      if (response.success) {
        try {
          // Get current user data from local storage
          const userDataStr = await AsyncStorage.getItem('userData');
          if (userDataStr) {
            const userData = JSON.parse(userDataStr);
            const uploadTimestamp = Date.now();
            
            userData.hasProfilePicture = true;
            userData.profilePictureUrl = response.data.profilePictureUrl;
            userData.lastProfilePictureUpdate = uploadTimestamp;
            
            // Add the actual upload timestamp from server if available
            if (response.data.uploadedAt) {
              userData.profilePictureUploadedAt = response.data.uploadedAt;
            }
            
            // Update local storage
            await AsyncStorage.setItem('userData', JSON.stringify(userData));
            console.log('✅ Local storage updated with new profile picture info');
            
            // Return enhanced response with cache busting info
            return {
              ...response,
              data: {
                ...response.data,
                cacheTimestamp: uploadTimestamp,
                profilePictureUrl: `${response.data.profilePictureUrl}?t=${uploadTimestamp}`
              }
            };
          }
        } catch (storageError) {
          console.warn('⚠️ Failed to update local storage:', storageError.message);
        }
      }
      
      return response;
    } catch (error) {
      console.error('❌ Upload error details:', error);
      console.error('Error code:', error.code);
      console.error('Error message:', error.message);
      console.error('Error response:', error.response?.data);
      
      if (error.code === 'NETWORK_ERROR' || error.message === 'Network Error') {
        throw new Error('Unable to connect to server. Please check that:\n1. Backend server is running\n2. Server is accessible at http://172.7.37.0:5000\n3. Your device is on the same network');
      }
      
      if (error.code === 'ECONNREFUSED') {
        throw new Error('Connection refused. Backend server may not be running on port 5000.');
      }
      
      if (error.response?.status === 413) {
        throw new Error('Image file is too large. Please select a smaller image.');
      }
      
      throw error.response?.data || error;
    }
  },

  // Delete profile picture
  deleteProfilePicture: async () => {
    try {
      const response = await apiInstance.delete('/api/profile/picture');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Delete account
  deleteAccount: async (password) => {
    try {
      const response = await apiInstance.delete('/api/profile', {
        data: { password }
      });
      
      if (response.data.success) {
        await AsyncStorage.clear();
      }
      
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user statistics
  getUserStats: async () => {
    try {
      const response = await apiInstance.get('/api/profile/stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Update notification preferences
  updateNotificationPreferences: async (preferences) => {
    try {
      const response = await apiInstance.put('/api/profile/notifications', preferences);
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get notification preferences
  getNotificationPreferences: async () => {
    try {
      const response = await apiInstance.get('/api/profile/notifications');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user's quiz history
  getQuizHistory: async () => {
    try {
      const response = await apiInstance.get('/api/profile/quiz-history');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user's certificates
  getCertificates: async () => {
    try {
      const response = await apiInstance.get('/api/certificates/user');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user's examination history (all quiz attempts)
  getExaminationHistory: async () => {
    try {
      const response = await apiInstance.get('/api/profile/examinations');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get user's security information
  getSecurityInfo: async () => {
    try {
      const response = await apiInstance.get('/api/profile/security');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  },

  // Get enhanced user statistics with quiz and certificate data
  getEnhancedStats: async () => {
    try {
      const response = await apiInstance.get('/api/profile/enhanced-stats');
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  }
};

export default profileService;
