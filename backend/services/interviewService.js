const Interview = require('../models/Interview');
const User = require('../models/User');
const nvidiaService = require('./nvidiaService');
const emailService = require('./emailService');
const { v4: uuidv4 } = require('uuid');

class InterviewService {
  constructor() {
    this.timeCalculations = {
      30: { questions: 12, timePerMcq: 90, timePerWritten: 180 },
      45: { questions: 18, timePerMcq: 120, timePerWritten: 240 },
      60: { questions: 24, timePerMcq: 150, timePerWritten: 300 }
    };
  }

  async createInterview(userId, preferences) {
    try {
      const { topics, time_limit_minutes, mode, difficulty } = preferences;
      
      // Validate inputs
      this.validatePreferences(preferences);
      
      // Get user information for email
      const user = await User.findById(userId).select('email');
      if (!user) {
        throw new Error('User not found');
      }
      
      // Calculate question distribution
      const timeConfig = this.timeCalculations[time_limit_minutes];
      if (!timeConfig) {
        throw new Error('Invalid time limit. Supported: 30, 45, 60 minutes');
      }
      
      // Generate session ID
      const sessionId = uuidv4();
      
      console.log(`📜 Creating interview for user: ${user.email}, session: ${sessionId}`);
      
      // Create interview record
      const interview = new Interview({
        user_id: userId,
        user_email: user.email,
        session_id: sessionId,
        topics,
        time_limit_minutes,
        mode,
        difficulty,
        status: 'created',
        questions: [], // Will be populated by AI
        answers: []
      });
      
      await interview.save();
      
      // Generate questions using AI
      const questions = await this.generateQuestionsForInterview(
        interview._id,
        topics,
        difficulty,
        mode,
        timeConfig
      );
      
      // Update interview with questions
      interview.questions = questions;
      await interview.save();
      
      // Send interview created email notification
      try {
        await emailService.sendInterviewCreatedNotification(
          user.email,
          sessionId,
          topics,
          difficulty,
          time_limit_minutes
        );
        console.log('✉️ Interview created email sent successfully');
      } catch (emailError) {
        console.error('❌ Failed to send interview created email:', emailError.message);
        // Don't fail the interview creation if email fails
      }
      
      return this.formatInterviewResponse(interview);
      
    } catch (error) {
      console.error('Error creating interview:', error.message);
      throw error;
    }
  }

  async generateQuestionsForInterview(interviewId, topics, difficulty, mode, timeConfig) {
    try {
      let questions = [];
      
      if (mode === 'mixed') {
        // Generate mixed questions
        const mcqCount = Math.ceil(timeConfig.questions * 0.6); // 60% MCQ
        const writtenCount = timeConfig.questions - mcqCount; // 40% Written
        
        const mcqQuestions = await nvidiaService.generateQuestions(
          topics,
          difficulty,
          'mcq',
          mcqCount,
          timeConfig.timePerMcq
        );
        
        const writtenQuestions = await nvidiaService.generateQuestions(
          topics,
          difficulty,
          'written',
          writtenCount,
          timeConfig.timePerWritten
        );
        
        // Interleave questions (MCQ, Written, MCQ, Written...)
        questions = this.interleaveQuestions(mcqQuestions, writtenQuestions);
        
      } else {
        // Generate single mode questions
        const timePerQuestion = mode === 'mcq' ? timeConfig.timePerMcq : timeConfig.timePerWritten;
        
        console.log(`📋 Generating ${timeConfig.questions} questions in ${mode} mode for topics: ${topics.join(', ')}`);
        
        questions = await nvidiaService.generateQuestions(
          topics,
          difficulty,
          mode,
          timeConfig.questions,
          timePerQuestion
        );
        
        // Validate that all questions match the requested mode
        const invalidQuestions = questions.filter(q => q.type !== mode);
        if (invalidQuestions.length > 0) {
          console.warn(`⚠️ Found ${invalidQuestions.length} questions with wrong type. Expected: ${mode}`);
          // Filter out invalid questions and log them
          questions = questions.filter(q => q.type === mode);
          console.log(`✅ Filtered to ${questions.length} valid ${mode} questions`);
          
          // If we don't have enough questions after filtering, regenerate
          if (questions.length < timeConfig.questions) {
            console.log(`🔄 Regenerating questions due to insufficient ${mode} questions`);
            questions = await nvidiaService.generateQuestions(
              topics,
              difficulty,
              mode,
              timeConfig.questions,
              timePerQuestion
            );
          }
        }
      }
      
      // Re-index questions to ensure sequential IDs
      questions.forEach((q, index) => {
        q.id = index + 1;
      });
      
      return questions;
      
    } catch (error) {
      console.error('Error generating questions for interview:', error.message);
      throw new Error('Failed to generate interview questions');
    }
  }

