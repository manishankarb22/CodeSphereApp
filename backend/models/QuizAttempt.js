const mongoose = require('mongoose');

const quizAttemptSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
  },
  quizId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Quiz',
    required: false // Made optional for AI-generated per-attempt quizzes
  },
  
  // Attempt details
  attemptNumber: {
    type: Number,
    required: true,
    min: 1
  },
  
  status: {
    type: String,
    enum: ['started', 'in_progress', 'submitted', 'completed', 'abandoned'],
    default: 'started'
  },
  
  // Questions presented to user (snapshot at attempt time)
  questions: [{
    questionId: String,
    question: String,
    options: [{
      id: String,
      text: String
    }],
    correctAnswer: String,
    explanation: String, // Add explanation field
    points: {
      type: Number,
      default: 1
    }
  }],
  
  // User's answers
  answers: [{
    questionId: {
      type: String,
      required: true
    },
    answer: mongoose.Schema.Types.Mixed, // Store option index (number) or text (string)
    answeredAt: {
      type: Date,
      default: Date.now
    },
    timeSpent: {
      type: Number,
      default: 0 // in seconds
    },
    isCorrect: Boolean,
    earnedPoints: {
      type: Number,
      default: 0
    }
  }],
  
  // Time tracking
  startedAt: {
    type: Date,
    default: Date.now
  },
  submittedAt: Date,
  completedAt: Date,
  timeLimit: Number, // in minutes
  timeSpent: {
    type: Number,
    default: 0 // total time in seconds
  },
  
  // Results
  results: {
    totalQuestions: Number,
    answeredQuestions: Number,
    correctAnswers: Number,
    incorrectAnswers: Number,
    skippedQuestions: Number,
    totalPoints: Number,
    earnedPoints: Number,
    percentage: Number,
    passed: Boolean,
    passingScore: Number,
    
    // Detailed breakdown
    breakdown: [{
      questionId: String,
      question: String,
      userAnswer: String,
      correctAnswer: String,
      isCorrect: Boolean,
      points: Number,
      earnedPoints: Number,
      explanation: String,
      timeSpent: Number
    }]
  },
  
  // Metadata
  ipAddress: String,
  userAgent: String,
  deviceInfo: {
    device: String,
    browser: String,
    os: String,
    platform: String,
    version: String
  },
  
  // Proctoring data (if implemented)
  proctoring: {
    tabSwitches: {
      type: Number,
      default: 0
    },
    suspiciousActivity: [{
      type: String,
      timestamp: Date,
      description: String
    }],
    windowFocusLost: {
      type: Number,
      default: 0
    }
  },
  
  // Review and feedback
  review: {
    reviewed: {
      type: Boolean,
      default: false
    },
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    flagged: {
      type: Boolean,
      default: false
    },
    flagReason: String,
    notes: String
  },
  
  // User feedback
  feedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    difficulty: {
      type: String,
      enum: ['too_easy', 'just_right', 'too_hard']
    },
    comments: String,
    reportedIssues: [{
      questionId: String,
      issue: {
        type: String,
        enum: ['unclear_question', 'wrong_answer', 'typo', 'other']
      },
      description: String
    }]
  }
}, {
  timestamps: true
});

// Compound indexes
quizAttemptSchema.index({ userId: 1, topicId: 1, quizId: 1 });
quizAttemptSchema.index({ userId: 1, status: 1 });
quizAttemptSchema.index({ quizId: 1, status: 1 });
quizAttemptSchema.index({ topicId: 1, 'results.passed': 1 });
quizAttemptSchema.index({ startedAt: -1 });

// Virtual for duration
quizAttemptSchema.virtual('duration').get(function() {
  if (this.submittedAt && this.startedAt) {
    return Math.round((this.submittedAt - this.startedAt) / 1000); // in seconds
  }
  return this.timeSpent || 0;
});

