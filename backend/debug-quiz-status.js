const mongoose = require('mongoose');
const Topic = require('./models/Topic');
const Quiz = require('./models/Quiz');
const Module = require('./models/Module');
const Progress = require('./models/Progress');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function debugQuizStatus() {
  try {
    console.log('🔍 Debugging Quiz and Topic Status\n');
    
    // Get all topics
    const topics = await Topic.find({}).select('_id title description status');
    console.log(`📚 Found ${topics.length} topics:`);
    topics.forEach((topic, index) => {
      console.log(`  ${index + 1}. ${topic.title} (ID: ${topic._id}) - Status: ${topic.status || 'N/A'}`);
    });
    
    if (topics.length === 0) {
      console.log('❌ No topics found in database!');
      return;
    }
    
    console.log('\n' + '='.repeat(60) + '\n');
    
    // Get all quizzes
    const quizzes = await Quiz.find({}).populate('topicId', 'title');
    console.log(`🧩 Found ${quizzes.length} quizzes:`);
    quizzes.forEach((quiz, index) => {
      console.log(`  ${index + 1}. Topic: "${quiz.topicId?.title || 'Unknown'}" (TopicID: ${quiz.topicId?._id || quiz.topicId})`);
      console.log(`     Quiz ID: ${quiz._id}`);
      console.log(`     Status: ${quiz.status || 'N/A'}`);
      console.log(`     Questions: ${quiz.questions?.length || 0}`);
      console.log(`     Created: ${quiz.createdAt || 'N/A'}\n`);
    });
    
    console.log('='.repeat(60) + '\n');
    
    // For each topic, check if it has modules and quizzes
    for (const topic of topics) {
      console.log(`🔎 Detailed analysis for: "${topic.title}"`);
      console.log(`   Topic ID: ${topic._id}`);
      
      // Check modules
      const modules = await Module.find({ topicId: topic._id });
      console.log(`   📖 Modules: ${modules.length}`);
      
      // Check if topic has a quiz
      const topicQuiz = await Quiz.findOne({ topicId: topic._id, status: { $ne: 'archived' } });
      console.log(`   🧩 Has Active Quiz: ${topicQuiz ? 'YES' : 'NO'}`);
      
      if (topicQuiz) {
        console.log(`   📝 Quiz Questions: ${topicQuiz.questions?.length || 0}`);
        console.log(`   ✅ Quiz Status: ${topicQuiz.status}`);
      }
      
      console.log('   ' + '-'.repeat(50));
    }
    
    // If you have a specific topicId you're testing with, uncomment and modify this:
    /*
    const testTopicId = 'YOUR_TOPIC_ID_HERE'; // Replace with actual topic ID
    console.log(`\n🎯 Testing specific topic: ${testTopicId}`);
    
    const testTopic = await Topic.findById(testTopicId);
    if (testTopic) {
      console.log(`   Topic found: "${testTopic.title}"`);
      
      const testQuiz = await Quiz.findOne({ 
        topicId: testTopicId, 
        status: { $in: ['published', 'generated'] } 
      });
      
      console.log(`   Quiz exists: ${testQuiz ? 'YES' : 'NO'}`);
      
      if (!testQuiz) {
        console.log(`   ⚠️  No quiz found for this topic - this explains the 404 error!`);
        console.log(`   💡 Solution: Generate a quiz for this topic first`);
      }
    } else {
      console.log(`   ❌ Topic not found with ID: ${testTopicId}`);
    }
    */
    
  } catch (error) {
    console.error('❌ Error debugging quiz status:', error);
  } finally {
    await mongoose.connection.close();
    console.log('\n✅ Database connection closed');
  }
}

debugQuizStatus();
