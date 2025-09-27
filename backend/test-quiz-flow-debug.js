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

async function debugQuizFlow() {
  console.log('🔍 Debugging Quiz Flow to Find Loading Issue\n');
  
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {});
    console.log('📊 Connected to MongoDB');

    const Quiz = require('./models/Quiz');
    const QuizAttempt = require('./models/QuizAttempt');
    const Topic = require('./models/Topic');

    // Step 1: Create a test topic
    console.log('\n1️⃣ Creating test topic...');
    const testTopic = new Topic({
      title: 'Test Topic',
      description: 'Test topic for debugging',
      category: 'programming',
      difficulty: 'intermediate',
      estimatedDuration: 120,
      quizSettings: {
        questionsCount: 5,
        timeLimit: 15,
        passingScore: 70,
        allowRetakes: true,
        maxRetakes: 3,
        randomizeQuestions: true,
        randomizeOptions: true,
        showCorrectAnswers: true,
        showScoreImmediately: true
      }
    });
    await testTopic.save();
    console.log('✅ Test topic created:', testTopic._id);

    // Step 2: Generate instant quiz
    console.log('\n2️⃣ Generating instant quiz...');
    const startTime = Date.now();
    const fallbackQuiz = aiQuizService.generateFallbackQuiz(5);
    
    const quiz = new Quiz({
      topicId: testTopic._id,
      title: `${testTopic.title} - Assessment Quiz`,
      description: `Comprehensive quiz covering all modules in ${testTopic.title}`,
      config: {
        questionsCount: testTopic.quizSettings.questionsCount,
        difficulty: 'mixed',
        timeLimit: testTopic.quizSettings.timeLimit,
        passingScore: testTopic.quizSettings.passingScore,
        randomizeQuestions: testTopic.quizSettings.randomizeQuestions,
        randomizeOptions: testTopic.quizSettings.randomizeOptions,
        allowRetakes: testTopic.quizSettings.allowRetakes,
        maxRetakes: testTopic.quizSettings.maxRetakes,
        showCorrectAnswers: testTopic.quizSettings.showCorrectAnswers,
        showScoreImmediately: testTopic.quizSettings.showScoreImmediately
      },
      questions: fallbackQuiz.content.questions.slice(0, 5).map((q, index) => ({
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
        generationTime: Date.now() - startTime,
        tokensUsed: 0,
        cost: 0,
        version: '1.0'
      },
      status: 'generated'
    });

    await quiz.save();
    const generationTime = Date.now() - startTime;
    console.log(`✅ Quiz created in ${generationTime}ms`);
    console.log(`📋 Quiz ID: ${quiz._id}`);
    console.log(`📝 Questions count: ${quiz.questions.length}`);

    // Step 3: Test getRandomizedQuestions method
    console.log('\n3️⃣ Testing getRandomizedQuestions method...');
    try {
      const randomizedQuestions = quiz.getRandomizedQuestions();
      console.log('✅ getRandomizedQuestions worked');
      console.log(`🎲 Randomized questions: ${randomizedQuestions.length}`);
      console.log(`🎯 First question: "${randomizedQuestions[0].question}"`);
      
      // Test with limit
      const limitedQuestions = quiz.getRandomizedQuestions(3);
      console.log(`✅ Limited questions: ${limitedQuestions.length}`);
    } catch (error) {
      console.error('❌ getRandomizedQuestions failed:', error.message);
      console.error('Stack:', error.stack);
    }

    // Step 4: Test quiz attempt creation (simulating startAttempt endpoint)
    console.log('\n4️⃣ Testing quiz attempt creation...');
    try {
      const testUserId = new mongoose.Types.ObjectId();
      
      // Get questions for attempt (this is what startAttempt does)
      const questions = quiz.getRandomizedQuestions(quiz.config.questionsCount);
      console.log(`✅ Got ${questions.length} questions for attempt`);
      
      // Create QuizAttempt (this is what might be failing)
      const attempt = new QuizAttempt({
        userId: testUserId,
        topicId: testTopic._id,
        quizId: quiz._id,
        attemptNumber: 1,
        questions: questions.map(q => ({
          questionId: q.id,
          question: q.question,
          options: q.options.map(opt => ({
            id: opt.id,
            text: opt.text
          })),
          correctAnswer: q.correctAnswer,
          points: q.points
        })),
        timeLimit: quiz.config.timeLimit,
        passingScore: quiz.config.passingScore,
        ipAddress: '127.0.0.1',
        userAgent: 'test-agent',
        deviceInfo: {
          device: 'test',
          browser: 'test',
          os: 'test',
          platform: 'test',
          version: 'test'
        }
      });

      await attempt.save();
      console.log('✅ Quiz attempt created successfully');
      console.log(`📝 Attempt ID: ${attempt._id}`);
      console.log(`🎯 Questions in attempt: ${attempt.questions.length}`);
      
      // Create safe attempt response (what API returns)
      const safeAttempt = {
        ...attempt.toObject(),
        questions: attempt.questions.map(q => ({
          questionId: q.questionId,
          question: q.question,
          options: q.options,
          points: q.points
        }))
      };
      delete safeAttempt.passingScore;
      
      console.log('✅ Safe attempt response prepared');
      console.log(`🔐 Correct answers hidden: ${!safeAttempt.questions[0].correctAnswer ? 'YES' : 'NO'}`);
      console.log(`📊 Response structure looks good`);

      // Step 5: Test the complete API response format
      console.log('\n5️⃣ Testing API response format...');
      const apiResponse = {
        success: true,
        message: 'Quiz attempt started',
        data: {
          attempt: safeAttempt,
          isNew: true
        }
      };
      
      console.log('✅ API response format created');
      console.log(`📤 Response size: ${JSON.stringify(apiResponse).length} characters`);
      console.log(`🎯 First question in response: "${apiResponse.data.attempt.questions[0].question}"`);
      console.log(`⏱️  Time limit: ${apiResponse.data.attempt.timeLimit} minutes`);
      console.log(`🎯 Quiz config: ${JSON.stringify(apiResponse.data.attempt.config || 'Not included')}`);

    } catch (error) {
      console.error('❌ Quiz attempt creation failed:', error.message);
      console.error('Stack:', error.stack);
    }

    // Clean up
    await QuizAttempt.deleteMany({ quizId: quiz._id });
    await Quiz.deleteOne({ _id: quiz._id });
    await Topic.deleteOne({ _id: testTopic._id });
    console.log('\n🧹 Cleaned up test data');

    console.log('\n🎯 Summary:');
    console.log('   If all steps above passed, the backend is working correctly.');
    console.log('   The loading issue is likely in the frontend React Native code.');
    console.log('   Check the frontend for:');
    console.log('   - Network request handling');
    console.log('   - Response parsing');
    console.log('   - Quiz state management');
    console.log('   - Navigation after quiz start');

  } catch (error) {
    console.error('❌ Debug failed:', error.message);
    console.error('Stack:', error.stack);
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Run the debug
debugQuizFlow()
  .then(() => {
    console.log('\n🎉 Debug completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Debug failed:', error);
    process.exit(1);
  });
