import learningService from '../api/learningService';

/**
 * Test API connectivity and advanced progress tracking features
 * Run this to verify all endpoints are working correctly
 */
export class ApiTester {
  
  constructor() {
    this.testUserId = 'test_user_123';
    this.results = {};
  }
  
  /**
   * Run all API tests
   */
  async runAllTests() {
    console.log('🚀 Starting API connectivity tests...');
    
    const tests = [
      { name: 'Health Check', fn: this.testHealthCheck.bind(this) },
      { name: 'Learning Streaks', fn: this.testLearningStreaks.bind(this) },
      { name: 'Learning Milestones', fn: this.testLearningMilestones.bind(this) },
      { name: 'Detailed Analytics', fn: this.testDetailedAnalytics.bind(this) },
      { name: 'Performance Insights', fn: this.testPerformanceInsights.bind(this) },
      { name: 'Learning Recommendations', fn: this.testLearningRecommendations.bind(this) },
      { name: 'Session Management', fn: this.testSessionManagement.bind(this) },
      { name: 'Offline Sync Status', fn: this.testOfflineSyncStatus.bind(this) },
      { name: 'Batch Update', fn: this.testBatchUpdate.bind(this) },
      { name: 'Progress Sync', fn: this.testProgressSync.bind(this) }
    ];
    
    for (const test of tests) {
      try {
        console.log(`\n📋 Testing: ${test.name}...`);
        const result = await test.fn();
        this.results[test.name] = { success: true, data: result };
        console.log(`✅ ${test.name}: PASSED`);
      } catch (error) {
        this.results[test.name] = { success: false, error: error.message };
        console.error(`❌ ${test.name}: FAILED -`, error.message);
      }
    }
    
    return this.generateReport();
  }
  
  /**
   * Test basic health check
   */
  async testHealthCheck() {
    const response = await fetch('http://172.7.37.0:5000/health');
    const data = await response.json();
    if (!data.success) {
      throw new Error('Health check failed');
    }
    return data;
  }
  
  /**
   * Test learning streaks endpoint
   */
  async testLearningStreaks() {
    const result = await learningService.getLearningStreaks(this.testUserId);
    if (!result.success) {
      throw new Error('Learning streaks failed');
    }
    
    // Test update streak
    const updateResult = await learningService.updateLearningStreak(this.testUserId, {
      activityType: 'study',
      timeSpent: 1800,
      completedItems: 2
    });
    
    if (!updateResult.success) {
      throw new Error('Learning streak update failed');
    }
    
    return { get: result, update: updateResult };
  }
  
  /**
   * Test learning milestones
   */
  async testLearningMilestones() {
    const result = await learningService.getLearningMilestones(this.testUserId);
    if (!result.success) {
      throw new Error('Learning milestones failed');
    }
    return result;
  }
  
  /**
   * Test detailed analytics
   */
  async testDetailedAnalytics() {
    const result = await learningService.getDetailedAnalytics(this.testUserId, {
      timeRange: '30',
      includeStreak: true,
      includeMilestones: true,
      includeWeakAreas: true,
      includeRecommendations: true
    });
    
    if (!result.success) {
      throw new Error('Detailed analytics failed');
    }
    return result;
  }
  
  /**
   * Test performance insights
   */
  async testPerformanceInsights() {
    const result = await learningService.getPerformanceInsights(this.testUserId, {
      timeRange: '30',
      includeComparisons: true,
      includeSuggestions: true
    });
    
    if (!result.success) {
      throw new Error('Performance insights failed');
    }
    return result;
  }
  
  /**
   * Test learning path recommendations
   */
  async testLearningRecommendations() {
    const result = await learningService.getLearningPathRecommendations(this.testUserId, {
      currentTopic: 'javascript',
      skillLevel: 'beginner'
    });
    
    if (!result.success) {
      throw new Error('Learning recommendations failed');
    }
    return result;
  }
  
  /**
   * Test session management
   */
  async testSessionManagement() {
    // Start session
    const startResult = await learningService.startAdvancedSession(this.testUserId, {
      sessionType: 'study',
      plannedDuration: 30,
      topics: ['javascript', 'react'],
      goals: ['Complete 5 exercises', 'Learn functions']
    });
    
    if (!startResult.success) {
      throw new Error('Start session failed');
    }
    
    const sessionId = startResult.data.sessionId;
    
    // Send heartbeat
    await learningService.sendAdvancedSessionHeartbeat(sessionId, {
      timeSpent: 600, // 10 minutes
      questionsAnswered: 3,
      correctAnswers: 2
    });
    
    // End session
    const endResult = await learningService.endAdvancedSession(sessionId, {
      actualDuration: 25,
      topicsCompleted: ['javascript'],
      questionsAnswered: 5,
      correctAnswers: 4,
      focusScore: 85,
      productivityRating: 4,
      notes: 'Great session!'
    });
    
    if (!endResult.success) {
      throw new Error('End session failed');
    }
    
    return { start: startResult, end: endResult };
  }
  
  /**
   * Test offline sync status
   */
  async testOfflineSyncStatus() {
    const result = await learningService.getOfflineSyncStatus(this.testUserId);
    if (!result.success) {
      throw new Error('Offline sync status failed');
    }
    return result;
  }
  
  /**
   * Test batch progress update
   */
  async testBatchUpdate() {
    const updates = [
      {
        id: 'update_1',
        type: 'time_spent',
        value: 1200,
        timestamp: new Date().toISOString()
      },
      {
        id: 'update_2', 
        type: 'completion',
        subtopicId: 'subtopic_123',
        completed: true,
        timestamp: new Date().toISOString()
      }
    ];
    
    const result = await learningService.batchUpdateProgress(this.testUserId, updates);
    if (!result.success) {
      throw new Error('Batch update failed');
    }
    return result;
  }
  
  /**
   * Test progress sync
   */
  async testProgressSync() {
    const localProgress = [
      {
        subtopicId: 'subtopic_456',
        timeSpent: 900,
        completed: false,
        progress: 75
      }
    ];
    
    const result = await learningService.syncProgress(this.testUserId, localProgress);
    if (!result.success) {
      throw new Error('Progress sync failed');
    }
    return result;
  }
  
  /**
   * Generate test report
   */
  generateReport() {
    const passed = Object.values(this.results).filter(r => r.success).length;
    const failed = Object.values(this.results).filter(r => !r.success).length;
    const total = Object.keys(this.results).length;
    
    const report = {
      summary: {
        total,
        passed,
        failed,
        successRate: `${((passed / total) * 100).toFixed(1)}%`
      },
      details: this.results
    };
    
    console.log('\n📊 TEST RESULTS SUMMARY:');
    console.log(`Total Tests: ${total}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Success Rate: ${report.summary.successRate}`);
    
    if (failed > 0) {
      console.log('\n❌ Failed Tests:');
      Object.entries(this.results).forEach(([name, result]) => {
        if (!result.success) {
          console.log(`  - ${name}: ${result.error}`);
        }
      });
    }
    
    return report;
  }
}

// Export default instance
export default new ApiTester();

// Usage example:
// import apiTester from './apiTest';
// apiTester.runAllTests().then(report => console.log('Complete!', report));
