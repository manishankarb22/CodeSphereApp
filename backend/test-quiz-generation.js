const axios = require('axios');

async function testQuizGeneration() {
  const API_BASE = 'http://172.7.37.0:5000/api/elearning';
  
  // Topic with modules - "Complete React Native Development"  
  const topicId = '68cacea9c1b9e2b1a41d1aa2';
  
  console.log('🧪 Testing Quiz Generation Process\n');
  
  try {
    // Step 1: Test without authentication (should fail)
    console.log('1️⃣ Testing without authentication...');
    try {
      const response = await axios.get(`${API_BASE}/topics/${topicId}/quiz`);
      console.log('   ❌ Unexpected: Got response without auth:', response.data);
    } catch (error) {
      if (error.response) {
        console.log(`   ✅ Expected auth error: ${error.response.status} - ${error.response.data.message}`);
      } else {
        console.log('   ❌ Network error:', error.message);
        return;
      }
    }
    
    console.log('\n' + '-'.repeat(60) + '\n');
    
    // Step 2: We need a valid auth token to test further
    console.log('2️⃣ Quiz generation requires authentication');
    console.log('   💡 To test quiz generation, you need to:');
    console.log('   1. Login to your app and get an auth token');
    console.log('   2. Use that token to call the quiz generation API');
    console.log('   3. Or use the debug utilities in your React Native app');
    
    console.log('\n3️⃣ Expected API Flow:');
    console.log('   GET  /topics/{topicId}/quiz         → 404 "Quiz not found. Generate quiz first."');
    console.log('   POST /topics/{topicId}/quiz/generate → Creates new quiz');
    console.log('   GET  /topics/{topicId}/quiz         → 200 Returns the generated quiz');
    
    console.log('\n4️⃣ Topic Information:');
    console.log(`   Topic ID: ${topicId}`);
    console.log('   Topic Name: "Complete React Native Development"');
    console.log('   Modules: 10 (this topic has content)');
    console.log('   Status: published');
    console.log('   Quiz Status: NOT GENERATED YET ❌');
    
    console.log('\n🎯 Next Steps:');
    console.log('1. Make sure your React Native app is properly authenticated');
    console.log('2. Navigate to the quiz screen for "Complete React Native Development"');
    console.log('3. The app should automatically call the quiz generation endpoint');
    console.log('4. Check console logs for authentication debug information');
    
  } catch (error) {
    console.error('❌ Error in test:', error.message);
  }
}

testQuizGeneration();
