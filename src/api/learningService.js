import config from './config';
import { getApiBaseUrl, testApiConnection, getNetworkDebugInfo } from '../utils/networkConfig';
import requestThrottle from '../utils/requestThrottle';

class LearningService {
  constructor() {
    this.baseURL = config.API_BASE_URL || getApiBaseUrl();
    console.log('Learning Service Base URL:', this.baseURL);
    console.log('Network Debug Info:', getNetworkDebugInfo());
    this.testConnection();
  }

  async testConnection() {
    try {
      const isConnected = await testApiConnection(this.baseURL);
      if (!isConnected) {
        console.warn('⚠️ API connection test failed. Check your network configuration.');
      }
    } catch (error) {
      console.error('Connection test error:', error);
    }
  }

  async makeRequest(endpoint, options = {}) {
    try {
      const url = `${this.baseURL}${endpoint}`;
      const defaultOptions = { method: 'GET', headers: { 'Content-Type': 'application/json' }, timeout: 30000 };
      const token = await this.getAuthToken();
      if (token) {
        defaultOptions.headers.Authorization = `Bearer ${token}`;
        console.log(`🔑 LearningService: Using auth token (${token.substring(0, 10)}...)`);
      } else {
        console.log('👤 LearningService: No auth token, making anonymous request');
      }
      const finalOptions = { ...defaultOptions, ...options };
      console.log(`🚀 LearningService: Making ${finalOptions.method} request to: ${url}`);
      const response = await fetch(url, finalOptions);
      console.log(`📈 LearningService: Response status: ${response.status}`);
      let data;
      try {
        data = await response.json();
        console.log(`📋 LearningService: Response data preview:`, { success: data.success, dataType: Array.isArray(data.data) ? 'array' : typeof data.data, dataLength: Array.isArray(data.data) ? data.data.length : 'N/A', topicsCount: data.data?.topics?.length || 'N/A', message: data.message });
      } catch (parseError) {
        console.error('❌ LearningService: Failed to parse JSON response:', parseError);
        throw new Error(`Invalid JSON response from server: ${parseError.message}`);
      }
      if (!response.ok) {
        const errorMessage = data.message || `HTTP error! status: ${response.status}`;
        console.error(`❌ LearningService: API error (${response.status}):`, errorMessage);
        throw new Error(errorMessage);
      }
      return data;
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        console.error(`🚨 LearningService: Network error - server may be unreachable`);
        console.error(`🚨 LearningService: Check if backend server is running on ${this.baseURL}`);
      }
      console.error(`❌ LearningService API Error (${endpoint}):`, { message: error.message, name: error.name, stack: error.stack?.split('\n')[0] });
      throw error;
    }
  }

  async getAuthToken() {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      return await AsyncStorage.getItem('authToken');
    } catch (error) {
      console.warn('Error getting auth token:', error);
      return null;
    }
  }


  async getAllTopics(filters = {}) {
    const queryParams = new URLSearchParams();
    if (filters.category) queryParams.append('category', filters.category);
    if (filters.difficulty) queryParams.append('difficulty', filters.difficulty);
    if (filters.search) queryParams.append('search', filters.search);
    if (filters.page) queryParams.append('page', filters.page);
    if (filters.limit) queryParams.append('limit', filters.limit);
    const queryString = queryParams.toString();
    const endpoint = queryString ? `/api/topics?${queryString}` : '/api/topics';
    return await this.makeRequest(endpoint);
  }

  async getTopicLevels(topicId) {
    return await this.makeRequest(`/api/topics/${topicId}/levels`);
  }

  async getLevelSubtopics(levelId) {
    const endpoint = `/api/levels/${levelId}/subtopics`;
    return await requestThrottle.throttledRequest(endpoint, this.makeRequest.bind(this, endpoint));
  }

  async getSubtopicContent(subtopicId) {
    return await this.makeRequest(`/api/subtopics/${subtopicId}/content`);
  }

  async getSubtopicAiContext(subtopicId) {
    return await this.makeRequest(`/api/subtopics/${subtopicId}/ai-context`);
  }

  async updateUserProgress(progressData) {
    const endpoint = '/api/user-progress';
    return await requestThrottle.throttledRequest(
      endpoint,
      () => this.makeRequest(endpoint, { method: 'POST', body: JSON.stringify(progressData) }),
      3,
      true
    );
  }

  async getUserProgress(filters = {}) {
    const queryParams = new URLSearchParams();
    if (filters.topicId) queryParams.append('topicId', filters.topicId);
    if (filters.levelId) queryParams.append('levelId', filters.levelId);
    if (filters.subtopicId) queryParams.append('subtopicId', filters.subtopicId);
    const queryString = queryParams.toString();
    const endpoint = queryString ? `/api/user-progress?${queryString}` : '/api/user-progress';
    return await requestThrottle.throttledRequest(endpoint, () => this.makeRequest(endpoint));
  }

  async getComprehensiveUserProgress(topicId = null) {
    const queryParams = topicId ? `?topicId=${topicId}` : '';
    const endpoint = `/api/user-progress/comprehensive${queryParams}`;
    return await requestThrottle.throttledRequest(endpoint, () => this.makeRequest(endpoint));
  }

  async listCertificates() {
    return await this.makeRequest('/api/certificates');
  }

  async generateCertificateForLevel(levelId) {
    return await this.makeRequest(`/api/certificates/levels/${levelId}/generate`, { method: 'POST' });
  }

  async getCertificate(certificateId) {
    return await this.makeRequest(`/api/certificates/${certificateId}`);
  }

  async updateSubtopicPartialProgress({ subtopicId, timeSpentSeconds = 0, progressPercentage = 0, currentPosition = 0, totalSections = 1 }) {
    const endpoint = '/api/progress/subtopic/partial';
    return await this.makeRequest(endpoint, { method: 'POST', body: JSON.stringify({ subtopicId, timeSpentSeconds, progressPercentage, currentPosition, totalSections }) });
  }

  // === ADVANCED PROGRESS TRACKING FEATURES ===
  
  // Learning streaks and milestones
  async getLearningStreaks(userId) {
    try {
      const endpoint = `/api/progress-advanced/streaks/${userId}`;
      console.log(`🔥 Getting learning streaks: ${endpoint}`);
      return await this.makeRequest(endpoint);
    } catch (error) {
      console.error('❌ Error getting learning streaks:', error);
      throw error;
    }
  }
  
  // Update learning streak
  async updateLearningStreak(userId, activityData) {
    try {
      const endpoint = `/api/progress-advanced/streaks/${userId}/update`;
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify(activityData)
      });
    } catch (error) {
      console.error('❌ Error updating learning streak:', error);
      throw error;
    }
  }
  
  // Get learning milestones
  async getLearningMilestones(userId, options = {}) {
    try {
      const queryParams = new URLSearchParams();
      if (options.topicId) queryParams.append('topicId', options.topicId);
      if (options.achieved) queryParams.append('achieved', options.achieved);
      
      const queryString = queryParams.toString();
      const endpoint = queryString 
        ? `/api/progress-advanced/milestones/${userId}?${queryString}`
        : `/api/progress-advanced/milestones/${userId}`;
      
      console.log(`🏆 Getting learning milestones: ${endpoint}`);
      return await this.makeRequest(endpoint);
    } catch (error) {
      console.error('❌ Error getting learning milestones:', error);
      throw error;
    }
  }
  
  // Batch progress updates for performance
  async batchUpdateProgress(userId, progressBatch) {
    try {
      const endpoint = `/api/progress-advanced/batch-update/${userId}`;
      console.log(`📦 Batch updating progress: ${progressBatch.length} items`);
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          updates: progressBatch,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('❌ Error in batch progress update:', error);
      throw error;
    }
  }
  
  // Real-time progress sync
  async syncProgress(userId, localProgress) {
    try {
      const endpoint = `/api/progress-advanced/sync/${userId}`;
      console.log(`🔄 Syncing progress data`);
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          localProgress,
          syncTimestamp: new Date().toISOString(),
          deviceInfo: {
            platform: 'mobile',
            version: '1.0.0'
          }
        })
      });
    } catch (error) {
      console.error('❌ Error syncing progress:', error);
      throw error;
    }
  }
  
  // Get detailed learning analytics
  async getDetailedAnalytics(userId, options = {}) {
    try {
      const endpoint = '/api/progress-advanced/analytics/detailed';
      console.log(`📊 Getting detailed analytics: ${endpoint}`);
      
      const {
        timeRange = '30',
        includeStreak = true,
        includeMilestones = true,
        includeWeakAreas = true,
        includeRecommendations = true
      } = options;
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          timeRange,
          includeStreak,
          includeMilestones,
          includeWeakAreas,
          includeRecommendations
        })
      });
    } catch (error) {
      console.error('❌ Error getting detailed analytics:', error);
      throw error;
    }
  }
  
  // Track micro-interactions for better UX insights
  async trackMicroInteraction(userId, interactionData) {
    try {
      const endpoint = '/api/progress-advanced/analytics/micro-interaction';
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          ...interactionData,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      // Don't throw error for micro-interactions to avoid disrupting UX
      console.warn('⚠️ Failed to track micro-interaction:', error.message);
    }
  }
  
  // Get learning path recommendations
  async getLearningPathRecommendations(userId, currentContext = {}) {
    try {
      const endpoint = '/api/progress-advanced/recommendations/learning-path';
      console.log(`🛤️ Getting learning path recommendations: ${endpoint}`);
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          currentContext,
          includePersonalization: true,
          includeTimeEstimates: true
        })
      });
    } catch (error) {
      console.error('❌ Error getting learning path recommendations:', error);
      throw error;
    }
  }
  
  // Get performance insights with weak areas
  async getPerformanceInsights(userId, options = {}) {
    try {
      const endpoint = '/api/progress-advanced/analytics/performance-insights';
      console.log(`🎯 Getting performance insights: ${endpoint}`);
      
      const {
        topicId = null,
        timeRange = '30',
        includeComparisons = true,
        includeSuggestions = true
      } = options;
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          topicId,
          timeRange,
          includeComparisons,
          includeSuggestions
        })
      });
    } catch (error) {
      console.error('❌ Error getting performance insights:', error);
      throw error;
    }
  }
  
  // Advanced session management
  async startAdvancedSession(userId, sessionConfig) {
    try {
      const endpoint = '/api/progress-advanced/sessions/advanced/start';
      console.log(`🎮 Starting advanced session: ${endpoint}`);
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          userId,
          ...sessionConfig,
          startTimestamp: new Date().toISOString(),
          deviceInfo: {
            platform: 'mobile',
            userAgent: 'react-native'
          }
        })
      });
    } catch (error) {
      console.error('❌ Error starting advanced session:', error);
      throw error;
    }
  }
  
  // Send advanced session heartbeat with detailed metrics
  async sendAdvancedSessionHeartbeat(sessionId, metrics) {
    try {
      const endpoint = '/api/progress-advanced/sessions/advanced/heartbeat';
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          metrics,
          timestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      // Don't throw for heartbeat errors to avoid session disruption
      console.warn('⚠️ Failed to send session heartbeat:', error.message);
    }
  }
  
  // End advanced session with comprehensive summary
  async endAdvancedSession(sessionId, sessionSummary) {
    try {
      const endpoint = '/api/progress-advanced/sessions/advanced/end';
      console.log(`🏁 Ending advanced session: ${endpoint}`);
      
      return await this.makeRequest(endpoint, {
        method: 'POST',
        body: JSON.stringify({
          sessionId,
          ...sessionSummary,
          endTimestamp: new Date().toISOString()
        })
      });
    } catch (error) {
      console.error('❌ Error ending advanced session:', error);
      throw error;
    }
  }
  
  // Get offline sync status
  async getOfflineSyncStatus(userId) {
    try {
      const endpoint = `/api/progress-advanced/sync/status/${userId}`;
      return await this.makeRequest(endpoint);
    } catch (error) {
      console.error('❌ Error getting offline sync status:', error);
      throw error;
    }
  }
  
  // Queue offline progress for later sync
  async queueOfflineProgress(userId, progressData) {
    try {
      // Store in local storage for offline sync
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const queueKey = `offline_progress_${userId}`;
      const existingQueue = await AsyncStorage.getItem(queueKey);
      const queue = existingQueue ? JSON.parse(existingQueue) : [];
      
      queue.push({
        ...progressData,
        queuedAt: new Date().toISOString(),
        id: Date.now().toString()
      });
      
      await AsyncStorage.setItem(queueKey, JSON.stringify(queue));
      console.log(`📱 Queued offline progress: ${queue.length} items`);
      
      return { success: true, queueSize: queue.length };
    } catch (error) {
      console.error('❌ Error queuing offline progress:', error);
      throw error;
    }
  }
  
  // Process offline progress queue
  async processOfflineQueue(userId) {
    try {
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const queueKey = `offline_progress_${userId}`;
      const queueData = await AsyncStorage.getItem(queueKey);
      
      if (!queueData) {
        console.log('📱 No offline queue to process');
        return { success: true, processed: 0 };
      }
      
      const queue = JSON.parse(queueData);
      console.log(`📱 Processing offline queue: ${queue.length} items`);
      
      // Send queued progress to server
      const result = await this.batchUpdateProgress(userId, queue);
      
      if (result.success) {
        // Clear the queue on successful sync
        await AsyncStorage.removeItem(queueKey);
        console.log(`✅ Offline queue processed successfully`);
      }
      
      return { success: result.success, processed: queue.length };
    } catch (error) {
      console.error('❌ Error processing offline queue:', error);
      throw error;
    }
  }
}

export default new LearningService();
