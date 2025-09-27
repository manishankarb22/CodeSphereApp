const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  
  // Quiz configuration
  config: {
    questionsCount: {
      type: Number,
      required: true,
      min: 5,
      max: 50
    },
    timeLimit: {
      type: Number,
      required: true // in minutes
    },
    passingScore: {
      type: Number,
      required: true,
      min: 1,
      max: 100,
      default: 70 // Default 70% passing score
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard', 'mixed'],
      default: 'medium'
    },
    randomizeQuestions: {
      type: Boolean,
      default: true
    },
    randomizeOptions: {
      type: Boolean,
      default: true
    },
    allowRetakes: {
      type: Boolean,
      default: true
    },
    maxRetakes: {
      type: Number,
      default: 3
    },
    showCorrectAnswers: {
      type: Boolean,
      default: true
    },
    showScoreImmediately: {
      type: Boolean,
      default: true
    }
  },
  
  // Questions array
  questions: [{
    id: {
      type: String,
      required: true
    },
    question: {
      type: String,
      required: true
    },
    type: {
      type: String,
      enum: ['multiple_choice', 'single_choice', 'true_false'],
      default: 'single_choice'
    },
    options: [{
      id: String,
      text: String,
      isCorrect: Boolean
    }],
    correctAnswer: {
      type: String,
      required: true
    },
    explanation: String,
    points: {
      type: Number,
      default: 1
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    tags: [String],
    // AI generation metadata
    generatedFrom: {
      moduleId: mongoose.Schema.Types.ObjectId,
      content: String,
      aiModel: String,
      prompt: String
    }
  }],
  
  // AI Generation metadata
  aiGeneration: {
    model: {
      type: String,
      default: 'qwen/qwen3-coder-480b-a35b-instruct' // NVIDIA NIM model
    },
    prompt: String,
    generatedAt: {
      type: Date,
      default: Date.now
    },
    generationTime: Number, // in milliseconds
    tokensUsed: Number,
    cost: Number, // in USD
    version: {
      type: String,
      default: '2.0'
    },
    // NVIDIA NIM specific fields
    nvidiaApiKey: String, // Encrypted API key reference
    temperature: {
      type: Number,
      default: 0.7
    },
    topP: {
      type: Number,
      default: 0.8
    },
    maxTokens: {
      type: Number,
      default: 4096
    }
  },
  
  status: {
    type: String,
    enum: ['generating', 'generated', 'reviewed', 'published', 'archived'],
    default: 'generating'
  },
  
  // Quality metrics
  quality: {
    reviewScore: {
      type: Number,
      min: 1,
      max: 5
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reviewedAt: Date,
    reviewComments: String,
    isApproved: {
      type: Boolean,
      default: false
    }
  },
  
  // Statistics
  stats: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    passRate: {
      type: Number,
      default: 0
    },
    averageTimeSpent: {
      type: Number,
      default: 0
    },
    questionStats: [{
      questionId: String,
      correctAnswers: {
        type: Number,
        default: 0
      },
      totalAnswers: {
        type: Number,
        default: 0
      },
      averageTimeSpent: {
        type: Number,
        default: 0
      }
    }]
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
quizSchema.index({ topicId: 1 });
quizSchema.index({ status: 1 });
quizSchema.index({ 'aiGeneration.generatedAt': -1 });
quizSchema.index({ 'quality.isApproved': 1 });

// Virtual for total points
quizSchema.virtual('totalPoints').get(function() {
  return this.questions.reduce((sum, q) => sum + (q.points || 1), 0);
});

// Method to get random questions
quizSchema.methods.getRandomizedQuestions = function(limit = null) {
  let questions = [...this.questions];
  
  if (this.config.randomizeQuestions) {
    // Fisher-Yates shuffle
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
  }
  
  if (limit && limit < questions.length) {
    questions = questions.slice(0, limit);
  }
  
  // Randomize options if configured
  if (this.config.randomizeOptions) {
    questions = questions.map(q => ({
      ...q.toObject(),
      options: this.shuffleArray([...q.options])
    }));
  }
  
  return questions;
};

quizSchema.methods.shuffleArray = function(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Method to calculate score
quizSchema.methods.calculateScore = function(answers) {
  let correctAnswers = 0;
  let totalPoints = 0;
  let earnedPoints = 0;
  
  const results = this.questions.map(question => {
    totalPoints += question.points || 1;
    const userAnswer = answers.find(a => a.questionId === question.id);
    const isCorrect = userAnswer && userAnswer.answer === question.correctAnswer;
    
    if (isCorrect) {
      correctAnswers++;
      earnedPoints += question.points || 1;
    }
    
    return {
      questionId: question.id,
      question: question.question,
      userAnswer: userAnswer ? userAnswer.answer : null,
      correctAnswer: question.correctAnswer,
      isCorrect,
      points: question.points || 1,
      earnedPoints: isCorrect ? (question.points || 1) : 0,
      explanation: question.explanation
    };
  });
  
  const percentage = totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0;
  const passed = percentage >= this.config.passingScore;
  
  return {
    results,
    summary: {
      totalQuestions: this.questions.length,
      correctAnswers,
      incorrectAnswers: this.questions.length - correctAnswers,
      totalPoints,
      earnedPoints,
      percentage,
      passed,
      passingScore: this.config.passingScore
    }
  };
};

// Method to update statistics
quizSchema.methods.updateStats = function(attemptData) {
  this.stats.totalAttempts += 1;
  
  // Update average score
  const currentAvg = this.stats.averageScore || 0;
  const newAvg = ((currentAvg * (this.stats.totalAttempts - 1)) + attemptData.percentage) / this.stats.totalAttempts;
  this.stats.averageScore = Math.round(newAvg * 100) / 100;
  
  // Update pass rate
  if (attemptData.passed) {
    const currentPassRate = this.stats.passRate || 0;
    const passCount = Math.round((currentPassRate / 100) * (this.stats.totalAttempts - 1)) + 1;
    this.stats.passRate = Math.round((passCount / this.stats.totalAttempts) * 100);
  }
  
  // Update average time spent
  if (attemptData.timeSpent) {
    const currentAvgTime = this.stats.averageTimeSpent || 0;
    const newAvgTime = ((currentAvgTime * (this.stats.totalAttempts - 1)) + attemptData.timeSpent) / this.stats.totalAttempts;
    this.stats.averageTimeSpent = Math.round(newAvgTime);
  }
  
  // Update question statistics
  attemptData.answers.forEach(answer => {
    const questionStat = this.stats.questionStats.find(qs => qs.questionId === answer.questionId);
    if (questionStat) {
      questionStat.totalAnswers += 1;
      if (answer.isCorrect) {
        questionStat.correctAnswers += 1;
      }
    } else {
      this.stats.questionStats.push({
        questionId: answer.questionId,
        correctAnswers: answer.isCorrect ? 1 : 0,
        totalAnswers: 1,
        averageTimeSpent: 0
      });
    }
  });
  
  return this.save();
};

module.exports = mongoose.model('Quiz', quizSchema);
