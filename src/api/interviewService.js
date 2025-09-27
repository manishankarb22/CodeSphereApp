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

class InterviewService {
  // Get available topics for interviews
  async getAvailableTopics() {
    try {
      const response = await api.get('/api/interview/topics');
      return response.data;
    } catch (error) {
      console.error('Error getting available topics:', error);
      throw error;
    }
  }

  // Create a new interview session
  async createInterview(preferences) {
    try {
      const response = await api.post('/api/interview/create', preferences);
      return response.data;
    } catch (error) {
      console.error('Error creating interview:', error);
      throw error;
    }
  }

  // Start an interview session
  async startInterview(sessionId) {
    try {
      const response = await api.post(`/api/interview/${sessionId}/start`);
      return response.data;
    } catch (error) {
      console.error('Error starting interview:', error);
      throw error;
    }
  }

  // Get interview details
  async getInterview(sessionId) {
    try {
      const response = await api.get(`/api/interview/${sessionId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting interview details:', error);
      throw error;
    }
  }

  // Proceed to next stage in interview flow
  async proceedToNextStage(sessionId, currentStage) {
    try {
      const response = await api.post(`/api/interview/${sessionId}/next-stage`, {
        currentStage
      });
      return response.data;
    } catch (error) {
      console.error('Error proceeding to next stage:', error);
      throw error;
    }
  }

  // Get a specific question
  async getQuestion(sessionId, questionId) {
    try {
      const response = await api.get(`/api/interview/${sessionId}/question/${questionId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting question:', error);
      throw error;
    }
  }

  // Submit answer for a question
  async submitAnswer(sessionId, questionId, answer, timeSpent = 0) {
    try {
      const response = await api.post(`/api/interview/${sessionId}/question/${questionId}/answer`, {
        answer,
        timeSpent
      });
      return response.data;
    } catch (error) {
      console.error('Error submitting answer:', error);
      throw error;
    }
  }

  // Complete interview
  async completeInterview(sessionId) {
    try {
      const response = await api.post(`/api/interview/${sessionId}/complete`);
      return response.data;
    } catch (error) {
      console.error('Error completing interview:', error);
      throw error;
    }
  }

  // Get interview results
  async getResults(sessionId) {
    try {
      const response = await api.get(`/api/interview/${sessionId}/results`);
      return response.data;
    } catch (error) {
      console.error('Error getting results:', error);
      throw error;
    }
  }

  // Get user's interview history with enhanced status tracking
  async getUserInterviews(page = 1, limit = 10, status = null, includeAbandoned = true) {
    try {
      let url = `/api/interview/history?page=${page}&limit=${limit}&includeAbandoned=${includeAbandoned}`;
      if (status) {
        url += `&status=${status}`;
      }
      const response = await api.get(url);
      
      // Ensure the response has the expected structure
      if (response.data && response.data.success) {
        return response.data;
      }
      
      // If response doesn't have expected structure, return a safe default
      return {
        success: false,
        data: {
          interviews: [],
          total: 0,
          page: page,
          limit: limit
        },
        message: 'No interviews found'
      };
    } catch (error) {
      console.error('Error getting user interviews:', error);
      console.error('Error in getUserInterviews:', error.message);
      
      // Return a safe structure instead of throwing the error
      return {
        success: false,
        data: {
          interviews: [],
          total: 0,
          page: page,
          limit: limit
        },
        message: error.message || 'Failed to fetch interview history',
        error: true
      };
    }
  }

  // Get interview statistics
  async getInterviewStats() {
    try {
      const response = await api.get('/api/interview/stats');
      return response.data;
    } catch (error) {
      console.error('Error getting interview stats:', error);
      throw error;
    }
  }

  // Abandon/quit an interview
  async abandonInterview(sessionId, reason = 'user_quit') {
    try {
      const response = await api.post(`/api/interview/${sessionId}/abandon`, {
        reason
      });
      return response.data;
    } catch (error) {
      console.error('Error abandoning interview:', error);
      throw error;
    }
  }

  // Delete an interview (only if not started)
  async deleteInterview(sessionId) {
    try {
      const response = await api.delete(`/api/interview/${sessionId}`);
      return response.data;
    } catch (error) {
      console.error('Error deleting interview:', error);
      throw error;
    }
  }

  // Helper method to format time
  formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  }

  // Helper method to calculate progress percentage
  calculateProgress(answeredQuestions, totalQuestions) {
    if (totalQuestions === 0) return 0;
    return Math.round((answeredQuestions / totalQuestions) * 100);
  }

  // Helper method to get difficulty color
  getDifficultyColor(difficulty) {
    switch (difficulty.toLowerCase()) {
      case 'easy':
        return '#10B981'; // Green
      case 'medium':
        return '#F59E0B'; // Orange
      case 'hard':
        return '#EF4444'; // Red
      default:
        return '#6B7280'; // Gray
    }
  }

  // Helper method to get mode description
  getModeDescription(mode) {
    switch (mode) {
      case 'mcq':
        return 'Multiple Choice Only';
      case 'written':
        return 'Written Questions Only';
      case 'mixed':
        return 'Mixed (MCQ + Written)';
      default:
        return 'Unknown';
    }
  }

  // Helper method to get stage title
  getStageTitle(stage) {
    switch (stage) {
      case 'welcome':
        return 'Welcome';
      case 'tech_check':
        return 'Technical Check';
      case 'warmup':
        return 'Warm-up';
      case 'core_interview':
        return 'Interview';
      case 'wrapup':
        return 'Complete';
      default:
        return 'Interview';
    }
  }

  // Helper method to get status info with colors and icons
  getStatusInfo(status) {
    switch (status) {
      case 'created':
        return {
          label: 'Created',
          color: '#6B7280',
          backgroundColor: '#F3F4F6',
          icon: 'schedule'
        };
      case 'in_progress':
        return {
          label: 'In Progress',
          color: '#2563EB',
          backgroundColor: '#DBEAFE',
          icon: 'play-circle-filled'
        };
      case 'completed':
        return {
          label: 'Completed',
          color: '#059669',
          backgroundColor: '#D1FAE5',
          icon: 'check-circle'
        };
      case 'expired':
        return {
          label: 'Expired',
          color: '#DC2626',
          backgroundColor: '#FEE2E2',
          icon: 'access-time'
        };
      case 'abandoned':
        return {
          label: 'Abandoned',
          color: '#D97706',
          backgroundColor: '#FEF3C7',
          icon: 'cancel'
        };
      case 'quit_midway':
        return {
          label: 'Quit Midway',
          color: '#DC2626',
          backgroundColor: '#FEE2E2',
          icon: 'exit-to-app'
        };
      default:
        return {
          label: 'Unknown',
          color: '#6B7280',
          backgroundColor: '#F3F4F6',
          icon: 'help'
        };
    }
  }

  // Helper method to get abandon reason description
  getAbandonReasonDescription(reason) {
    switch (reason) {
      case 'user_quit':
        return 'User chose to quit';
      case 'network_issue':
        return 'Network connectivity issues';
      case 'browser_closed':
        return 'Browser was closed';
      case 'timeout':
        return 'Session timed out';
      case 'technical_error':
        return 'Technical difficulties';
      default:
        return 'Session ended unexpectedly';
    }
  }

  // Format date for display
  formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}

export default new InterviewService();