// Method to calculate results
quizAttemptSchema.methods.calculateResults = function() {
  const totalQuestions = this.questions.length;
  const answeredQuestions = this.answers.length;
  const skippedQuestions = totalQuestions - answeredQuestions;
  
  let correctAnswers = 0;
  let earnedPoints = 0;
  const totalPoints = this.questions.reduce((sum, q) => sum + (q.points || 1), 0);
  
  console.log(`📊 Calculating results for ${totalQuestions} questions, ${answeredQuestions} answered`);
  
  const breakdown = this.questions.map(question => {
    const userAnswer = this.answers.find(a => a.questionId === question.questionId);
    
    // Check if answer is correct by comparing option index to correct answer
    let isCorrect = false;
    let selectedAnswerText = null;
    
    if (userAnswer && typeof userAnswer.answer === 'number') {
      // userAnswer.answer is an option index
      const selectedOption = question.options[userAnswer.answer];
      
      // Handle both object and string options properly
      if (typeof selectedOption === 'object' && selectedOption.text) {
        selectedAnswerText = selectedOption.text;
      } else if (typeof selectedOption === 'string') {
        selectedAnswerText = selectedOption;
      } else {
        selectedAnswerText = selectedOption;
      }
      
      // Compare selected option text with correct answer (case-insensitive and trimmed)
      const normalizedSelected = (selectedAnswerText || '').toString().trim().toLowerCase();
      const normalizedCorrect = (question.correctAnswer || '').toString().trim().toLowerCase();
      
      isCorrect = normalizedSelected === normalizedCorrect;
      
      console.log(`🔍 Question ${question.questionId}:`);
      console.log(`   Selected: "${selectedAnswerText}" (normalized: "${normalizedSelected}")`);
      console.log(`   Correct: "${question.correctAnswer}" (normalized: "${normalizedCorrect}")`);
      console.log(`   Match: ${isCorrect}`);
    }
    
    const points = question.points || 1;
    const earnedQuestionPoints = isCorrect ? points : 0;
    
    if (isCorrect) {
      correctAnswers++;
    }
    earnedPoints += earnedQuestionPoints;
    
    return {
      questionId: question.questionId,
      question: question.question,
      userAnswer: selectedAnswerText,
      userAnswerIndex: userAnswer ? userAnswer.answer : null,
      correctAnswer: question.correctAnswer,
      isCorrect,
      points,
      earnedPoints: earnedQuestionPoints,
      explanation: question.explanation || '',
      timeSpent: userAnswer ? userAnswer.timeSpent : 0
    };
  });
  
  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passingScore = this.passingScore || 70;
  const passed = percentage >= passingScore;
  
  console.log(`📈 Quiz Results: ${correctAnswers}/${totalQuestions} correct (${percentage}%), passed: ${passed}`);
  
  this.results = {
    totalQuestions,
    answeredQuestions,
    correctAnswers,
    incorrectAnswers: answeredQuestions - correctAnswers,
    skippedQuestions,
    totalPoints,
    earnedPoints,
    percentage,
    passed,
    passingScore,
    breakdown
  };
  
  // Update individual answer results
  this.answers.forEach(answer => {
    const question = this.questions.find(q => q.questionId === answer.questionId);
    if (question && typeof answer.answer === 'number') {
      const selectedOption = question.options[answer.answer];
      let selectedText;
      
      if (typeof selectedOption === 'object' && selectedOption.text) {
        selectedText = selectedOption.text;
      } else if (typeof selectedOption === 'string') {
        selectedText = selectedOption;
      } else {
        selectedText = selectedOption;
      }
      
      const normalizedSelected = (selectedText || '').toString().trim().toLowerCase();
      const normalizedCorrect = (question.correctAnswer || '').toString().trim().toLowerCase();
      
      answer.isCorrect = normalizedSelected === normalizedCorrect;
      answer.earnedPoints = answer.isCorrect ? (question.points || 1) : 0;
    }
  });
  
  return this.results;
};

// Method to submit attempt
quizAttemptSchema.methods.submit = function() {
  this.status = 'submitted';
  this.submittedAt = new Date();
  this.timeSpent = Math.round((this.submittedAt - this.startedAt) / 1000);
  
  // Calculate results
  this.calculateResults();
  
  return this.save();
};

// Method to complete attempt (after results processing)
quizAttemptSchema.methods.complete = function() {
  this.status = 'completed';
  this.completedAt = new Date();
  return this.save();
};

// Method to add answer
quizAttemptSchema.methods.addAnswer = function(questionId, optionIndex, timeSpent = 0) {
  console.log(`💾 Adding answer: QuestionID=${questionId}, OptionIndex=${optionIndex}, TimeSpent=${timeSpent}`);
  
  const existingAnswerIndex = this.answers.findIndex(a => a.questionId === questionId);
  
  const answerData = {
    questionId,
    answer: optionIndex, // Store the option index
    answeredAt: new Date(),
    timeSpent
  };
  
  if (existingAnswerIndex >= 0) {
    // Update existing answer
    console.log(`🔄 Updating existing answer at index ${existingAnswerIndex}`);
    this.answers[existingAnswerIndex] = {
      ...this.answers[existingAnswerIndex].toObject(),
      ...answerData,
      timeSpent: this.answers[existingAnswerIndex].timeSpent + timeSpent
    };
  } else {
    // Add new answer
    console.log(`➕ Adding new answer`);
    this.answers.push(answerData);
  }
  
  // Update status to in_progress
  if (this.status === 'started') {
    this.status = 'in_progress';
  }
  
  console.log(`📊 Total answers now: ${this.answers.length}`);
  
  return this.save();
};

// Static method to get user's attempt history for a topic
quizAttemptSchema.statics.getUserTopicHistory = function(userId, topicId) {
  return this.find({ userId, topicId })
    .populate('quizId', 'title config')
    .sort({ startedAt: -1 });
};

// Static method to get quiz statistics
quizAttemptSchema.statics.getQuizStats = function(quizId) {
  return this.aggregate([
    { $match: { quizId: mongoose.Types.ObjectId(quizId), status: 'completed' } },
    {
      $group: {
        _id: null,
        totalAttempts: { $sum: 1 },
        averageScore: { $avg: '$results.percentage' },
        passRate: {
          $avg: {
            $cond: ['$results.passed', 1, 0]
          }
        },
        averageTimeSpent: { $avg: '$timeSpent' }
      }
    }
  ]);
};

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
