import { Platform } from 'react-native';
import { getApiBaseUrl, testApiConnection } from './networkConfig';

class NetworkDebugger {
  constructor() {
    this.testResults = {};
  }

  // Test all API endpoints related to topics
  async runFullDiagnostic() {
    console.log('🔍 Starting Network Diagnostic...');
    
    const baseUrl = getApiBaseUrl();
    console.log(`📡 Base URL: ${baseUrl}`);
    console.log(`📱 Platform: ${Platform.OS}`);
    console.log(`🔧 Dev Mode: ${__DEV__}`);

    const tests = [
      { name: 'Health Check', endpoint: '/health' },
      { name: 'All Topics', endpoint: '/api/topics' },
      { name: 'Trending Topics', endpoint: '/api/trending-topics' },
      { name: 'AI Trending (Auth Required)', endpoint: '/api/ai/trending-personalized' },
    ];

    const results = {};

    for (const test of tests) {
      console.log(`\n🧪 Testing: ${test.name}`);
      try {
        const result = await this.testEndpoint(baseUrl + test.endpoint, test.name);
        results[test.name] = result;
      } catch (error) {
        console.error(`❌ ${test.name} failed:`, error.message);
        results[test.name] = { success: false, error: error.message };
      }
    }

    this.testResults = results;
    this.printSummary();
    return results;
  }

  // Test a specific endpoint
  async testEndpoint(url, name) {
    try {
      const response = await fetch(url, {
        method: 'GET',
        timeout: 10000,
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const data = await response.json();
      
      const result = {
        success: response.ok,
        status: response.status,
        url: url,
        hasData: !!data.data,
        dataCount: Array.isArray(data.data?.topics) ? data.data.topics.length : 
                   Array.isArray(data.data) ? data.data.length : 0,
        message: data.message || 'OK'
      };

      if (result.success) {
        console.log(`✅ ${name} - Status: ${result.status}, Data Count: ${result.dataCount}`);
      } else {
        console.log(`❌ ${name} - Status: ${result.status}, Message: ${result.message}`);
      }

      return result;
    } catch (error) {
      console.log(`🚫 ${name} - Network Error: ${error.message}`);
      return {
        success: false,
        error: error.message,
        url: url
      };
    }
  }

  // Test topics loading specifically
  async testTopicsEndpoints() {
    const baseUrl = getApiBaseUrl();
    console.log('\n📚 Testing Topics Endpoints...');

    const topicsTests = [
      { 
        name: 'Basic Topics', 
        endpoint: '/api/topics',
        expected: 'topics array'
      },
      { 
        name: 'Trending Topics', 
        endpoint: '/api/trending-topics',
        expected: 'trending topics array'
      },
      { 
        name: 'Topics with Filters', 
        endpoint: '/api/topics?category=Programming&limit=5',
        expected: 'filtered topics'
      }
    ];

    const results = {};

    for (const test of topicsTests) {
      try {
        const result = await this.testEndpoint(baseUrl + test.endpoint, test.name);
        results[test.name] = result;
        
        if (result.success && result.dataCount > 0) {
          console.log(`✅ ${test.name}: Found ${result.dataCount} items`);
        } else if (result.success && result.dataCount === 0) {
          console.log(`⚠️  ${test.name}: API works but returned 0 items`);
        }
      } catch (error) {
        console.error(`❌ ${test.name}:`, error.message);
        results[test.name] = { success: false, error: error.message };
      }
    }

    return results;
  }

  // Test API with authentication
  async testAuthenticatedEndpoints(authToken) {
    const baseUrl = getApiBaseUrl();
    console.log('\n🔐 Testing Authenticated Endpoints...');

    const authTests = [
      { name: 'User Progress', endpoint: '/api/user-progress' },
      { name: 'Comprehensive Progress', endpoint: '/api/user-progress/comprehensive' },
      { name: 'AI Trending', endpoint: '/api/ai/trending-personalized' },
      { name: 'AI Recommendations', endpoint: '/api/ai/recommendations' }
    ];

    const results = {};

    for (const test of authTests) {
      try {
        const response = await fetch(baseUrl + test.endpoint, {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authToken}`
          },
          timeout: 10000
        });

        const data = await response.json();
        const result = {
          success: response.ok,
          status: response.status,
          hasData: !!data.data,
          message: data.message
        };

        results[test.name] = result;
        console.log(`${result.success ? '✅' : '❌'} ${test.name} - Status: ${result.status}`);
      } catch (error) {
        console.error(`❌ ${test.name}:`, error.message);
        results[test.name] = { success: false, error: error.message };
      }
    }

    return results;
  }

  // Print diagnostic summary
  printSummary() {
    console.log('\n📋 DIAGNOSTIC SUMMARY');
    console.log('====================');
    
    const successful = Object.values(this.testResults).filter(r => r.success).length;
    const total = Object.keys(this.testResults).length;
    
    console.log(`✅ Successful Tests: ${successful}/${total}`);
    console.log(`❌ Failed Tests: ${total - successful}/${total}`);
    
    if (successful === total) {
      console.log('🎉 All tests passed! API is working correctly.');
    } else {
      console.log('⚠️  Some tests failed. Check the errors above.');
    }

    // Specific recommendations
    const hasBasicAPI = this.testResults['Health Check']?.success;
    const hasTopics = this.testResults['All Topics']?.success && this.testResults['All Topics']?.dataCount > 0;
    const hasTrending = this.testResults['Trending Topics']?.success && this.testResults['Trending Topics']?.dataCount > 0;

    console.log('\n💡 RECOMMENDATIONS:');
    if (!hasBasicAPI) {
      console.log('- Backend server may not be running or accessible');
      console.log('- Check if server is started: npm start in backend folder');
      console.log('- Verify network IP address in config');
    }
    
    if (hasBasicAPI && !hasTopics) {
      console.log('- API is running but no topics found in database');
      console.log('- Run seeder script: node scripts/seedLearningContent.js');
    }
    
    if (hasTopics && !hasTrending) {
      console.log('- Topics exist but trending topics not configured');
      console.log('- Check topic trending flags in database');
    }
  }

  // Get current network info
  getNetworkInfo() {
    return {
      platform: Platform.OS,
      isDevelopment: __DEV__,
      apiBaseUrl: getApiBaseUrl(),
      timestamp: new Date().toISOString()
    };
  }

  // Quick connectivity test
  async quickTest() {
    console.log('⚡ Quick Network Test...');
    try {
      const isConnected = await testApiConnection();
      if (isConnected) {
        console.log('✅ API is reachable');
        
        // Quick topics test
        const topicsResult = await this.testEndpoint(getApiBaseUrl() + '/api/topics', 'Topics');
        if (topicsResult.success && topicsResult.dataCount > 0) {
          console.log(`✅ Topics loaded: ${topicsResult.dataCount} topics available`);
          return { success: true, topicCount: topicsResult.dataCount };
        } else {
          console.log('⚠️  API reachable but no topics found');
          return { success: false, reason: 'No topics available' };
        }
      } else {
        console.log('❌ API is not reachable');
        return { success: false, reason: 'API not reachable' };
      }
    } catch (error) {
      console.error('❌ Quick test failed:', error.message);
      return { success: false, reason: error.message };
    }
  }
}

export default new NetworkDebugger();
