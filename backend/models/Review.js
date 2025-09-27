const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  roleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Role',
    required: [true, 'Role ID is required']
  },
  submittedByEmail: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    validate: {
      validator: function(v) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
      },
      message: 'Please enter a valid email address'
    }
  },
  submittedByName: {
    type: String,
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5'],
    validate: {
      validator: function(v) {
        return Number.isInteger(v) || v % 0.5 === 0; // Allow integers and half ratings
      },
      message: 'Rating must be an integer or half value (e.g., 1, 1.5, 2, etc.)'
    }
  },
  reviewText: {
    type: String,
    required: [true, 'Review text is required'],
    trim: true,
    minlength: [10, 'Review must be at least 10 characters long'],
    maxlength: [2000, 'Review cannot exceed 2000 characters']
  },
  batch: {
    type: String,
    trim: true,
    maxlength: [20, 'Batch cannot exceed 20 characters']
  },
  passingYear: {
    type: Number,
    min: [2020, 'Passing year must be after 2020'],
    max: [new Date().getFullYear() + 2, 'Passing year cannot exceed 2 years from now']
  },
  branch: {
    type: String,
    trim: true,
    maxlength: [100, 'Branch cannot exceed 100 characters']
  },
  college: {
    type: String,
    trim: true,
    maxlength: [200, 'College cannot exceed 200 characters']
  },
  interviewExperience: {
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard', 'Expert'],
      required: [true, 'Difficulty is required']
    },
    overallExperience: {
      type: String,
      enum: ['Excellent', 'Good', 'Average', 'Poor', 'Terrible'],
      required: [true, 'Overall experience is required']
    },
    interviewerBehavior: {
      type: String,
      enum: ['Very Friendly', 'Friendly', 'Neutral', 'Formal', 'Intimidating'],
      default: 'Neutral'
    },
    processClarity: {
      type: String,
      enum: ['Very Clear', 'Clear', 'Somewhat Clear', 'Confusing', 'Very Confusing'],
      default: 'Clear'
    }
  },
  result: {
    status: {
      type: String,
      enum: ['Selected', 'Rejected', 'Waiting', 'Withdrawn', 'Not Disclosed'],
      required: [true, 'Result status is required']
    },
    finalRound: {
      type: String,
      enum: ['Online Test', 'Technical', 'Coding', 'TR', 'HR', 'Group Discussion', 'Presentation'],
      required: function() {
        return this.result.status === 'Rejected';
      }
    },
    offerDetails: {
      package: {
        type: Number,
        min: [0, 'Package cannot be negative']
      },
      location: {
        type: String,
        trim: true,
        maxlength: [100, 'Location cannot exceed 100 characters']
      },
      joiningDate: {
        type: Date
      }
    }
  },
  preparationDetails: {
    preparationTime: {
      type: Number, // in weeks
      min: [0, 'Preparation time cannot be negative'],
      max: [52, 'Preparation time cannot exceed 52 weeks']
    },
    resourcesUsed: [{
      type: String,
      trim: true,
      maxlength: [100, 'Resource cannot exceed 100 characters']
    }],
    tips: {
      type: String,
      trim: true,
      maxlength: [1000, 'Tips cannot exceed 1000 characters']
    }
  },
  verification: {
    isVerified: {
      type: Boolean,
      default: false
    },
    verifiedBy: {
      type: String,
      trim: true
    },
    verificationDate: {
      type: Date
    },
    verificationDocuments: [{
      type: String, // URLs to uploaded documents
      trim: true
    }]
  },
  helpfulVotes: {
    count: {
      type: Number,
      default: 0,
      min: [0, 'Helpful votes cannot be negative']
    },
    voters: [{
      email: {
        type: String,
        trim: true,
        lowercase: true
      },
      votedAt: {
        type: Date,
        default: Date.now
      }
    }]
  },
  reports: [{
    reportedBy: {
      type: String,
      trim: true,
      lowercase: true,
      required: [true, 'Reporter email is required']
    },
    reason: {
      type: String,
      enum: ['Spam', 'Inappropriate Content', 'False Information', 'Offensive Language', 'Other'],
      required: [true, 'Report reason is required']
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Report description cannot exceed 500 characters']
    },
    reportedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['Pending', 'Reviewed', 'Action Taken', 'Dismissed'],
      default: 'Pending'
    }
  }],
  isActive: {
    type: Boolean,
    default: true
  },
  isFlagged: {
    type: Boolean,
    default: false
  },
  moderationNotes: {
    type: String,
    trim: true,
    maxlength: [500, 'Moderation notes cannot exceed 500 characters']
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for role details
reviewSchema.virtual('role', {
  ref: 'Role',
  localField: 'roleId',
  foreignField: '_id',
  justOne: true
});

// Virtual for helpful percentage
reviewSchema.virtual('helpfulPercentage').get(function() {
  if (this.helpfulVotes.count === 0) return 0;
  // This is a simplified calculation. In practice, you'd track total views/interactions
  return Math.min(100, (this.helpfulVotes.count / 5) * 100);
});

// Indexes for efficient querying
reviewSchema.index({ roleId: 1 });
reviewSchema.index({ submittedByEmail: 1 });
reviewSchema.index({ rating: -1 });
reviewSchema.index({ createdAt: -1 });
reviewSchema.index({ 'helpfulVotes.count': -1 });
reviewSchema.index({ isActive: 1 });
reviewSchema.index({ isFlagged: 1 });
reviewSchema.index({ 'verification.isVerified': 1 });
reviewSchema.index({ 'result.status': 1 });

// Compound indexes for common queries
reviewSchema.index({ roleId: 1, isActive: 1, rating: -1 });
reviewSchema.index({ roleId: 1, createdAt: -1 });
reviewSchema.index({ submittedByEmail: 1, createdAt: -1 });

// Pre-save middleware
reviewSchema.pre('save', function(next) {
  // Clean and validate review text
  if (this.reviewText) {
    this.reviewText = this.reviewText.trim();
  }
  
  // Auto-flag reviews with too many reports
  if (this.reports && this.reports.length >= 3) {
    this.isFlagged = true;
  }
  
  next();
});

// Method to check if user can vote on this review
reviewSchema.methods.canUserVote = function(userEmail) {
  if (!userEmail || userEmail === this.submittedByEmail) {
    return false;
  }
  
  return !this.helpfulVotes.voters.some(voter => 
    voter.email === userEmail.toLowerCase().trim()
  );
};

// Method to add helpful vote
reviewSchema.methods.addHelpfulVote = function(userEmail) {
  if (!this.canUserVote(userEmail)) {
    throw new Error('User cannot vote on this review');
  }
  
  this.helpfulVotes.voters.push({
    email: userEmail.toLowerCase().trim(),
    votedAt: new Date()
  });
  this.helpfulVotes.count += 1;
  
  return this.save();
};

// Method to remove helpful vote
reviewSchema.methods.removeHelpfulVote = function(userEmail) {
  const userEmailLower = userEmail.toLowerCase().trim();
  const voterIndex = this.helpfulVotes.voters.findIndex(
    voter => voter.email === userEmailLower
  );
  
  if (voterIndex === -1) {
    throw new Error('User has not voted on this review');
  }
  
  this.helpfulVotes.voters.splice(voterIndex, 1);
  this.helpfulVotes.count = Math.max(0, this.helpfulVotes.count - 1);
  
  return this.save();
};

// Method to add report
reviewSchema.methods.addReport = function(reportData) {
  this.reports.push(reportData);
  
  // Auto-flag if too many reports
  if (this.reports.length >= 3) {
    this.isFlagged = true;
  }
  
  return this.save();
};

// Static method to get review statistics for a role
reviewSchema.statics.getRoleStats = async function(roleId) {
  try {
    // Ensure roleId is a valid ObjectId
    if (!mongoose.Types.ObjectId.isValid(roleId)) {
      return {
        totalReviews: 0,
        averageRating: 0,
        ratingDistribution: [],
        difficultyDistribution: [],
        resultDistribution: []
      };
    }
    
    const stats = await this.aggregate([
      {
        $match: { 
          roleId: new mongoose.Types.ObjectId(roleId), 
          isActive: true 
        }
      },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating'
          },
          difficultyDistribution: {
            $push: '$interviewExperience.difficulty'
          },
          resultDistribution: {
            $push: '$result.status'
          }
        }
      }
    ]);
    
    return stats[0] || {
      totalReviews: 0,
      averageRating: 0,
      ratingDistribution: [],
      difficultyDistribution: [],
      resultDistribution: []
    };
  } catch (error) {
    console.error('Error in getRoleStats:', error);
    return {
      totalReviews: 0,
      averageRating: 0,
      ratingDistribution: [],
      difficultyDistribution: [],
      resultDistribution: []
    };
  }
}

module.exports = mongoose.model('Review', reviewSchema);
