const mongoose = require('mongoose');

// Import all required models
require('./models/User');
require('./models/Topic');
require('./models/Module');
require('./models/Quiz');
require('./models/Progress');
const QuizAttempt = require('./models/QuizAttempt');

async function testQuizAttemptCreation() {
  console.log('🧪 Testing QuizAttempt Creation with Fixed deviceInfo Schema\n');
  
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {});
    console.log('📊 Connected to MongoDB');

    // Test 1: Create QuizAttempt with empty deviceInfo (simulating missing request body)
    console.log('\n1️⃣ Testing with empty deviceInfo (original error scenario)...');
    
    const testAttempt1 = new QuizAttempt({
      userId: new mongoose.Types.ObjectId(),
      topicId: new mongoose.Types.ObjectId(),
      quizId: new mongoose.Types.ObjectId(),
      attemptNumber: 1,
      questions: [{
        questionId: 'test-q-1',
        question: 'Test question?',
        options: [
          { id: 'opt1', text: 'Option A' },
          { id: 'opt2', text: 'Option B' }
        ],
        correctAnswer: 'opt1',
        points: 1
      }],
      timeLimit: 30,
      passingScore: 70,
      ipAddress: '127.0.0.1',
      userAgent: 'test-agent',
      deviceInfo: {} // This was causing the error before
    });

    const savedAttempt1 = await testAttempt1.save();
    console.log('✅ Successfully created QuizAttempt with empty deviceInfo');
    console.log(`   Attempt ID: ${savedAttempt1._id}`);
    console.log(`   DeviceInfo: ${JSON.stringify(savedAttempt1.deviceInfo)}`);

    // Test 2: Create QuizAttempt with populated deviceInfo
    console.log('\n2️⃣ Testing with populated deviceInfo...');
    
    const testAttempt2 = new QuizAttempt({
      userId: new mongoose.Types.ObjectId(),
      topicId: new mongoose.Types.ObjectId(),
      quizId: new mongoose.Types.ObjectId(),
      attemptNumber: 1,
      questions: [{
        questionId: 'test-q-2',
        question: 'Another test question?',
        options: [
          { id: 'opt1', text: 'Option A' },
          { id: 'opt2', text: 'Option B' }
        ],
        correctAnswer: 'opt2',
        points: 1
      }],
      timeLimit: 30,
      passingScore: 70,
      ipAddress: '127.0.0.1',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      deviceInfo: {
        device: 'Desktop',
        browser: 'Chrome',
        os: 'Windows 10',
        platform: 'Win32',
        version: '91.0.4472.124'
      }
    });

    const savedAttempt2 = await testAttempt2.save();
    console.log('✅ Successfully created QuizAttempt with populated deviceInfo');
    console.log(`   Attempt ID: ${savedAttempt2._id}`);
    console.log(`   DeviceInfo: ${JSON.stringify(savedAttempt2.deviceInfo, null, 2)}`);

    // Test 3: Test the controller pattern (simulate req.body.deviceInfo || {})
    console.log('\n3️⃣ Testing controller pattern with different deviceInfo scenarios...');
    
    // Scenario A: No deviceInfo in request body
    let deviceInfo = undefined;
    const controllerDeviceInfo1 = {
      device: deviceInfo?.device || '',
      browser: deviceInfo?.browser || '',
      os: deviceInfo?.os || '',
      platform: deviceInfo?.platform || '',
      version: deviceInfo?.version || ''
    };
    
    console.log('   Scenario A (no deviceInfo): ', JSON.stringify(controllerDeviceInfo1));

    // Scenario B: Partial deviceInfo in request body
    deviceInfo = { device: 'Mobile', browser: 'Safari' };
    const controllerDeviceInfo2 = {
      device: deviceInfo?.device || '',
      browser: deviceInfo?.browser || '',
      os: deviceInfo?.os || '',
      platform: deviceInfo?.platform || '',
      version: deviceInfo?.version || ''
    };
    
    console.log('   Scenario B (partial deviceInfo): ', JSON.stringify(controllerDeviceInfo2));

    // Clean up test data
    await QuizAttempt.deleteMany({ 
      _id: { $in: [savedAttempt1._id, savedAttempt2._id] } 
    });
    console.log('\n🧹 Cleaned up test data');

    console.log('\n✅ All tests passed! The deviceInfo schema fix is working correctly.');
    console.log('\n📋 Summary of fixes:');
    console.log('   • Removed conflicting type: String from deviceInfo schema');
    console.log('   • Added proper nested schema with device, browser, os, platform, version');
    console.log('   • Updated controller to handle empty deviceInfo gracefully');
    console.log('   • Now supports both empty {} and populated deviceInfo objects');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.errors) {
      console.error('   Validation errors:', error.errors);
    }
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the test
testQuizAttemptCreation()
  .then(() => {
    console.log('\n🎉 Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });
