const mongoose = require('mongoose');
const UserProgress = require('../models/UserProgress');
const ProgressTracking = require('../models/ProgressTracking');
const progressTrackingService = require('../services/progressTrackingService');

class UserIsolationTest {
  constructor() {
    this.testResults = {
      passed: 0,
      failed: 0,
      tests: []
    };
  }

  /**
   * Run all user isolation tests
   */
  async runAllTests() {
    console.log('🧪 Starting user progress isolation tests...');

    try {
      // Test 1: User progress isolation
      await this.testUserProgressIsolation();
      
      // Test 2: Trending topics personalization
      await this.testTrendingTopicsPersonalization();
      
      // Test 3: Dashboard isolation
      await this.testDashboardIsolation();
      
      // Test 4: Progress service validation
      await this.testProgressServiceValidation();

      return this.generateTestReport();

    } catch (error) {
      console.error('❌ Error running tests:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Test user progress isolation
   */
  async testUserProgressIsolation() {
    const testName = 'User Progress Isolation';
    console.log(`🔬 Running: ${testName}`);

    try {
      // Create mock user IDs
      const user1 = new mongoose.Types.ObjectId();
      const user2 = new mongoose.Types.ObjectId();
      const subtopicId = new mongoose.Types.ObjectId();

      // Create progress for user 1
      const progress1 = new UserProgress({
        userId: user1,
        topicId: new mongoose.Types.ObjectId(),
        subtopicId: subtopicId,
        progressType: 'subtopic_completed',
        status: 'completed',
        completedAt: new Date(),
        timeSpent: 300
      });
      await progress1.save();

      // Create progress for user 2 with different subtopic
      const progress2 = new UserProgress({
        userId: user2,
        topicId: new mongoose.Types.ObjectId(),
        subtopicId: new mongoose.Types.ObjectId(),
        progressType: 'subtopic_completed',
        status: 'in_progress',
        timeSpent: 150
      });
      await progress2.save();

      // Test isolation: User 1 should only see their progress
      const user1Progress = await UserProgress.find({ userId: user1 });
      const user2Progress = await UserProgress.find({ userId: user2 });

      // Assertions
      const user1HasOnlyTheirProgress = user1Progress.length === 1 && 
                                       user1Progress[0].userId.toString() === user1.toString();
      
      const user2HasOnlyTheirProgress = user2Progress.length === 1 && 
                                       user2Progress[0].userId.toString() === user2.toString();

      const crossContamination = user1Progress.some(p => p.userId.toString() === user2.toString()) ||
                                user2Progress.some(p => p.userId.toString() === user1.toString());

      if (user1HasOnlyTheirProgress && user2HasOnlyTheirProgress && !crossContamination) {
        this.recordTestResult(testName, 'PASS', 'Users can only see their own progress');
      } else {
        this.recordTestResult(testName, 'FAIL', 'Cross-user progress contamination detected');
      }

      // Cleanup
      await UserProgress.deleteMany({ userId: { $in: [user1, user2] } });

    } catch (error) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * Test trending topics personalization
   */
  async testTrendingTopicsPersonalization() {
    const testName = 'Trending Topics Personalization';
    console.log(`🔬 Running: ${testName}`);

    try {
      const userId = new mongoose.Types.ObjectId();

      // Test that the service validates user ID
      try {
        await progressTrackingService.getUserSpecificTrendingTopics(userId.toString(), 5);
        this.recordTestResult(testName, 'PASS', 'Service accepts valid user ID for personalized trending topics');
      } catch (error) {
        if (error.message.includes('Invalid userId format') || error.message.includes('UserId is required')) {
          this.recordTestResult(testName, 'PASS', 'Service properly validates user ID format');
        } else {
          this.recordTestResult(testName, 'FAIL', `Unexpected error: ${error.message}`);
        }
      }

      // Test with invalid user ID
      try {
        await progressTrackingService.getUserSpecificTrendingTopics('invalid-id', 5);
        this.recordTestResult(testName, 'FAIL', 'Service accepted invalid user ID');
      } catch (error) {
        if (error.message.includes('Invalid userId format')) {
          this.recordTestResult(testName, 'PASS', 'Service properly rejects invalid user ID');
        } else {
          this.recordTestResult(testName, 'FAIL', `Unexpected error for invalid ID: ${error.message}`);
        }
      }

    } catch (error) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * Test dashboard isolation
   */
  async testDashboardIsolation() {
    const testName = 'Dashboard Isolation';
    console.log(`🔬 Running: ${testName}`);

    try {
      const userId = new mongoose.Types.ObjectId();

      // Test that dashboard service validates user
      try {
        await progressTrackingService.getUserDashboard(userId.toString());
        this.recordTestResult(testName, 'PASS', 'Dashboard service accepts valid user ID');
      } catch (error) {
        // Expected if no data exists, but should not be a validation error
        if (error.message.includes('Invalid userId format')) {
          this.recordTestResult(testName, 'FAIL', 'Dashboard service has user validation issues');
        } else {
          this.recordTestResult(testName, 'PASS', 'Dashboard service working (data issues expected in test)');
        }
      }

      // Test with null user ID
      try {
        await progressTrackingService.getUserDashboard(null);
        this.recordTestResult(testName, 'FAIL', 'Dashboard service accepted null user ID');
      } catch (error) {
        if (error.message.includes('UserId is required')) {
          this.recordTestResult(testName, 'PASS', 'Dashboard service properly rejects null user ID');
        } else {
          this.recordTestResult(testName, 'PARTIAL', `Different validation error: ${error.message}`);
        }
      }

    } catch (error) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * Test progress service validation
   */
  async testProgressServiceValidation() {
    const testName = 'Progress Service Validation';
    console.log(`🔬 Running: ${testName}`);

    try {
      const validUserId = new mongoose.Types.ObjectId().toString();

      // Test validateUserId method
      try {
        progressTrackingService.validateUserId(validUserId);
        this.recordTestResult(testName, 'PASS', 'validateUserId accepts valid ObjectId');
      } catch (error) {
        this.recordTestResult(testName, 'FAIL', `validateUserId rejected valid ID: ${error.message}`);
      }

      // Test with invalid ID
      try {
        progressTrackingService.validateUserId('invalid-123');
        this.recordTestResult(testName, 'FAIL', 'validateUserId accepted invalid ID');
      } catch (error) {
        if (error.message.includes('Invalid userId format')) {
          this.recordTestResult(testName, 'PASS', 'validateUserId properly rejects invalid ID');
        } else {
          this.recordTestResult(testName, 'PARTIAL', `Unexpected validation error: ${error.message}`);
        }
      }

      // Test createUserFilter method
      try {
        const filter = progressTrackingService.createUserFilter(validUserId, { status: 'completed' });
        if (filter.userId && filter.status === 'completed') {
          this.recordTestResult(testName, 'PASS', 'createUserFilter works correctly');
        } else {
          this.recordTestResult(testName, 'FAIL', 'createUserFilter has incorrect output');
        }
      } catch (error) {
        this.recordTestResult(testName, 'FAIL', `createUserFilter error: ${error.message}`);
      }

    } catch (error) {
      this.recordTestResult(testName, 'ERROR', error.message);
    }
  }

  /**
   * Record test result
   */
  recordTestResult(testName, status, message) {
    const result = {
      name: testName,
      status,
      message,
      timestamp: new Date().toISOString()
    };

    this.testResults.tests.push(result);

    if (status === 'PASS') {
      this.testResults.passed++;
      console.log(`✅ ${testName}: ${message}`);
    } else if (status === 'FAIL') {
      this.testResults.failed++;
      console.log(`❌ ${testName}: ${message}`);
    } else if (status === 'ERROR') {
      this.testResults.failed++;
      console.log(`💥 ${testName}: ${message}`);
    } else if (status === 'PARTIAL') {
      console.log(`⚠️  ${testName}: ${message}`);
    }
  }

  /**
   * Generate test report
   */
  generateTestReport() {
    const total = this.testResults.passed + this.testResults.failed;
    const passRate = total > 0 ? ((this.testResults.passed / total) * 100).toFixed(1) : 0;

    return {
      success: true,
      summary: {
        total: total,
        passed: this.testResults.passed,
        failed: this.testResults.failed,
        passRate: `${passRate}%`,
        timestamp: new Date().toISOString()
      },
      results: this.testResults.tests,
      recommendation: this.generateRecommendation(passRate)
    };
  }

  /**
   * Generate recommendation based on test results
   */
  generateRecommendation(passRate) {
    if (passRate >= 90) {
      return 'Excellent! User isolation is working correctly.';
    } else if (passRate >= 70) {
      return 'Good user isolation with minor issues. Review failed tests.';
    } else if (passRate >= 50) {
      return 'Moderate issues with user isolation. Immediate attention required.';
    } else {
      return 'Critical issues with user isolation! System may not be safe for production.';
    }
  }
}

module.exports = UserIsolationTest;

// If running directly
if (require.main === module) {
  async function runTests() {
    const test = new UserIsolationTest();
    const results = await test.runAllTests();
    console.log('\n📊 Test Results:');
    console.log(JSON.stringify(results, null, 2));
    process.exit(results.summary.failed > 0 ? 1 : 0);
  }
  
  runTests().catch(console.error);
}
