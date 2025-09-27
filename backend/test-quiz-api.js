const axios = require('axios');

const BASE_URL = 'http://localhost:5000/api/elearning';

// Real JWT token from test user creation
const mockToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI2OGNhZWViMTRlMGNmNzUzZGY0ZDhmNWEiLCJlbWFpbCI6InRlc3R1c2VyQGV4YW1wbGUuY29tIiwiaWF0IjoxNzU4MTI5ODQyLCJleHAiOjE3NjA3MjE4NDJ9.XXp_gzVyLGGE3DUkA_lk0qK4mxOxuWBWNXbtJTBajXg';

async function testQuizAPI() {
  console.log('🧪 Testing Quiz API Endpoints\n');
  
  try {
    // Test the topic ID that's causing issues
    const topicId = '68cacea9c1b9e2b1a41d1aa2';
    console.log(`📝 Testing with Topic ID: ${topicId}\n`);

    // Create axios instance with auth header
    const api = axios.create({
      baseURL: BASE_URL,
      headers: {
        'Authorization': `Bearer ${mockToken}`,
        'Content-Type': 'application/json'
      },
      timeout: 30000 // 30 second timeout
    });

    console.log('1️⃣ Testing getQuiz endpoint...');
    try {
      const response = await api.get(`/topics/${topicId}/quiz`);
      console.log('✅ getQuiz Success:', {
        status: response.status,
        hasQuiz: response.data.success,
        quizId: response.data.data?.quiz?._id,
        questionsCount: response.data.data?.quiz?.questions?.length
      });
    } catch (error) {
      console.error('❌ getQuiz Failed:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data
      });
    }

    console.log('\n2️⃣ Testing startAttempt endpoint...');
    try {
      const response = await api.post(`/topics/${topicId}/quiz/start`);
      console.log('✅ startAttempt Success:', {
        status: response.status,
        hasAttempt: response.data.success,
        attemptId: response.data.data?.attempt?._id,
        questionsCount: response.data.data?.attempt?.questions?.length
      });
    } catch (error) {
      console.error('❌ startAttempt Failed:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data
      });
    }

    console.log('\n3️⃣ Testing quiz generation endpoint...');
    try {
      const response = await api.post(`/topics/${topicId}/quiz/generate`, {
        questionsCount: 5,
        difficulty: 'mixed',
        regenerate: true
      });
      console.log('✅ generateQuiz Success:', {
        status: response.status,
        hasQuiz: response.data.success,
        quizId: response.data.data?.quiz?._id,
        questionsCount: response.data.data?.quiz?.questions?.length
      });
    } catch (error) {
      console.error('❌ generateQuiz Failed:', {
        status: error.response?.status,
        message: error.response?.data?.message || error.message,
        data: error.response?.data
      });
    }

  } catch (error) {
    console.error('💥 General Error:', error.message);
  }
}

// Test without authentication to check CORS/basic connectivity
async function testBasicConnectivity() {
  console.log('\n🔌 Testing Basic Connectivity (no auth)...');
  
  try {
    const response = await axios.get('http://localhost:5000/health', {
      timeout: 5000
    });
    console.log('✅ Server connectivity OK:', {
      status: response.status,
      message: response.data.message
    });
    return true;
  } catch (error) {
    console.error('❌ Server connectivity failed:', {
      code: error.code,
      message: error.message
    });
    return false;
  }
}

// Test CORS preflight
async function testCORS() {
  console.log('\n🌐 Testing CORS...');
  
  try {
    const response = await axios.options(`${BASE_URL}/topics/test/quiz`, {
      headers: {
        'Access-Control-Request-Method': 'GET',
        'Access-Control-Request-Headers': 'authorization',
        'Origin': 'http://localhost:3000'
      },
      timeout: 5000
    });
    console.log('✅ CORS preflight OK:', response.status);
  } catch (error) {
    console.error('❌ CORS preflight failed:', {
      status: error.response?.status,
      message: error.message
    });
  }
}

async function runAllTests() {
  console.log('🚀 Starting Quiz API Tests\n');
  
  const isConnected = await testBasicConnectivity();
  if (!isConnected) {
    console.log('\n❌ Cannot proceed - server is not reachable');
    return;
  }

  await testCORS();
  await testQuizAPI();
  
  console.log('\n🏁 Quiz API Tests Completed');
  console.log('\n💡 If you see "Network Error" in the frontend, check:');
  console.log('   • Frontend is using correct API URLs');
  console.log('   • CORS is configured for your frontend domain');
  console.log('   • Authentication token is valid');
  console.log('   • Backend server is accessible from frontend');
}

runAllTests();