  interleaveQuestions(mcqQuestions, writtenQuestions) {
    const result = [];
    let mcqIndex = 0;
    let writtenIndex = 0;
    
    for (let i = 0; i < mcqQuestions.length + writtenQuestions.length; i++) {
      if (i % 2 === 0 && mcqIndex < mcqQuestions.length) {
        result.push(mcqQuestions[mcqIndex++]);
      } else if (writtenIndex < writtenQuestions.length) {
        result.push(writtenQuestions[writtenIndex++]);
      } else if (mcqIndex < mcqQuestions.length) {
        result.push(mcqQuestions[mcqIndex++]);
      }
    }
    
    return result;
  }

  async startInterview(sessionId) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      if (interview.status !== 'created') {
        throw new Error('Interview already started or completed');
      }
      
      // Start the interview
      interview.status = 'in_progress';
      interview.time_started = new Date();
      interview.interview_flow_stage = 'welcome';
      
      await interview.save();
      
      return {
        sessionId: interview.session_id,
        status: interview.status,
        stage: interview.interview_flow_stage,
        timeStarted: interview.time_started,
        totalQuestions: interview.questions.length,
        remainingTime: interview.getRemainingTime(),
        welcomeMessage: this.getWelcomeMessage(interview)
      };
      
    } catch (error) {
      console.error('Error starting interview:', error.message);
      throw error;
    }
  }

  getWelcomeMessage(interview) {
    return {
      title: 'Welcome to Your AI Interview',
      message: `Hi! Welcome to your technical interview session. You have ${interview.time_limit_minutes} minutes to complete ${interview.questions.length} questions covering ${interview.topics.join(', ')}.`,
      instructions: [
        'Read each question carefully before answering',
        'Manage your time wisely - you can see the time limit for each question',
        'For multiple choice questions, select the best answer',
        'For written questions, provide detailed explanations',
        'You can navigate between questions, but the timer continues',
        'Click "Start Interview" when you\'re ready to begin'
      ],
      interviewDetails: {
        topics: interview.topics,
        difficulty: interview.difficulty,
        mode: interview.mode,
        timeLimit: interview.time_limit_minutes,
        totalQuestions: interview.questions.length
      }
    };
  }

  async proceedToNextStage(sessionId, currentStage) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      const stageFlow = ['welcome', 'tech_check', 'warmup', 'core_interview', 'wrapup'];
      const currentIndex = stageFlow.indexOf(currentStage);
      
      if (currentIndex === -1 || currentIndex >= stageFlow.length - 1) {
        throw new Error('Invalid stage transition');
      }
      
      const nextStage = stageFlow[currentIndex + 1];
      interview.interview_flow_stage = nextStage;
      
      await interview.save();
      
      // Return stage-specific content
      return this.getStageContent(interview, nextStage);
      
    } catch (error) {
      console.error('Error proceeding to next stage:', error.message);
      throw error;
    }
  }

  getStageContent(interview, stage) {
    switch (stage) {
      case 'tech_check':
        return {
          stage: 'tech_check',
          title: 'Technical Environment Check',
          message: 'Let\'s make sure everything is working properly.',
          checks: [
            { item: 'Camera', status: 'checking', required: false },
            { item: 'Microphone', status: 'checking', required: false },
            { item: 'Screen sharing', status: 'checking', required: false },
            { item: 'Internet connection', status: 'checking', required: true }
          ],
          instructions: 'Please ensure your technical setup is working. Click continue when ready.'
        };
      
      case 'warmup':
        return {
          stage: 'warmup',
          title: 'Warm-up Questions',
          message: 'Let\'s start with some simple questions to get comfortable.',
          warmupQuestions: [], // Will be populated by AI if needed
          instructions: 'These questions help us understand your background. Take your time to answer.'
        };
      
      case 'core_interview':
        return {
          stage: 'core_interview',
          title: 'Technical Interview',
          message: 'Now let\'s begin the main interview questions.',
          totalQuestions: interview.questions.length,
          currentQuestion: 1,
          timeRemaining: interview.getRemainingTime(),
          instructions: 'Answer each question to the best of your ability. Good luck!'
        };
      
      case 'wrapup':
        return {
          stage: 'wrapup',
          title: 'Interview Complete',
          message: 'Congratulations! You have completed the interview.',
          summary: {
            totalQuestions: interview.questions.length,
            answeredQuestions: interview.answers.length,
            timeUsed: interview.total_time_taken,
            timeLimit: interview.time_limit_minutes * 60
          },
          nextSteps: 'Your responses are being evaluated. You will receive feedback shortly.'
        };
      
      default:
        return {
          stage: stage,
          title: 'Interview Session',
          message: 'Continue with your interview.'
        };
    }
  }

  async getQuestion(sessionId, questionId) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      if (interview.status !== 'in_progress') {
        throw new Error('Interview is not in progress');
      }
      
      if (interview.isExpired()) {
        interview.status = 'expired';
        await interview.save();
        throw new Error('Interview time has expired');
      }
      
      const question = interview.questions.find(q => q.id === questionId);
      
      if (!question) {
        throw new Error('Question not found');
      }
      
      return {
        question,
        questionNumber: questionId,
        totalQuestions: interview.questions.length,
        timeRemaining: interview.getRemainingTime(),
        interview: {
          sessionId: interview.session_id,
          stage: interview.interview_flow_stage
        }
      };
      
    } catch (error) {
      console.error('Error getting question:', error.message);
      throw error;
    }
  }

  async submitAnswer(sessionId, questionId, answer, timeSpent) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      if (interview.status !== 'in_progress') {
        throw new Error('Interview is not in progress');
      }
      
      const question = interview.questions.find(q => q.id === questionId);
      
      if (!question) {
        throw new Error('Question not found');
      }
      
      // Check if answer already exists
      const existingAnswerIndex = interview.answers.findIndex(a => a.question_id === questionId);
      
      let score = 0;
      let isCorrect = false;
      let aiFeedback = '';
      
      if (question.type === 'mcq') {
        // MCQ questions: Simple correct/incorrect validation
        isCorrect = answer.trim().toLowerCase() === question.correct_answer.trim().toLowerCase();
        score = isCorrect ? 100 : 0;
        
        // Provide brief feedback for MCQ
        aiFeedback = isCorrect 
          ? 'Correct answer!' 
          : `Incorrect. The correct answer was: ${question.correct_answer}`;
      } else {
        // Written questions: Use AI evaluation only for these
        try {
          const evaluation = await nvidiaService.evaluateWrittenAnswer(
            question.question,
            answer,
            question.evaluation_criteria
          );
          score = Math.max(0, Math.min(100, evaluation.score || 0)); // Ensure score is between 0-100
          aiFeedback = evaluation.feedback || 'Answer evaluated.';
        } catch (aiError) {
          console.error('AI evaluation failed:', aiError.message);
          // Much more strict fallback scoring for written questions
          const wordCount = answer.trim().split(/\s+/).length;
          const answerLower = answer.trim().toLowerCase();
          
          // Check for completely inadequate answers
          const poorAnswers = ['good', 'bad', 'yes', 'no', 'ok', 'fine', 'nice', 'cool', 'great', 'awesome', 'terrible', 'wrong', 'right', 'correct', 'incorrect', 'maybe', 'perhaps', 'probably', 'i think', 'dont know', 'no idea', 'not sure'];
          const isPoorAnswer = poorAnswers.some(poorAnswer => answerLower === poorAnswer || answerLower.includes(poorAnswer) && answerLower.length < poorAnswer.length + 5);
          
          if (isPoorAnswer || wordCount === 1) {
            score = 0;
            aiFeedback = 'Answer is completely inadequate. Please provide a detailed technical explanation.';
          } else if (wordCount < 5) {
            score = 5;
            aiFeedback = 'Answer is far too brief. Technical questions require comprehensive explanations.';
          } else if (wordCount < 15) {
            score = 15;
            aiFeedback = 'Answer is too brief and lacks technical depth. Please provide more detailed explanations.';
          } else if (wordCount < 30) {
            score = 35;
            aiFeedback = 'Answer needs more detail and technical specificity.';
          } else {
            score = 60;
            aiFeedback = 'Answer has adequate length. AI evaluation currently unavailable - manual review may be needed.';
          }
        }
      }
      
      const answerData = {
        question_id: questionId,
        user_answer: answer,
        is_correct: isCorrect,
        score,
        ai_feedback: aiFeedback,
        time_taken_sec: timeSpent
      };
      
      if (existingAnswerIndex !== -1) {
        // Update existing answer
        interview.answers[existingAnswerIndex] = answerData;
      } else {
        // Add new answer
        interview.answers.push(answerData);
      }
      
      await interview.save();
      
      return {
        submitted: true,
        score,
        isCorrect,
        feedback: aiFeedback,
        remainingTime: interview.getRemainingTime()
      };
      
    } catch (error) {
      console.error('Error submitting answer:', error.message);
      throw error;
    }
  }

  async completeInterview(sessionId) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      if (interview.status === 'completed') {
        return this.getInterviewResults(sessionId);
      }
      
      // Calculate overall score
      const totalScore = interview.answers.reduce((sum, answer) => sum + (answer.score || 0), 0);
      const averageScore = interview.answers.length > 0 ? Math.round(totalScore / interview.answers.length) : 0;
      const totalTimeSpent = interview.total_time_taken;
      
      // Update interview status
      interview.status = 'completed';
      interview.time_completed = new Date();
      interview.overall_score = averageScore;
      interview.interview_flow_stage = 'wrapup';
      
      await interview.save();
      
      // Send interview completion email
      try {
        await emailService.sendInterviewCompletedNotification(
          interview.user_email,
          sessionId,
          averageScore,
          interview.questions.length,
          totalTimeSpent
        );
        console.log('✅ Interview completed email sent successfully');
      } catch (emailError) {
        console.error('❌ Failed to send interview completed email:', emailError.message);
      }
      
      return this.getInterviewResults(sessionId);
      
    } catch (error) {
      console.error('Error completing interview:', error.message);
      throw error;
    }
  }

  async getInterviewResults(sessionId) {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      const results = {
        sessionId: interview.session_id,
        status: interview.status,
        overallScore: interview.overall_score,
        totalQuestions: interview.questions.length,
        answeredQuestions: interview.answers.length,
        timeLimit: interview.time_limit_minutes,
        timeUsed: interview.total_time_taken,
        topics: interview.topics,
        difficulty: interview.difficulty,
        mode: interview.mode,
        createdAt: interview.createdAt,
        completedAt: interview.time_completed,
        detailedResults: interview.answers.map(answer => {
          const question = interview.questions.find(q => q.id === answer.question_id);
          return {
            questionId: answer.question_id,
            question: question ? question.question : 'Question not found',
            topic: question ? question.topic : 'Unknown',
            type: question ? question.type : 'Unknown',
            userAnswer: answer.user_answer,
            score: answer.score,
            isCorrect: answer.is_correct,
            feedback: answer.ai_feedback,
            timeSpent: answer.time_taken_sec
          };
        })
      };
      
      return results;
      
    } catch (error) {
      console.error('Error getting interview results:', error.message);
      throw error;
    }
  }

  validatePreferences(preferences) {
    const { topics, time_limit_minutes, mode, difficulty } = preferences;
    
    if (!topics || !Array.isArray(topics) || topics.length === 0) {
      throw new Error('Topics are required and must be an array');
    }
    
    if (!time_limit_minutes || ![30, 45, 60].includes(time_limit_minutes)) {
      throw new Error('Time limit must be 30, 45, or 60 minutes');
    }
    
    if (!mode || !['mcq', 'written', 'mixed'].includes(mode)) {
      throw new Error('Mode must be mcq, written, or mixed');
    }
    
    if (!difficulty || !['easy', 'medium', 'hard'].includes(difficulty)) {
      throw new Error('Difficulty must be easy, medium, or hard');
    }
  }

  // Mark interview as abandoned/quit
  async abandonInterview(sessionId, reason = 'user_quit') {
    try {
      const interview = await Interview.findOne({ session_id: sessionId });
      
      if (!interview) {
        throw new Error('Interview not found');
      }
      
      // Only allow abandoning in-progress interviews
      if (interview.status !== 'in_progress' && interview.status !== 'created') {
        throw new Error('Cannot abandon an interview that is not in progress');
      }
      
      const answeredQuestions = interview.answers.length;
      const totalQuestions = interview.questions.length;
      
      // Update interview status
      const isPartiallyCompleted = answeredQuestions > 0;
      interview.status = isPartiallyCompleted ? 'quit_midway' : 'abandoned';
      interview.quit_reason = reason;
      interview.quit_timestamp = new Date();
      
      await interview.save();
      
      // Send abandonment email notification
      try {
        await emailService.sendInterviewAbandonedNotification(
          interview.user_email,
          sessionId,
          reason,
          answeredQuestions,
          totalQuestions
        );
        console.log('📧 Interview abandoned email sent successfully');
      } catch (emailError) {
        console.error('❌ Failed to send interview abandoned email:', emailError.message);
      }
      
      return {
        sessionId: interview.session_id,
        status: interview.status,
        reason: reason,
        progress: {
          answeredQuestions,
          totalQuestions,
          completionPercentage: Math.round((answeredQuestions / totalQuestions) * 100)
        },
        message: isPartiallyCompleted ? 
          'Interview session ended. Your progress has been saved.' :
          'Interview session was cancelled before any questions were answered.'
      };
      
    } catch (error) {
      console.error('Error abandoning interview:', error.message);
      throw error;
    }
  }
  
  // Get user's interview history with status details
  async getUserInterviewHistory(userId, options = {}) {
    try {
      const { page = 1, limit = 10, status, includeAbandoned = true } = options;
      
      const query = { user_id: userId };
      
      if (status) {
        query.status = status;
      } else if (!includeAbandoned) {
        query.status = { $nin: ['abandoned', 'quit_midway'] };
      }
      
      const interviews = await Interview.find(query)
        .select('-questions -answers.user_answer -answers.ai_feedback') // Exclude detailed content for list view
        .sort({ createdAt: -1 })
        .limit(limit * 1)
        .skip((page - 1) * limit);
      
      const total = await Interview.countDocuments(query);
      
      const interviewHistory = interviews.map(interview => {
        const isAbandoned = ['abandoned', 'quit_midway'].includes(interview.status);
        
        // Ensure questions and answers arrays exist with proper fallbacks
        const questions = interview.questions || [];
        const answers = interview.answers || [];
        
        const totalQuestions = questions.length;
        const answeredQuestions = answers.length;
        const completionRate = totalQuestions > 0 ? 
          Math.round((answeredQuestions / totalQuestions) * 100) : 0;
        
        return {
          sessionId: interview.session_id,
          topics: interview.topics || [],
          difficulty: interview.difficulty,
          mode: interview.mode,
          status: interview.status,
          timeLimit: interview.time_limit_minutes,
          totalQuestions,
          answeredQuestions,
          completionRate,
          overallScore: interview.overall_score,
          createdAt: interview.createdAt,
          startedAt: interview.time_started,
          completedAt: interview.time_completed,
          isAbandoned,
          abandonmentDetails: isAbandoned ? {
            reason: interview.quit_reason,
            timestamp: interview.quit_timestamp,
            questionsAnswered: answeredQuestions
          } : null
        };
      });
      
      return {
        interviews: interviewHistory,
        pagination: {
          current: parseInt(page),
          pages: Math.ceil(total / limit),
          total: total,
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1
        },
        summary: {
          total,
          completed: interviews.filter(i => i.status === 'completed').length,
          abandoned: interviews.filter(i => ['abandoned', 'quit_midway'].includes(i.status)).length,
          inProgress: interviews.filter(i => i.status === 'in_progress').length
        }
      };
      
    } catch (error) {
      console.error('Error getting user interview history:', error.message);
      throw error;
    }
  }

  formatInterviewResponse(interview) {
    return {
      sessionId: interview.session_id,
      status: interview.status,
      interview: {
        topics: interview.topics,
        time_limit_minutes: interview.time_limit_minutes,
        mode: interview.mode,
        difficulty: interview.difficulty,
        questions: interview.questions
      },
      createdAt: interview.createdAt
    };
  }
}

module.exports = new InterviewService();
