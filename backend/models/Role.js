const mongoose = require('mongoose');

const interviewRoundSchema = new mongoose.Schema({
  roundType: {
    type: String,
    required: [true, 'Round type is required'],
    enum: ['Online Test', 'Technical', 'Coding', 'TR', 'HR', 'Group Discussion', 'Presentation'],
  },
  format: {
    type: String,
    enum: ['Online', 'In-person', 'Video Call', 'Phone'],
    default: 'Online'
  },
  duration: {
    type: Number, // Duration in minutes
    required: [true, 'Duration is required'],
    min: [1, 'Duration must be at least 1 minute'],
    max: [480, 'Duration cannot exceed 8 hours']
  },
  topics: [{
    type: String,
    trim: true,
    maxlength: [100, 'Topic cannot exceed 100 characters']
  }],
  numberOfQuestions: {
    type: Number,
    default: 0,
    min: [0, 'Number of questions cannot be negative'],
    max: [200, 'Number of questions cannot exceed 200']
  },
  sampleQuestions: [{
    question: {
      type: String,
      required: [true, 'Question is required'],
      trim: true,
      maxlength: [2000, 'Question cannot exceed 2000 characters']
    },
    type: {
      type: String,
      enum: ['MCQ', 'Coding', 'Descriptive', 'Scenario-based', 'System Design'],
      default: 'Descriptive'
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium'
    }
  }],
  tips: {
    type: String,
    trim: true,
    maxlength: [1000, 'Tips cannot exceed 1000 characters']
  }
}, { _id: false });

const codingQuestionSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Question title is required'],
    trim: true,
    maxlength: [200, 'Title cannot exceed 200 characters']
  },
  description: {
    type: String,
    required: [true, 'Question description is required'],
    trim: true,
    maxlength: [5000, 'Description cannot exceed 5000 characters']
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  category: {
    type: String,
    trim: true,
    maxlength: [50, 'Category cannot exceed 50 characters']
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot exceed 30 characters']
  }],
  timeComplexity: {
    type: String,
    trim: true,
    maxlength: [50, 'Time complexity cannot exceed 50 characters']
  },
  spaceComplexity: {
    type: String,
    trim: true,
    maxlength: [50, 'Space complexity cannot exceed 50 characters']
  },
  sampleInput: {
    type: String,
    trim: true,
    maxlength: [1000, 'Sample input cannot exceed 1000 characters']
  },
  sampleOutput: {
    type: String,
    trim: true,
    maxlength: [1000, 'Sample output cannot exceed 1000 characters']
  },
  explanation: {
    type: String,
    trim: true,
    maxlength: [2000, 'Explanation cannot exceed 2000 characters']
  },
  askedYear: {
    type: Number,
    min: [2015, 'Asked year must be after 2015'],
    max: [new Date().getFullYear(), 'Asked year cannot be in the future']
  },
  frequency: {
    type: Number,
    default: 1,
    min: [1, 'Frequency must be at least 1'],
    max: [10, 'Frequency cannot exceed 10']
  }
}, { _id: false });

const hrQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: [true, 'HR question is required'],
    trim: true,
    maxlength: [500, 'Question cannot exceed 500 characters']
  },
  category: {
    type: String,
    enum: ['Personal', 'Technical', 'Behavioral', 'Situational', 'Company-specific', 'Career Goals'],
    default: 'Behavioral'
  },
  expectedAnswer: {
    type: String,
    trim: true,
    maxlength: [2000, 'Expected answer cannot exceed 2000 characters']
  },
  tips: {
    type: String,
    trim: true,
    maxlength: [1000, 'Tips cannot exceed 1000 characters']
  },
  difficulty: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard'],
    default: 'Medium'
  },
  frequency: {
    type: Number,
    default: 1,
    min: [1, 'Frequency must be at least 1'],
    max: [10, 'Frequency cannot exceed 10']
  }
}, { _id: false });

