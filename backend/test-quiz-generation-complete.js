const aiQuizService = require('./services/aiQuizService');

// Import all required models to avoid schema registration errors
require('./models/User');
require('./models/Topic');
require('./models/Module');
require('./models/Quiz');
require('./models/Progress');
require('./models/QuizAttempt');

async function testQuizGeneration() {
  console.log('🧪 Testing Complete Quiz Generation System\n');
  
  try {
    // Test fallback quiz generation directly
    console.log('1️⃣ Testing fallback quiz generation...');
    const fallbackQuiz = aiQuizService.generateFallbackQuiz(10);
    console.log(`✅ Fallback quiz generated: ${fallbackQuiz.content.questions.length} questions`);
    console.log(`   First question: "${fallbackQuiz.content.questions[0].question}"`);
    
    // Test with specific topic ID (React Native Development)
    const topicId = '68cacea9c1b9e2b1a41d1aa2';
    console.log(`\n2️⃣ Testing full quiz generation for topic: ${topicId}...`);
    
    const quizResult = await aiQuizService.generateTopicQuiz(topicId, {
      questionsCount: 10,
      difficulty: 'mixed'
    });
    
    if (quizResult.success) {
      console.log('✅ Quiz generated successfully!');
      console.log(`   Quiz ID: ${quizResult.quiz._id}`);
      console.log(`   Questions count: ${quizResult.quiz.questions.length}`);
      console.log(`   Generation time: ${quizResult.generationTime}ms`);
      console.log(`   First question: "${quizResult.quiz.questions[0].question}"`);
      
      // Show all questions briefly
      console.log('\n📝 Generated Questions:');
      quizResult.quiz.questions.forEach((q, index) => {
        console.log(`   ${index + 1}. ${q.question} (${q.difficulty})`);
      });
      
    } else {
      console.error('❌ Quiz generation failed');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Stack:', error.stack);
  }
}

// Connect to database and run test
const mongoose = require('mongoose');

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {})
  .then(() => {
    console.log('📊 Connected to MongoDB');
    return testQuizGeneration();
  })
  .then(() => {
    console.log('\n🎉 Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Test failed:', error);
    process.exit(1);
  });
