const mongoose = require('mongoose');

const QuizSchema = new mongoose.Schema({
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true,
    index: true
  },
  
  title: {
    type: String,
    required: true,
    trim: true
  },
  
  description: {
    type: String,
    required: true
  },
  
  questions: [{
    id: {
      type: String,
      required: true,
      unique: true
    },
    question: {
      type: String,
      required: true
    },
    options: [{
      type: String,
      required: true
    }],
    correctAnswer: {
      type: Number, // Index of correct option (0-3)
      required: true,
      min: 0,
      max: 3
    },
    explanation: {
      type: String,
      required: true
    },
    difficulty: {
      type: String,
      enum: ['easy', 'medium', 'hard'],
      default: 'medium'
    },
    points: {
      type: Number,
      default: 10
    }
  }],
  
  settings: {
    questionsCount: {
      type: Number,
      default: 10
    },
    timeLimit: {
      type: Number, // in minutes
      default: 30
    },
    passingScore: {
      type: Number, // percentage
      default: 70
    },
    shuffleQuestions: {
      type: Boolean,
      default: true
    },
    shuffleOptions: {
      type: Boolean,
      default: true
    },
    showResults: {
      type: Boolean,
      default: true
    },
    showCorrectAnswers: {
      type: Boolean,
      default: true
    },
    allowRetake: {
      type: Boolean,
      default: true
    },
    maxRetakes: {
      type: Number,
      default: 3
    }
  },
  
  stats: {
    totalAttempts: {
      type: Number,
      default: 0
    },
    totalPassed: {
      type: Number,
      default: 0
    },
    averageScore: {
      type: Number,
      default: 0
    },
    averageTime: {
      type: Number, // in seconds
      default: 0
    }
  },
  
  generatedBy: {
    type: String,
    enum: ['ai', 'manual', 'fallback'],
    default: 'ai'
  },
  
  status: {
    type: String,
    enum: ['draft', 'active', 'archived'],
    default: 'active'
  },
  
  metadata: {
    version: {
      type: String,
      default: '1.0'
    },
    aiModel: String,
    generationTime: Number,
    lastUpdated: Date
  }
}, {
  timestamps: true
});

// Indexes
QuizSchema.index({ topicId: 1, status: 1 });
QuizSchema.index({ createdAt: -1 });

// Methods
QuizSchema.methods.getShuffledQuestions = function() {
  let questions = [...this.questions];
  
  if (this.settings.shuffleQuestions) {
    for (let i = questions.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [questions[i], questions[j]] = [questions[j], questions[i]];
    }
  }
  
  if (this.settings.shuffleOptions) {
    questions = questions.map(q => {
      const correctOption = q.options[q.correctAnswer];
      const shuffledOptions = [...q.options];
      
      for (let i = shuffledOptions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffledOptions[i], shuffledOptions[j]] = [shuffledOptions[j], shuffledOptions[i]];
      }
      
      const newCorrectIndex = shuffledOptions.indexOf(correctOption);
      
      return {
        ...q.toObject ? q.toObject() : q,
        options: shuffledOptions,
        correctAnswer: newCorrectIndex
      };
    });
  }
  
  return questions.slice(0, this.settings.questionsCount);
};

QuizSchema.methods.updateStats = function(score, timeTaken) {
  this.stats.totalAttempts++;
  
  if (score >= this.settings.passingScore) {
    this.stats.totalPassed++;
  }
  
  // Update average score
  const currentTotal = this.stats.averageScore * (this.stats.totalAttempts - 1);
  this.stats.averageScore = (currentTotal + score) / this.stats.totalAttempts;
  
  // Update average time
  const currentTimeTotal = this.stats.averageTime * (this.stats.totalAttempts - 1);
  this.stats.averageTime = (currentTimeTotal + timeTaken) / this.stats.totalAttempts;
  
  return this.save();
};

module.exports = mongoose.model('QuizNew', QuizSchema);
