const axios = require('axios');
const User = require('./models/User');
const mongoose = require('mongoose');

const BASE_URL = 'http://172.7.37.0:5000';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect('mongodb://localhost:27017/codesperhee');
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
}

async function debugInterviewCreation() {
  try {
    await connectDB();

    console.log('🧪 Starting comprehensive interview creation debug...\n');

    // Step 1: Find or create a test user
    console.log('1. Setting up test user...');
    let testUser = await User.findOne({ email: 'test@debug.com' });
    
    if (!testUser) {
      console.log('Creating new test user...');
      testUser = new User({
        name: 'Debug Test User',
        email: 'test@debug.com',
        password: 'password123',
        isVerified: true // Skip OTP verification for testing
      });
      await testUser.save();
      console.log('✅ Test user created:', testUser.email);
    } else {
      console.log('✅ Using existing test user:', testUser.email);
    }

    // Step 2: Login to get a valid token
    console.log('\n2. Logging in to get authentication token...');
    const loginResponse = await axios.post(`${BASE_URL}/api/auth/login`, {
      email: 'test@debug.com',
      password: 'password123'
    });

    if (!loginResponse.data.success) {
      console.error('❌ Login failed:', loginResponse.data.message);
      return;
    }

    const authToken = loginResponse.data.data.token;
    console.log('✅ Login successful');
    console.log('Token length:', authToken.length);
    console.log('Token preview:', authToken.substring(0, 50) + '...');

    // Step 3: Test with various interview preferences to identify the issue
    console.log('\n3. Testing interview creation with various preferences...\n');

    const testCases = [
      {
        name: 'Valid preferences (30 min, mcq, easy)',
        preferences: {
          topics: ['JavaScript', 'React'],
          time_limit_minutes: 30,
          mode: 'mcq',
          difficulty: 'easy'
        }
      },
      {
        name: 'Valid preferences (45 min, mixed, medium)',
        preferences: {
          topics: ['Python', 'Django'],
          time_limit_minutes: 45,
          mode: 'mixed',
          difficulty: 'medium'
        }
      },
      {
        name: 'Valid preferences (60 min, written, hard)',
        preferences: {
          topics: ['Java', 'Spring Boot'],
          time_limit_minutes: 60,
          mode: 'written',
          difficulty: 'hard'
        }
      },
      {
        name: 'Invalid time limit (35 min)',
        preferences: {
          topics: ['Node.js'],
          time_limit_minutes: 35, // Should fail validation
          mode: 'mcq',
          difficulty: 'easy'
        }
      },
      {
        name: 'Empty topics array',
        preferences: {
          topics: [], // Should fail validation
          time_limit_minutes: 30,
          mode: 'mcq',
          difficulty: 'easy'
        }
      },
      {
        name: 'Invalid mode',
        preferences: {
          topics: ['JavaScript'],
          time_limit_minutes: 30,
          mode: 'invalid', // Should fail validation
          difficulty: 'easy'
        }
      }
    ];

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      console.log(`${i + 1}. Testing: ${testCase.name}`);
      
      try {
        const response = await axios.post(`${BASE_URL}/api/interview/create`, testCase.preferences, {
          headers: {
            'Authorization': `Bearer ${authToken}`,
            'Content-Type': 'application/json'
          }
        });
        
        console.log('✅ Success:', response.data.message);
        if (response.data.data) {
          console.log('   Session ID:', response.data.data.sessionId);
        }
      } catch (error) {
        console.log('❌ Error:', error.response?.status || 'Network Error');
        console.log('   Message:', error.response?.data?.message || error.message);
        if (error.response?.data?.errors) {
          console.log('   Validation errors:', JSON.stringify(error.response.data.errors, null, 4));
        }
      }
      console.log();
    }

    // Step 4: Test without authentication token
    console.log('4. Testing without authentication token...');
    try {
      const response = await axios.post(`${BASE_URL}/api/interview/create`, {
        topics: ['JavaScript'],
        time_limit_minutes: 30,
        mode: 'mcq',
        difficulty: 'easy'
      });
    } catch (error) {
      console.log('✅ Expected error:', error.response?.data?.message);
    }

    // Step 5: Test with malformed token
    console.log('\n5. Testing with malformed token...');
    try {
      const response = await axios.post(`${BASE_URL}/api/interview/create`, {
        topics: ['JavaScript'],
        time_limit_minutes: 30,
        mode: 'mcq',
        difficulty: 'easy'
      }, {
        headers: {
          'Authorization': 'Bearer malformed.token.here'
        }
      });
    } catch (error) {
      console.log('✅ Expected error:', error.response?.data?.message);
    }

    console.log('\n🎯 Debug complete!');

  } catch (error) {
    console.error('❌ Debug script error:', error.message);
  } finally {
    await mongoose.disconnect();
    console.log('📦 Disconnected from MongoDB');
  }
}

debugInterviewCreation();
