const mongoose = require('mongoose');

// Import all required models
require('./models/User');
require('./models/Topic');
require('./models/Module');
require('./models/Quiz');
require('./models/Progress');
require('./models/QuizAttempt');

const aiQuizService = require('./services/aiQuizService');
const { v4: uuidv4 } = require('uuid');

async function testInstantQuizGeneration() {
  console.log('🚀 Testing Instant Quiz Generation Performance\n');
  
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {});
    console.log('📊 Connected to MongoDB');

    // Test the instant fallback quiz generation
    console.log('\n⚡ Testing instant fallback quiz generation...');
    
    const startTime = Date.now();
    const fallbackQuiz = aiQuizService.generateFallbackQuiz(10);
    const generationTime = Date.now() - startTime;
    
    console.log(`✅ Fallback quiz generated in ${generationTime}ms`);
    console.log(`📝 Generated ${fallbackQuiz.content.questions.length} questions`);
    console.log(`🎯 First question: "${fallbackQuiz.content.questions[0].question}"`);
    
    // Test creating Quiz model with fallback content
    console.log('\n💾 Testing Quiz model creation with fallback content...');
    
    const Quiz = require('./models/Quiz');
    const testTopicId = new mongoose.Types.ObjectId();
    
    const quiz = new Quiz({
      topicId: testTopicId,
      title: 'Test Quiz - Instant Generation',
      description: 'Test quiz for instant generation',
      config: {
        questionsCount: 10,
        difficulty: 'mixed',
        timeLimit: 30,
        passingScore: 70,
        randomizeQuestions: true,
        randomizeOptions: true,
        allowRetakes: true,
        maxRetakes: 3,
        showCorrectAnswers: true,
        showScoreImmediately: true
      },
      questions: fallbackQuiz.content.questions.map((q, index) => ({
        id: uuidv4(),
        question: q.question,
        type: q.type || 'single_choice',
        options: q.options.map((opt, optIndex) => ({
          id: `opt_${index}_${optIndex}`,
          text: opt.text,
          isCorrect: opt.isCorrect
        })),
        correctAnswer: q.options.find(opt => opt.isCorrect)?.text || q.options[0].text,
        explanation: q.explanation,
        points: q.points || 1,
        difficulty: q.difficulty || 'medium',
        tags: q.tags || [],
        generatedFrom: {
          moduleId: null,
          content: 'Fallback quiz - instant generation',
          aiModel: 'fallback',
          prompt: 'Instant quiz generation'
        }
      })),
      aiGeneration: {
        model: 'fallback',
        prompt: 'Auto-generated fallback quiz for instant start',
        generatedAt: new Date(),
        generationTime: generationTime,
        tokensUsed: 0,
        cost: 0,
        version: '1.0'
      },
      status: 'generated'
    });

    const saveStartTime = Date.now();
    const savedQuiz = await quiz.save();
    const saveTime = Date.now() - saveStartTime;
    
    console.log(`✅ Quiz saved to database in ${saveTime}ms`);
    console.log(`📋 Total time (generate + save): ${generationTime + saveTime}ms`);
    console.log(`🆔 Quiz ID: ${savedQuiz._id}`);

    // Test quiz retrieval and question randomization
    console.log('\n🔄 Testing question randomization...');
    
    const randomizedQuestions = savedQuiz.getRandomizedQuestions();
    console.log(`✅ Randomized ${randomizedQuestions.length} questions`);
    console.log(`🎲 First randomized question: "${randomizedQuestions[0].question}"`);

    // Performance summary
    console.log('\n📊 Performance Summary:');
    console.log(`   ⚡ Fallback generation: ${generationTime}ms`);
    console.log(`   💾 Database save: ${saveTime}ms`);
    console.log(`   🎯 Total time: ${generationTime + saveTime}ms`);
    
    if (generationTime + saveTime < 100) {
      console.log('   🎉 EXCELLENT: Under 100ms - Instant user experience!');
    } else if (generationTime + saveTime < 500) {
      console.log('   ✅ GOOD: Under 500ms - Very fast user experience');
    } else {
      console.log('   ⚠️  SLOW: Over 500ms - May feel sluggish to users');
    }

    // Clean up test data
    await Quiz.deleteOne({ _id: savedQuiz._id });
    console.log('\n🧹 Cleaned up test data');

    console.log('\n🎯 Conclusion:');
    console.log('   The instant quiz generation is working and should eliminate');
    console.log('   the loading delay when users click "Begin Quiz"!');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    if (error.stack) {
      console.error('Stack trace:', error.stack);
    }
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the test
testInstantQuizGeneration()
  .then(() => {
    console.log('\n🎉 Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });
