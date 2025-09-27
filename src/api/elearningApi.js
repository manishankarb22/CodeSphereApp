import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Import base URL from config
import { BASE_URL } from './config';

// API base URL
const API_BASE_URL = `${BASE_URL}/api/elearning`;

// Create axios instance with base URL
const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 1200000, // 20 minutes for AI operations
});

// Add request interceptor to include auth token
api.interceptors.request.use(async (config) => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  } catch (error) {
    console.error('Error getting token:', error);
    return config;
  }
});

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

const elearningApi = {
  // ===== TOPICS =====
  
  // Get all topics
  getTopics: async (params = {}) => {
    try {
      const response = await api.get('/topics', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get single topic with modules
  getTopic: async (topicId) => {
    try {
      const response = await api.get(`/topics/${topicId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get topic statistics
  getTopicStats: async (topicId) => {
    try {
      const response = await api.get(`/topics/${topicId}/stats`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get categories
  getCategories: async () => {
    try {
      const response = await api.get('/categories');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== MODULES =====
  
  // Get topic modules
  getTopicModules: async (topicId) => {
    try {
      const response = await api.get(`/topics/${topicId}/modules`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== PROGRESS TRACKING =====
  
  // Start module session
  startModule: async (moduleId) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/start`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // End module session
  endModule: async (moduleId) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/end`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update video progress
  updateVideoProgress: async (topicId, moduleId, videoId, progressData) => {
    try {
      const response = await api.post(`/progress/topics/${topicId}/modules/${moduleId}/videos/${videoId}`, progressData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update document progress
  updateDocumentProgress: async (moduleId, progressData) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/document`, progressData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update resource progress
  updateResourceProgress: async (topicId, moduleId, resourceId, progressData) => {
    try {
      const response = await api.post(`/progress/topics/${topicId}/modules/${moduleId}/resources/${resourceId}`, progressData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Add time spent
  addTimeSpent: async (moduleId, timeSpent) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/time`, { timeSpent });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Mark module as completed
  markModuleCompleted: async (moduleId) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/complete`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Mark module as complete (alias for compatibility)
  markModuleComplete: async (topicId, moduleId) => {
    try {
      const response = await api.post(`/progress/topics/${topicId}/modules/${moduleId}/complete`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get module progress
  getModuleProgress: async (topicId, moduleId) => {
    try {
      const response = await api.get(`/progress/topics/${topicId}/modules/${moduleId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get topic progress
  getTopicProgress: async (topicId) => {
    try {
      const response = await api.get(`/progress/topics/${topicId}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get user's overall progress
  getUserProgress: async () => {
    try {
      const response = await api.get('/progress/user');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Add bookmark
  addBookmark: async (moduleId, bookmarkData) => {
    try {
      const response = await api.post(`/progress/modules/${moduleId}/bookmark`, bookmarkData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Update notes
  updateNotes: async (moduleId, notes) => {
    try {
      const response = await api.put(`/progress/modules/${moduleId}/notes`, { notes });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== QUIZ SYSTEM =====
  
  // Generate quiz for topic
  generateQuiz: async (topicId, options = {}) => {
    try {
      console.log(`Generating quiz for topic ${topicId} with options:`, options);
      const response = await api.post(`/topics/${topicId}/quiz/generate`, options);
      console.log('Quiz generation response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error generating quiz:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          data: error.config?.data
        }
      });
      throw error;
    }
  },

  // Get quiz for topic
  getQuiz: async (topicId) => {
    try {
      const response = await api.get(`/topics/${topicId}/quiz`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Start quiz attempt
  startQuizAttempt: async (topicId, deviceInfo = {}) => {
    try {
      console.log(`Starting quiz attempt for topic ${topicId}`, { deviceInfo });
      const response = await api.post(`/topics/${topicId}/quiz/start`, { 
        deviceInfo,
        timestamp: new Date().toISOString()
      });
      
      console.log('Quiz attempt started:', response.data);
      
      if (!response.data) {
        throw new Error('Invalid response from server');
      }
      
      return response.data;
    } catch (error) {
      console.error('Error starting quiz attempt:', {
        message: error.message,
        status: error.response?.status,
        data: error.response?.data,
        config: {
          url: error.config?.url,
          method: error.config?.method,
          data: error.config?.data
        }
      });
      
      // Provide a more specific error message if possible
      if (error.response?.status === 404) {
        throw new Error('Quiz not found for this topic');
      } else if (error.response?.status === 400) {
        throw new Error(error.response.data?.message || 'Invalid request');
      } else if (error.response?.status === 500) {
        throw new Error('Server error. Please try again later.');
      } else if (!navigator.onLine) {
        throw new Error('No internet connection');
      } else {
        throw new Error(error.message || 'Failed to start quiz attempt');
      }
    }
  },

  // Submit answer to question
  submitQuizAnswer: async (attemptId, questionId, optionIndex) => {
    try {
      const response = await api.post(`/quiz/attempts/${attemptId}/answer`, {
        questionId,
        optionIndex
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Submit quiz answers
  submitQuizAnswers: async (attemptId, answers) => {
    try {
      console.log('Submitting quiz answers:', { attemptId, answersCount: answers.length });
      const response = await api.post(`/quiz/attempts/${attemptId}/submit`, { answers });
      return response.data;
    } catch (error) {
      console.error('Error submitting quiz answers:', error);
      throw error;
    }
  },

  // Submit quiz attempt (legacy)
  submitQuizAttempt: async (attemptId) => {
    try {
      const response = await api.post(`/quiz/attempts/${attemptId}/submit`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get attempt results
  getQuizAttemptResults: async (attemptId) => {
    try {
      const response = await api.get(`/quiz/attempts/${attemptId}/results`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get quiz history for topic
  getQuizHistory: async (topicId) => {
    try {
      const response = await api.get(`/topics/${topicId}/quiz/history`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== CERTIFICATES =====
  
  // Generate certificate for quiz attempt
  generateCertificate: async (attemptId) => {
    try {
      console.log('Generating certificate for attempt:', attemptId);
      const response = await api.post(`/quiz/attempts/${attemptId}/certificate/generate`);
      return response.data;
    } catch (error) {
      console.error('Error generating certificate:', error);
      throw error;
    }
  },


  // Get user's certificates
  getCertificates: async (params = {}) => {
    try {
      const response = await api.get('/certificates', { params });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Download certificate PDF
  downloadCertificate: async (attemptId) => {
    try {
      const response = await api.get(`/quiz/attempts/${attemptId}/certificate`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Verify certificate
  verifyCertificate: async (verificationCode) => {
    try {
      const response = await api.get(`/verify-certificate/${verificationCode}`);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Share certificate
  shareCertificate: async (certificateId, shareData) => {
    try {
      const response = await api.post(`/certificates/${certificateId}/share`, shareData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== AI MENTOR =====
  
  // Chat with AI mentor
  chatWithAIMentor: async (question, context = {}) => {
    try {
      const response = await api.post('/ai-mentor/chat', { question, context });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // ===== UTILITY METHODS =====
  
  // Handle file upload for course content
  uploadCourseContent: async (formData) => {
    try {
      const response = await api.post('/upload/course-content', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Search across all content
  searchContent: async (query, filters = {}) => {
    try {
      const response = await api.get('/search', {
        params: { q: query, ...filters }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get learning recommendations
  getRecommendations: async () => {
    try {
      const response = await api.get('/recommendations');
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Get learning analytics
  getLearningAnalytics: async (timeframe = '30d') => {
    try {
      const response = await api.get('/analytics', {
        params: { timeframe }
      });
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Report issue or feedback
  reportIssue: async (issueData) => {
    try {
      const response = await api.post('/feedback/report', issueData);
      return response.data;
    } catch (error) {
      throw error;
    }
  },

  // Rate and review content
  submitRating: async (topicId, rating, review = '') => {
    try {
      const response = await api.post(`/topics/${topicId}/rating`, { rating, review });
      return response.data;
    } catch (error) {
      throw error;
    }
  }
};

export default elearningApi;
