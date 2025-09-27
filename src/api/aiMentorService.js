import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from './config';

// API base URL
const API_BASE_URL = `${BASE_URL}/api/ai-mentor`;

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
  (response) => {
    // Log successful responses for debugging
    console.log('AI Mentor API Response:', {
      url: response.config.url,
      status: response.status,
      data: response.data
    });
    return response;
  },
  (error) => {
    console.error('AI Mentor API Error:', {
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    return Promise.reject(error);
  }
);

const aiMentorService = {
  /**
   * Initialize AI mentor for a topic/module
   */
  async initializeMentor(topicId, moduleId = null) {
    try {
      console.log('Initializing AI mentor with:', { topicId, moduleId });
      const response = await api.post('/initialize', { topicId, moduleId });
      
      // Add validation for response data
      if (!response.data || !response.data.data) {
        console.error('Invalid response format from AI mentor API:', response.data);
        throw new Error('Invalid response format from AI mentor service');
      }
      
      return { 
        success: true, 
        data: response.data.data 
      };
    } catch (error) {
      console.error('Error initializing AI mentor:', {
        error: error.message,
        response: error.response?.data,
        stack: error.stack
      });
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to initialize mentor',
        status: error.response?.status
      };
    }
  },

  /**
   * Get mentor information
   */
  async getMentor(mentorId) {
    try {
      const response = await api.get(`/${mentorId}`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting mentor:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get mentor'
      };
    }
  },

  /**
   * Ask question to AI mentor
   */
  async askQuestion(mentorId, question, options = {}) {
    try {
      const response = await api.post(`/${mentorId}/ask`, { question, options });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error asking question:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to process question'
      };
    }
  },

  /**
   * Get conversation history
   */
  async getConversation(mentorId, limit = 50, offset = 0) {
    try {
      const response = await api.get(`/${mentorId}/conversation`, {
        params: { limit, offset }
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting conversation:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get conversation'
      };
    }
  },

  /**
   * Generate study plan
   */
  async generateStudyPlan(mentorId, preferences = {}) {
    try {
      const response = await api.post(`/${mentorId}/study-plan`, { preferences });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error generating study plan:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to generate study plan'
      };
    }
  },

  /**
   * Generate practice quiz
   */
  async generateQuiz(mentorId, options = {}) {
    try {
      const response = await api.post(`/${mentorId}/quiz`, options);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error generating quiz:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to generate quiz'
      };
    }
  },

  /**
   * Get progress analysis
   */
  async getProgressAnalysis(mentorId) {
    try {
      const response = await api.get(`/${mentorId}/progress`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting progress analysis:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get progress analysis'
      };
    }
  },

  /**
   * Get smart suggestions
   */
  async getSmartSuggestions(mentorId, count = 6) {
    try {
      const response = await api.get(`/${mentorId}/suggestions`, {
        params: { count }
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting smart suggestions:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get suggestions'
      };
    }
  },

  /**
   * Get mentor dashboard data
   */
  async getDashboard(mentorId) {
    try {
      const response = await api.get(`/${mentorId}/dashboard`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting dashboard:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get dashboard'
      };
    }
  },

  /**
   * Get mentor settings
   */
  async getSettings(mentorId) {
    try {
      const response = await api.get(`/${mentorId}/settings`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting mentor settings:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get settings'
      };
    }
  },

  /**
   * Update mentor settings
   */
  async updateSettings(mentorId, settings) {
    try {
      const response = await api.put(`/${mentorId}/settings`, settings);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error updating mentor settings:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to update settings'
      };
    }
  },

  /**
   * Get user's mentors list
   */
  async getUserMentors(activeOnly = true) {
    try {
      const response = await api.get('/mentors', {
        params: { activeOnly }
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting user mentors:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to get mentors'
      };
    }
  },

  /**
   * Update learning progress
   */
  async updateLearningProgress(mentorId, concept, understanding, practice, mastery) {
    try {
      const response = await api.post(`/${mentorId}/progress/update`, {
        concept, understanding, practice, mastery
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error updating learning progress:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to update progress'
      };
    }
  },

  /**
   * Rate mentor response
   */
  async rateResponse(mentorId, messageId, rating, feedback = '') {
    try {
      const response = await api.post(`/${mentorId}/rate`, {
        messageId, rating, feedback
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error rating response:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to rate response'
      };
    }
  },

  /**
   * End mentor session
   */
  async endSession(mentorId) {
    try {
      const response = await api.post(`/${mentorId}/session/end`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error ending session:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to end session'
      };
    }
  },

  /**
   * Deactivate mentor
   */
  async deactivateMentor(mentorId) {
    try {
      const response = await api.delete(`/${mentorId}`);
      return { success: true, message: response.data.message };
    } catch (error) {
      console.error('Error deactivating mentor:', error);
      return { 
        success: false, 
        error: error.response?.data?.error || error.message || 'Failed to deactivate mentor'
      };
    }
  },

  /**
   * Get user's complete chat history across all mentors
   */
  async getUserChatHistory(options = {}) {
    try {
      const response = await api.get('/chat-history', {
        params: options
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting chat history:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to get chat history'
      };
    }
  },

  /**
   * Save quiz results with detailed tracking
   */
  async saveQuizResults(mentorId, quizResults) {
    try {
      const response = await api.post(`/${mentorId}/quiz-results`, {
        quizResults
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error saving quiz results:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to save quiz results'
      };
    }
  },

  /**
   * Save study plan progress
   */
  async saveStudyPlanProgress(mentorId, progressData) {
    try {
      const response = await api.post(`/${mentorId}/study-plan-progress`, {
        progressData
      });
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error saving study plan progress:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to save study plan progress'
      };
    }
  },

  /**
   * Get mentor by ID with full conversation history
   */
  async getMentorById(mentorId) {
    try {
      const response = await api.get(`/${mentorId}/full`);
      return { success: true, data: response.data.data };
    } catch (error) {
      console.error('Error getting mentor by ID:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Failed to get mentor'
      };
    }
  }
};

export default aiMentorService;
