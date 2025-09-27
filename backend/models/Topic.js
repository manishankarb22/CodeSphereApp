const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');

const topicSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    required: true
  },
  coverImage: {
    type: String,
    default: null
  },
  category: {
    type: String,
    required: true,
    enum: ['programming', 'design', 'business', 'science', 'mathematics', 'other', 'frontend', 'datascience', 'javascript', 'fullstack', 'algorithms', 'python']
  },
  difficulty: {
    type: String,
    required: true,
    enum: ['beginner', 'intermediate', 'advanced']
  },
  estimatedDuration: {
    type: Number, // in minutes
    required: true
  },
  prerequisites: [{
    type: String
  }],
  tags: [{
    type: String
  }],
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  // Quiz configuration
  quizSettings: {
    questionsCount: {
      type: Number,
      default: 10,
      min: 5,
      max: 50
    },
    passingScore: {
      type: Number,
      default: 70,
      min: 1,
      max: 100
    },
    timeLimit: {
      type: Number,
      default: 30 // in minutes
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
    }
  },
  // Statistics
  stats: {
    totalEnrollments: {
      type: Number,
      default: 0
    },
    completionRate: {
      type: Number,
      default: 0
    },
    averageRating: {
      type: Number,
      default: 0
    },
    totalRatings: {
      type: Number,
      default: 0
    }
  }
}, {
  timestamps: true
});

// Indexes
topicSchema.index({ title: 'text', description: 'text', tags: 'text' });
topicSchema.index({ category: 1, difficulty: 1 });
topicSchema.index({ status: 1 });
topicSchema.index({ createdAt: -1 });

// Virtual for modules
topicSchema.virtual('modules', {
  ref: 'Module',
  localField: '_id',
  foreignField: 'topicId'
});

// Virtual for progress
topicSchema.virtual('userProgress', {
  ref: 'Progress',
  localField: '_id',
  foreignField: 'topicId'
});

// Add pagination plugin
topicSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Topic', topicSchema);
