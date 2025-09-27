const axios = require('axios');

const BASE_URL = 'http://172.7.37.0:5000';

async function testCreateInterview() {
  try {
    console.log('🧪 Testing interview creation...');
    
    // First test - get available topics
    console.log('\n1. Testing GET /api/interview/topics');
    const topicsResponse = await axios.get(`${BASE_URL}/api/interview/topics`);
    console.log('✅ Topics endpoint works');
    console.log('Sample topics:', topicsResponse.data.data.topics.slice(0, 5));
    
    // Test data that matches the frontend format
    const testPreferences = {
      topics: ['JavaScript', 'React'],
      time_limit_minutes: 30,
      mode: 'mcq',
      difficulty: 'easy'
    };
    
    console.log('\n2. Testing POST /api/interview/create without auth');
    try {
      const response = await axios.post(`${BASE_URL}/api/interview/create`, testPreferences);
    } catch (error) {
      if (error.response?.status === 401) {
        console.log('✅ Expected 401 - authentication required');
      } else {
        console.log('❌ Unexpected error:', error.response?.data || error.message);
      }
    }
    
    console.log('\n3. Testing with invalid data to see validation errors');
    const invalidPreferences = {
      topics: [],  // Empty array should trigger validation error
      time_limit_minutes: 25, // Invalid time
      mode: 'invalid',
      difficulty: 'invalid'
    };
    
    try {
      const response = await axios.post(`${BASE_URL}/api/interview/create`, invalidPreferences, {
        headers: {
          'Authorization': 'Bearer fake-token-for-testing'
        }
      });
    } catch (error) {
      if (error.response?.status === 400) {
        console.log('✅ Validation working - got 400 error');
        console.log('Validation errors:', JSON.stringify(error.response.data, null, 2));
      } else if (error.response?.status === 401) {
        console.log('✅ Authentication working - got 401 error');
      } else {
        console.log('❌ Unexpected error:', error.response?.data || error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testCreateInterview();
