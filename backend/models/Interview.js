const mongoose = require('mongoose');

const questionSchema = new mongoose.Schema({
  id: {
    type: Number,
    required: true
  },
  topic: {
    type: String,
    required: true
  },
  type: {
    type: String,
    enum: ['mcq', 'written'],
    required: true
  },
  question: {
    type: String,
    required: true
  },
  options: {
    type: [String],
    required: function() { return this.type === 'mcq'; }
  },
  correct_answer: {
    type: String,
    required: function() { return this.type === 'mcq'; }
  },
  evaluation_criteria: {
    type: [String],
    required: function() { return this.type === 'written'; }
  },
  time_limit_sec: {
    type: Number,
    required: true
  }
});

const answerSchema = new mongoose.Schema({
  question_id: {
    type: Number,
    required: true
  },
  user_answer: {
    type: String,
    required: true
  },
  is_correct: {
    type: Boolean,
    required: function() { return this.question_type === 'mcq'; }
  },
  score: {
    type: Number,
    min: 0,
    max: 100
  },
  ai_feedback: {
    type: String
  },
  time_taken_sec: {
    type: Number,
    required: true
  }
});

const interviewSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  user_email: {
    type: String,
    required: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  session_id: {
    type: String,
    required: true,
    unique: true
  },
  topics: {
    type: [String],
    required: true
  },
  time_limit_minutes: {
    type: Number,
    required: true
  },
  mode: {
    type: String,
    enum: ['mcq', 'written', 'mixed'],
    required: true
  },
  difficulty: {
    type: String,
    enum: ['easy', 'medium', 'hard'],
    required: true
  },
  status: {
    type: String,
    enum: ['created', 'in_progress', 'completed', 'expired', 'abandoned', 'quit_midway'],
    default: 'created'
  },
  quit_reason: {
    type: String,
    enum: ['user_quit', 'network_issue', 'browser_closed', 'timeout', 'technical_error'],
    required: function() { return this.status === 'abandoned' || this.status === 'quit_midway'; }
  },
  quit_timestamp: {
    type: Date,
    required: function() { return this.status === 'abandoned' || this.status === 'quit_midway'; }
  },
  questions: [questionSchema],
  answers: [answerSchema],
  overall_score: {
    type: Number,
    min: 0,
    max: 100
  },
  time_started: {
    type: Date
  },
  time_completed: {
    type: Date
  },
  current_question_index: {
    type: Number,
    default: 0
  },
  interview_flow_stage: {
    type: String,
    enum: ['welcome', 'tech_check', 'warmup', 'core_interview', 'wrapup'],
    default: 'welcome'
  }
}, {
  timestamps: true
});

// Index for efficient querying
interviewSchema.index({ user_id: 1, createdAt: -1 });
interviewSchema.index({ session_id: 1 });
interviewSchema.index({ status: 1 });

// Virtual for total time taken
interviewSchema.virtual('total_time_taken').get(function() {
  if (this.time_started && this.time_completed) {
    return Math.floor((this.time_completed - this.time_started) / 1000); // in seconds
  }
  return 0;
});

// Method to check if interview is expired
interviewSchema.methods.isExpired = function() {
  if (!this.time_started) return false;
  
  const now = new Date();
  const expiration = new Date(this.time_started.getTime() + (this.time_limit_minutes * 60 * 1000));
  return now > expiration;
};

// Method to get remaining time
interviewSchema.methods.getRemainingTime = function() {
  if (!this.time_started || this.status === 'completed') return 0;
  
  const now = new Date();
  const expiration = new Date(this.time_started.getTime() + (this.time_limit_minutes * 60 * 1000));
  const remaining = Math.floor((expiration - now) / 1000); // in seconds
  
  return remaining > 0 ? remaining : 0;
};

module.exports = mongoose.model('Interview', interviewSchema);