const roleSchema = new mongoose.Schema({
  companyId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: [true, 'Company ID is required']
  },
  title: {
    type: String,
    required: [true, 'Role title is required'],
    trim: true,
    maxlength: [150, 'Role title cannot exceed 150 characters']
  },
  description: {
    type: String,
    required: [true, 'Role description is required'],
    trim: true,
    maxlength: [5000, 'Role description cannot exceed 5000 characters']
  },
  location: {
    type: String,
    required: [true, 'Location is required'],
    trim: true,
    maxlength: [100, 'Location cannot exceed 100 characters']
  },
  workMode: {
    type: String,
    enum: ['On-site', 'Remote', 'Hybrid'],
    default: 'On-site'
  },
  eligibility: {
    degree: [{
      type: String,
      enum: ['B.Tech', 'B.E', 'B.Sc', 'M.Tech', 'M.E', 'M.Sc', 'MBA', 'MCA', 'BCA', 'Diploma'],
      required: true
    }],
    branches: [{
      type: String,
      trim: true,
      maxlength: [50, 'Branch cannot exceed 50 characters']
    }],
    minimumCGPA: {
      type: Number,
      min: [0, 'CGPA cannot be negative'],
      max: [10, 'CGPA cannot exceed 10']
    },
    passingYear: {
      from: {
        type: Number,
        min: [2020, 'Passing year must be after 2020']
      },
      to: {
        type: Number,
        max: [new Date().getFullYear() + 2, 'Passing year cannot exceed 2 years from now']
      }
    },
    backlogs: {
      allowed: {
        type: Boolean,
        default: true
      },
      maximum: {
        type: Number,
        default: 2,
        min: [0, 'Maximum backlogs cannot be negative']
      }
    },
    experience: {
      minimum: {
        type: Number,
        default: 0,
        min: [0, 'Minimum experience cannot be negative']
      },
      maximum: {
        type: Number,
        default: null
      }
    }
  },
  package: {
    currency: {
      type: String,
      default: 'INR'
    },
    base: {
      min: {
        type: Number,
        required: [true, 'Minimum package is required'],
        min: [0, 'Package cannot be negative']
      },
      max: {
        type: Number,
        required: [true, 'Maximum package is required'],
        min: [0, 'Package cannot be negative']
      }
    },
    ctc: {
      min: {
        type: Number,
        min: [0, 'CTC cannot be negative']
      },
      max: {
        type: Number,
        min: [0, 'CTC cannot be negative']
      }
    },
    breakdown: {
      type: String,
      trim: true,
      maxlength: [500, 'Package breakdown cannot exceed 500 characters']
    }
  },
  jobType: {
    type: String,
    enum: ['Full-time', 'Internship', 'Part-time', 'Contract'],
    default: 'Full-time'
  },
  bond: {
    exists: {
      type: Boolean,
      default: false
    },
    duration: {
      type: Number, // Duration in months
      min: [0, 'Bond duration cannot be negative']
    },
    amount: {
      type: Number,
      min: [0, 'Bond amount cannot be negative']
    }
  },
  rounds: [interviewRoundSchema],
  codingQuestions: [codingQuestionSchema],
  hrQuestions: [hrQuestionSchema],
  requiredSkills: [{
    skill: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      maxlength: [50, 'Skill name cannot exceed 50 characters']
    },
    level: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Expert'],
      default: 'Intermediate'
    },
    mandatory: {
      type: Boolean,
      default: false
    }
  }],
  portfolioRequired: {
    type: Boolean,
    default: false
  },
  projectsRequired: {
    minimum: {
      type: Number,
      default: 0,
      min: [0, 'Minimum projects cannot be negative']
    },
    types: [{
      type: String,
      trim: true,
      maxlength: [50, 'Project type cannot exceed 50 characters']
    }]
  },
  difficultyLevel: {
    type: String,
    enum: ['Easy', 'Medium', 'Hard', 'Expert'],
    default: 'Medium'
  },
  successRate: {
    type: Number,
    default: 0,
    min: [0, 'Success rate cannot be negative'],
    max: [100, 'Success rate cannot exceed 100']
  },
  tips: {
    preparation: {
      type: String,
      trim: true,
      maxlength: [2000, 'Preparation tips cannot exceed 2000 characters']
    },
    interview: {
      type: String,
      trim: true,
      maxlength: [2000, 'Interview tips cannot exceed 2000 characters']
    },
    general: {
      type: String,
      trim: true,
      maxlength: [2000, 'General tips cannot exceed 2000 characters']
    }
  },
  applicationDeadline: {
    type: Date
  },
  postedDate: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationCount: {
    type: Number,
    default: 0,
    min: [0, 'Verification count cannot be negative']
  },
  applicationsCount: {
    type: Number,
    default: 0,
    min: [0, 'Applications count cannot be negative']
  },
  hiredCount: {
    type: Number,
    default: 0,
    min: [0, 'Hired count cannot be negative']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for reviews count
roleSchema.virtual('reviewsCount', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'roleId',
  count: true
});

// Virtual for average rating
roleSchema.virtual('averageRating', {
  ref: 'Review',
  localField: '_id',
  foreignField: 'roleId',
  match: { isActive: true }
});

// Virtual for company details
roleSchema.virtual('company', {
  ref: 'Company',
  localField: 'companyId',
  foreignField: '_id',
  justOne: true
});

// Indexes for search and filtering
roleSchema.index({ title: 'text', description: 'text', 'requiredSkills.skill': 'text' });
roleSchema.index({ companyId: 1 });
roleSchema.index({ location: 1 });
roleSchema.index({ 'package.base.min': 1 });
roleSchema.index({ 'package.base.max': 1 });
roleSchema.index({ difficultyLevel: 1 });
roleSchema.index({ jobType: 1 });
roleSchema.index({ isActive: 1 });
roleSchema.index({ postedDate: -1 });
roleSchema.index({ successRate: -1 });
roleSchema.index({ reviewsCount: -1 });

// Pre-save middleware
roleSchema.pre('save', function(next) {
  if (this.title) {
    this.title = this.title.trim();
  }
  
  // Calculate success rate if hired count and applications count are available
  if (this.applicationsCount > 0) {
    this.successRate = Math.round((this.hiredCount / this.applicationsCount) * 100);
  }
  
  next();
});

// Method to check if verification badge should be shown
roleSchema.methods.shouldShowVerificationBadge = function() {
  return this.verificationCount >= 3 && this.isVerified;
};

module.exports = mongoose.model('Role', roleSchema);
