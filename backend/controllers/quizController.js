const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Topic = require('../models/Topic');
const Progress = require('../models/Progress');
const Module = require('../models/Module');
const aiQuizService = require('../services/aiQuizService');
const certificateService = require('../services/certificateService');
const { validationResult } = require('express-validator');

class QuizController {
  // Generate quiz for a topic
  async generateQuiz(req, res) {
    try {
      const { topicId } = req.params;
      const { questionsCount, difficulty, regenerate = false } = req.body;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check if user completed all modules
      const modules = await Module.find({ topicId: topic._id, status: 'published' });
      const userProgress = await Progress.find({ 
        userId: req.user._id, 
        topicId: topic._id,
        status: 'completed'
      });

      if (userProgress.length < modules.length) {
        return res.status(400).json({
          success: false,
          message: 'Complete all modules before taking the quiz',
          data: {
            completedModules: userProgress.length,
            totalModules: modules.length,
            missingModules: modules.filter(m => 
              !userProgress.some(p => p.moduleId.equals(m._id))
            ).map(m => ({ id: m._id, title: m.title }))
          }
        });
      }

      // Check if quiz already exists and regeneration is not requested
      let existingQuiz = await Quiz.findOne({ topicId: topic._id, status: { $ne: 'archived' } });
      
      if (existingQuiz && !regenerate) {
        return res.json({
          success: true,
          message: 'Quiz already exists',
          data: {
            quiz: existingQuiz,
            isExisting: true
          }
        });
      }

      // Archive existing quiz if regenerating
      if (existingQuiz && regenerate) {
        existingQuiz.status = 'archived';
        await existingQuiz.save();
      }

      // Generate new quiz using AI service
      const result = await aiQuizService.generateTopicQuiz(topicId, {
        questionsCount,
        difficulty
      });

      res.json({
        success: true,
        message: 'Quiz generated successfully',
        data: {
          quiz: result.quiz,
          generationTime: result.generationTime,
          tokensUsed: result.tokensUsed,
          isNew: true
        }
      });

    } catch (error) {
      console.error('Error generating quiz:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate quiz',
        error: error.message
      });
    }
  }

  // Get quiz details (for taking)
  async getQuiz(req, res) {
    try {
      const { topicId } = req.params;
      const userId = req.user._id;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check if user completed all modules
      const modules = await Module.find({ topicId: topic._id, status: 'published' });
      const userProgress = await Progress.find({ 
        userId, 
        topicId: topic._id,
        status: 'completed'
      });

      if (userProgress.length < modules.length) {
        return res.status(403).json({
          success: false,
          message: 'Complete all modules to access the quiz',
          data: {
            completedModules: userProgress.length,
            totalModules: modules.length
          }
        });
      }

      let quiz = await Quiz.findOne({ 
        topicId: topic._id, 
        status: { $in: ['published', 'generated'] }
      });

      // Auto-generate quiz if it doesn't exist (for instant quiz start)
      if (!quiz) {
        console.log(`Auto-generating AI quiz for topic ${topicId} on user request`);
        try {
          // Use AI quiz generation with instant response
          const result = await aiQuizService.generateTopicQuiz(topicId, {
            questionsCount: topic.quizSettings?.questionsCount || 10,
            difficulty: 'mixed'
          });
          
          quiz = result.quiz;
          console.log(`AI quiz generated successfully in ${result.generationTime}ms`);
        } catch (error) {
          console.error('AI quiz generation failed:', error.message);
          return res.status(500).json({
            success: false,
            message: 'Quiz generation failed. Please try again later.',
            error: 'Unable to generate quiz at this time'
          });
        }
      }

      // Check previous attempts
      const attempts = await QuizAttempt.find({ userId, quizId: quiz._id })
        .sort({ startedAt: -1 });

      const lastAttempt = attempts[0];
      let canRetake = true;
      let attemptsLeft = quiz.config.maxRetakes;

      if (attempts.length > 0) {
        attemptsLeft = quiz.config.maxRetakes - attempts.length;
        canRetake = quiz.config.allowRetakes && attemptsLeft > 0;
        
        // Check if user already passed
        if (lastAttempt && lastAttempt.results && lastAttempt.results.passed) {
          return res.json({
            success: true,
            message: 'Quiz already completed successfully',
            data: {
              quiz: {
                _id: quiz._id,
                title: quiz.title,
                description: quiz.description,
                config: quiz.config
              },
              alreadyPassed: true,
              lastAttempt: {
                _id: lastAttempt._id,
                percentage: lastAttempt.results.percentage,
                passed: lastAttempt.results.passed,
                completedAt: lastAttempt.completedAt
              },
              canRetake,
              attemptsLeft
            }
          });
        }
      }

      if (!canRetake) {
        return res.status(403).json({
          success: false,
          message: 'Maximum attempts reached',
          data: {
            attemptsUsed: attempts.length,
            maxRetakes: quiz.config.maxRetakes,
            lastAttempt: lastAttempt ? {
              percentage: lastAttempt.results?.percentage || 0,
              passed: lastAttempt.results?.passed || false
            } : null
          }
        });
      }

      // Return quiz questions (without correct answers)
      const safeQuestions = quiz.getRandomizedQuestions().map(q => ({
        _id: q.id, // Use _id for consistency with frontend
        questionId: q.id, // Also provide questionId for compatibility
        question: q.question,
        type: q.type || 'single_choice',
        options: q.options.map((opt, index) => {
          // Handle both string and object options
          if (typeof opt === 'string') {
            return opt; // Return as string for simple text options
          } else {
            return opt.text || opt; // Extract text or use as-is
          }
        }),
        points: q.points || 1
      }));

      res.json({
        success: true,
        data: {
          quiz: {
            _id: quiz._id,
            title: quiz.title,
            description: quiz.description,
            config: {
              ...quiz.config,
              questionsCount: safeQuestions.length
            }
          },
          questions: safeQuestions,
          previousAttempts: attempts.length,
          attemptsLeft,
          canRetake
        }
      });

    } catch (error) {
      console.error('Error getting quiz:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get quiz',
        error: error.message
      });
    }
  }

  // Start quiz attempt
  async startAttempt(req, res) {
    try {
      const { topicId } = req.params;
      const userId = req.user._id;
      const mongoose = require('mongoose');

      // Get topic information for AI generation
      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check user progress - must complete all modules first
      const modules = await Module.find({ topicId: topic._id, status: 'published' });
      const userProgress = await Progress.find({ 
        userId, 
        topicId: topic._id,
        status: 'completed'
      });

      if (userProgress.length < modules.length) {
        return res.status(403).json({
          success: false,
          message: 'Complete all modules to access the quiz',
          data: {
            completedModules: userProgress.length,
            totalModules: modules.length
          }
        });
      }

      // Check for existing attempts to determine limits
      const attemptCount = await QuizAttempt.countDocuments({ 
        userId, 
        topicId: new mongoose.Types.ObjectId(topicId)
      });
      
      // Set reasonable limits for testing and production
      const maxRetakes = topic.quizSettings?.maxRetakes || 10; // Increased for testing
      
      console.log(`📊 Attempt check: User ${userId} has ${attemptCount} attempts, max allowed: ${maxRetakes}`);
      
      if (attemptCount >= maxRetakes) {
        console.log(`🚫 User ${userId} exceeded attempt limit: ${attemptCount}/${maxRetakes}`);
        return res.status(403).json({
          success: false,
          message: `Maximum attempts reached. You have used ${attemptCount} out of ${maxRetakes} allowed attempts.`,
          data: {
            attemptsUsed: attemptCount,
            maxRetakes,
            canReset: true, // Allow reset for testing
            resetMessage: 'Contact support to reset your attempts or try a different topic.'
          }
        });
      }

      // Check for incomplete attempts
      const incompleteAttempt = await QuizAttempt.findOne({
        userId,
        topicId: new mongoose.Types.ObjectId(topicId),
        status: { $in: ['started', 'in_progress'] }
      });

      if (incompleteAttempt) {
        // For resumed attempts, return the existing questions
        const formattedQuestions = incompleteAttempt.questions.map(q => ({
          _id: q.questionId,
          questionId: q.questionId,
          question: q.question,
          type: 'single_choice',
          options: q.options.map((opt, index) => {
            if (typeof opt === 'string') {
              return opt;
            } else if (opt.text) {
              return opt.text;
            } else {
              return opt;
            }
          }),
          points: q.points || 1
        }));
        
        return res.json({
          success: true,
          message: 'Resuming existing attempt',
          data: {
            attemptId: incompleteAttempt._id,
            questions: formattedQuestions,
            timeLimit: incompleteAttempt.timeLimit,
            attempt: {
              _id: incompleteAttempt._id,
              attemptNumber: incompleteAttempt.attemptNumber,
              startedAt: incompleteAttempt.startedAt,
              status: incompleteAttempt.status,
              questions: formattedQuestions
            },
            isExisting: true
          }
        });
      }

      // 🚀 GENERATE FRESH AI QUESTIONS FOR EACH NEW ATTEMPT
      console.log(`🤖 Generating fresh AI questions for attempt ${attemptCount + 1} on topic: ${topic.title}`);
      
      let aiQuestions;
      try {
        // Generate unique questions using AI for this specific attempt
        const result = await aiQuizService.generateTopicQuiz(topicId, {
          questionsCount: topic.quizSettings?.questionsCount || 10,
          difficulty: 'mixed',
          attemptNumber: attemptCount + 1, // Pass attempt number for variation
          userId: userId.toString(), // Pass user ID for personalization
          variationSeed: Date.now() // Add timestamp for uniqueness
        });
        
        if (!result.success || !result.quiz || !result.quiz.questions) {
          throw new Error('Failed to generate AI questions');
        }
        
        aiQuestions = result.quiz.questions;
        console.log(`✅ Generated ${aiQuestions.length} fresh AI questions in ${result.generationTime}ms`);
        
      } catch (aiError) {
        console.error('❌ AI question generation failed:', aiError.message);
        
        // Fallback: Generate questions using fallback method
        console.log('🔄 Using fallback question generation...');
        try {
          const fallbackResult = await aiQuizService.generateFallbackQuiz(
            topic.quizSettings?.questionsCount || 10
          );
          aiQuestions = fallbackResult.content.questions;
          console.log(`⚠️ Using ${aiQuestions.length} fallback questions`);
        } catch (fallbackError) {
          console.error('❌ Fallback generation also failed:', fallbackError.message);
          return res.status(500).json({
            success: false,
            message: 'Unable to generate quiz questions at this time. Please try again later.',
            error: 'Question generation service temporarily unavailable'
          });
        }
      }

      // Convert AI questions to the format expected by QuizAttempt
      const questions = aiQuestions.map((q, index) => ({
        id: q.id || `q_${Date.now()}_${index}`,
        question: q.question,
        options: q.options.map(opt => ({
          id: opt.id || `opt_${index}_${Math.random().toString(36).substr(2, 9)}`,
          text: opt.text || opt,
          isCorrect: opt.isCorrect || false
        })),
        correctAnswer: q.correctAnswer || q.options.find(opt => opt.isCorrect)?.text || q.options[0]?.text,
        explanation: q.explanation || 'AI-generated explanation',
        points: q.points || 1,
        difficulty: q.difficulty || 'medium',
        type: q.type || 'single_choice'
      }));
      
      // Create QuizAttempt with AI-generated questions (no static quiz needed)
      const attempt = new QuizAttempt({
        userId,
        topicId: new mongoose.Types.ObjectId(topicId),
        quizId: null, // No static quiz - questions are generated per attempt
        attemptNumber: attemptCount + 1,
        questions: questions.map(q => ({
          questionId: q.id,
          question: q.question,
          options: q.options.map(opt => ({
            id: opt.id,
            text: opt.text
          })),
          correctAnswer: q.correctAnswer,
          points: q.points,
          explanation: q.explanation // Add explanation to stored questions
        })),
        timeLimit: topic.quizSettings?.timeLimit || 45, // Default 45 minutes
        passingScore: topic.quizSettings?.passingScore || 70, // Default 70%
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        deviceInfo: {
          device: req.body.deviceInfo?.device || '',
          browser: req.body.deviceInfo?.browser || '',
          os: req.body.deviceInfo?.os || '',
          platform: req.body.deviceInfo?.platform || '',
          version: req.body.deviceInfo?.version || ''
        }
      });
      
      console.log(`📝 Created quiz attempt with passing score: ${attempt.passingScore}%`);
      console.log(`🎯 Questions generated with correct answers:`);
      questions.forEach((q, i) => {
        console.log(`   Q${i+1}: "${q.correctAnswer}"`);
      });

      await attempt.save();

      // Return attempt with properly formatted questions for the frontend
      const formattedQuestions = attempt.questions.map(q => ({
        _id: q.questionId,
        questionId: q.questionId,
        question: q.question,
        type: 'single_choice',
        options: q.options.map((opt, index) => {
          // Handle both string and object options
          if (typeof opt === 'string') {
            return opt;
          } else if (opt.text) {
            return opt.text;
          } else {
            return opt;
          }
        }),
        points: q.points || 1
      }));

      res.status(201).json({
        success: true,
        message: 'Quiz attempt started',
        data: {
          attemptId: attempt._id,
          questions: formattedQuestions,
          timeLimit: attempt.timeLimit,
          attempt: {
            _id: attempt._id,
            attemptNumber: attempt.attemptNumber,
            startedAt: attempt.startedAt,
            status: attempt.status
          },
          isNew: true
        }
      });

    } catch (error) {
      console.error('Error starting quiz attempt:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start quiz attempt',
        error: error.message
      });
    }
  }

  // Submit answer to a question
  async submitAnswer(req, res) {
    try {
      const { attemptId } = req.params;
      const { questionId, optionIndex, timeSpent = 0 } = req.body;
      const userId = req.user._id;

      const attempt = await QuizAttempt.findOne({ _id: attemptId, userId });
      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      if (attempt.status === 'submitted' || attempt.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Attempt already submitted'
        });
      }

      // Find the question in the attempt
      const question = attempt.questions.find(q => q.questionId === questionId);
      if (!question) {
        return res.status(400).json({
          success: false,
          message: 'Question not found in this attempt'
        });
      }

      // Validate option index
      if (typeof optionIndex !== 'number' || optionIndex < 0 || optionIndex >= question.options.length) {
        return res.status(400).json({
          success: false,
          message: 'Invalid option index'
        });
      }

      // Get the selected option text
      const selectedOption = question.options[optionIndex];
      const answerText = selectedOption?.text || selectedOption;

      // Add/update answer with option index
      await attempt.addAnswer(questionId, optionIndex, timeSpent);

      res.json({
        success: true,
        message: 'Answer submitted successfully',
        data: {
          questionId,
          selectedOption: optionIndex,
          answerText,
          answeredQuestions: attempt.answers.length,
          totalQuestions: attempt.questions.length,
          timeSpent: attempt.timeSpent
        }
      });

    } catch (error) {
      console.error('Error submitting answer:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit answer',
        error: error.message
      });
    }
  }

  // Submit entire quiz attempt
  async submitAttempt(req, res) {
    try {
      const { attemptId } = req.params;
      const { answers } = req.body; // Get answers from request body
      const userId = req.user._id;

      console.log(`📤 Submitting quiz attempt ${attemptId} with ${answers?.length || 0} answers`);

      let attempt = await QuizAttempt.findOne({ _id: attemptId, userId })
        .populate('quizId');

      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      if (attempt.status === 'submitted' || attempt.status === 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Attempt already submitted'
        });
      }

      // Process answers if provided in the request
      if (answers && Array.isArray(answers)) {
        console.log(`💾 Processing ${answers.length} answers from bulk submission`);
        
        for (const answer of answers) {
          if (answer.questionId && typeof answer.selectedOption === 'number') {
            console.log(`📝 Adding answer: Q=${answer.questionId}, Option=${answer.selectedOption}`);
            await attempt.addAnswer(answer.questionId, answer.selectedOption, answer.timeSpent || 0);
          }
        }
        
        // Reload the attempt to get the updated answers (instead of reload() which doesn't exist)
        attempt = await QuizAttempt.findById(attempt._id);
        console.log(`✅ Total answers after processing: ${attempt.answers.length}`);
      }

      // Submit and calculate results
      await attempt.submit();

      // Skip quiz statistics update since we don't have a static quiz
      // Each attempt has its own dynamically generated questions

      // Complete the attempt
      await attempt.complete();

      // Generate certificate if passed
      let certificate = null;
      if (attempt.results.passed) {
        try {
          const certificateResult = await certificateService.generateCertificate({
            userId,
            topicId: attempt.topicId,
            quizAttemptId: attempt._id,
            finalScore: attempt.results.percentage,
            timeSpent: attempt.timeSpent
          });
          
          if (certificateResult.success) {
            certificate = certificateResult.certificate;
          }
        } catch (certError) {
          console.error('Certificate generation failed:', certError);
          // Don't fail the quiz submission if certificate generation fails
        }
      }

      // Get topic for config defaults
      const topic = await Topic.findById(attempt.topicId);
      const showCorrectAnswers = topic?.quizSettings?.showCorrectAnswers !== false;
      
      // Prepare results (show correct answers based on topic settings)
      let results = {
        ...attempt.results,
        breakdown: attempt.results.breakdown.map(item => ({
          ...item,
          showCorrectAnswer: showCorrectAnswers,
          correctAnswer: showCorrectAnswers ? item.correctAnswer : undefined,
          explanation: showCorrectAnswers ? item.explanation : undefined
        }))
      };

      const maxRetakes = topic?.quizSettings?.maxRetakes || 3;
      const canRetake = (attempt.attemptNumber < maxRetakes);

      res.json({
        success: true,
        message: 'Quiz submitted successfully',
        data: {
          attempt: {
            _id: attempt._id,
            status: attempt.status,
            submittedAt: attempt.submittedAt,
            completedAt: attempt.completedAt,
            timeSpent: attempt.timeSpent
          },
          results,
          certificate: certificate ? {
            _id: certificate._id,
            certificateId: certificate.certificateId,
            downloadUrl: `/api/certificates/${certificate._id}/download`
          } : null,
          canRetake,
          attemptsLeft: maxRetakes - attempt.attemptNumber,
          nextAttemptIn: attempt.results.passed ? null : '24 hours' // Example cooldown
        }
      });

    } catch (error) {
      console.error('Error submitting quiz attempt:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit quiz attempt',
        error: error.message
      });
    }
  }

  // Get quiz attempt results
  async getAttemptResults(req, res) {
    try {
      const { attemptId } = req.params;
      const userId = req.user._id;

      const attempt = await QuizAttempt.findOne({ _id: attemptId, userId })
        .populate('topicId', 'title');

      if (!attempt) {
        return res.status(404).json({
          success: false,
          message: 'Attempt not found'
        });
      }

      if (attempt.status !== 'completed') {
        return res.status(400).json({
          success: false,
          message: 'Attempt not completed yet'
        });
      }

      // Get certificate if exists
      const Certificate = require('../models/Certificate');
      const certificate = await Certificate.findOne({ 
        userId, 
        quizAttemptId: attempt._id 
      });

      // Handle AI-generated quizzes (quizId is null) vs static quizzes
      let quizInfo, showCorrectAnswers;
      if (attempt.quizId) {
        // Static quiz - populate and use its config
        await attempt.populate('quizId', 'title config');
        quizInfo = {
          title: attempt.quizId.title,
          config: attempt.quizId.config
        };
        showCorrectAnswers = attempt.quizId.config.showCorrectAnswers;
      } else {
        // AI-generated quiz - use topic settings and create virtual quiz info
        const topic = await Topic.findById(attempt.topicId);
        quizInfo = {
          title: `${topic?.title || 'Unknown Topic'} Quiz`,
          config: {
            passingScore: attempt.passingScore || 70,
            timeLimit: attempt.timeLimit,
            showCorrectAnswers: topic?.quizSettings?.showCorrectAnswers !== false,
            questionsCount: attempt.questions.length
          }
        };
        showCorrectAnswers = topic?.quizSettings?.showCorrectAnswers !== false;
      }

      // Prepare detailed results
      const results = {
        attempt: {
          _id: attempt._id,
          attemptNumber: attempt.attemptNumber,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          completedAt: attempt.completedAt,
          timeSpent: attempt.timeSpent,
          timeLimit: attempt.timeLimit
        },
        quiz: quizInfo,
        topic: {
          title: attempt.topicId.title
        },
        results: {
          ...attempt.results,
          breakdown: attempt.results.breakdown.map(item => ({
            ...item,
            showCorrectAnswer: showCorrectAnswers,
            correctAnswer: showCorrectAnswers ? item.correctAnswer : undefined,
            explanation: showCorrectAnswers ? item.explanation : undefined
          }))
        },
        certificate: certificate ? {
          _id: certificate._id,
          certificateId: certificate.certificateId,
          issuedAt: certificate.issuedAt,
          downloadUrl: `/api/certificates/${certificate._id}/download`,
          verifyUrl: certificate.publicVerificationUrl
        } : null
      };

      res.json({
        success: true,
        data: results
      });

    } catch (error) {
      console.error('Error getting attempt results:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get attempt results',
        error: error.message
      });
    }
  }

  // Get user's quiz history for a topic
  async getQuizHistory(req, res) {
    try {
      const { topicId } = req.params;
      const userId = req.user._id;

      const attempts = await QuizAttempt.find({ userId, topicId })
        .populate('quizId', 'title config')
        .sort({ startedAt: -1 });

      const history = attempts.map(attempt => ({
        _id: attempt._id,
        attemptNumber: attempt.attemptNumber,
        status: attempt.status,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt,
        completedAt: attempt.completedAt,
        timeSpent: attempt.timeSpent,
        results: attempt.results ? {
          percentage: attempt.results.percentage,
          passed: attempt.results.passed,
          correctAnswers: attempt.results.correctAnswers,
          totalQuestions: attempt.results.totalQuestions
        } : null,
        quiz: {
          title: attempt.quizId?.title,
          passingScore: attempt.quizId?.config?.passingScore
        }
      }));

      const stats = {
        totalAttempts: history.length,
        passedAttempts: history.filter(h => h.results?.passed).length,
        bestScore: history.reduce((max, h) => 
          Math.max(max, h.results?.percentage || 0), 0),
        averageScore: history.length > 0 ? 
          history.reduce((sum, h) => sum + (h.results?.percentage || 0), 0) / history.length : 0,
        totalTimeSpent: history.reduce((sum, h) => sum + (h.timeSpent || 0), 0)
      };

      res.json({
        success: true,
        data: {
          history,
          stats
        }
      });

    } catch (error) {
      console.error('Error getting quiz history:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get quiz history',
        error: error.message
      });
    }
  }

  // Admin: Get quiz analytics
  async getQuizAnalytics(req, res) {
    try {
      const { quizId } = req.params;

      const quiz = await Quiz.findById(quizId).populate('topicId', 'title');
      if (!quiz) {
        return res.status(404).json({
          success: false,
          message: 'Quiz not found'
        });
      }

      // Get detailed statistics
      const attempts = await QuizAttempt.find({ quizId })
        .populate('userId', 'name email');

      const analytics = {
        quiz: {
          _id: quiz._id,
          title: quiz.title,
          topic: quiz.topicId.title,
          createdAt: quiz.createdAt,
          status: quiz.status
        },
        overall: {
          totalAttempts: attempts.length,
          uniqueUsers: new Set(attempts.map(a => a.userId._id.toString())).size,
          averageScore: quiz.stats.averageScore,
          passRate: quiz.stats.passRate,
          averageTimeSpent: quiz.stats.averageTimeSpent
        },
        questions: quiz.stats.questionStats.map(qs => {
          const question = quiz.questions.find(q => q.id === qs.questionId);
          return {
            questionId: qs.questionId,
            question: question?.question,
            difficulty: question?.difficulty,
            correctRate: qs.totalAnswers > 0 ? 
              Math.round((qs.correctAnswers / qs.totalAnswers) * 100) : 0,
            totalAnswers: qs.totalAnswers,
            correctAnswers: qs.correctAnswers,
            averageTimeSpent: qs.averageTimeSpent
          };
        }).sort((a, b) => a.correctRate - b.correctRate), // Sort by difficulty
        recentAttempts: attempts
          .filter(a => a.status === 'completed')
          .sort((a, b) => b.completedAt - a.completedAt)
          .slice(0, 10)
          .map(attempt => ({
            user: {
              name: attempt.userId.name,
              email: attempt.userId.email
            },
            attemptNumber: attempt.attemptNumber,
            percentage: attempt.results.percentage,
            passed: attempt.results.passed,
            timeSpent: attempt.timeSpent,
            completedAt: attempt.completedAt
          }))
      };

      res.json({
        success: true,
        data: analytics
      });

    } catch (error) {
      console.error('Error getting quiz analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get quiz analytics',
        error: error.message
      });
    }
  }

  // Admin: Regenerate specific questions
  async regenerateQuestions(req, res) {
    try {
      const { quizId } = req.params;
      const { questionIds } = req.body;

      if (!questionIds || !Array.isArray(questionIds) || questionIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Question IDs are required'
        });
      }

      const result = await aiQuizService.regenerateQuestions(quizId, questionIds);

      res.json({
        success: true,
        message: 'Questions regenerated successfully',
        data: {
          quiz: result.quiz,
          regeneratedCount: result.regeneratedQuestions
        }
      });

    } catch (error) {
      console.error('Error regenerating questions:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to regenerate questions',
        error: error.message
      });
    }
  }

  // Admin: Validate quiz quality
  async validateQuiz(req, res) {
    try {
      const { quizId } = req.params;

      const validation = await aiQuizService.validateQuiz(quizId);

      res.json({
        success: true,
        data: validation
      });

    } catch (error) {
      console.error('Error validating quiz:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to validate quiz',
        error: error.message
      });
    }
  }

}

module.exports = new QuizController();
