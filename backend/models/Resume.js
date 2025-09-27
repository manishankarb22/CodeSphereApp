const mongoose = require('mongoose');

const resumeSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  fileData: {
    type: Buffer,
    required: true
  },
  extractedText: {
    type: String
  },
  // Analysis results
  analysis: {
    overall: {
      score: {
        type: Number,
        min: 0,
        max: 100
      },
      grade: {
        type: String,
        enum: ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D', 'F']
      },
      summary: String
    },
    sections: {
      personalInfo: {
        score: Number,
        found: Boolean,
        feedback: String,
        suggestions: [String]
      },
      summary: {
        score: Number,
        found: Boolean,
        feedback: String,
        suggestions: [String]
      },
      experience: {
        score: Number,
        found: Boolean,
        count: Number,
        feedback: String,
        suggestions: [String]
      },
      education: {
        score: Number,
        found: Boolean,
        feedback: String,
        suggestions: [String]
      },
      skills: {
        score: Number,
        found: Boolean,
        skillsFound: [String],
        feedback: String,
        suggestions: [String]
      },
      projects: {
        score: Number,
        found: Boolean,
        count: Number,
        feedback: String,
        suggestions: [String]
      },
      certifications: {
        score: Number,
        found: Boolean,
        count: Number,
        feedback: String,
        suggestions: [String]
      }
    },
    technicalAnalysis: {
      keywords: {
        score: Number,
        relevantKeywords: [String],
        missingKeywords: [String],
        keywordDensity: Number
      },
      formatting: {
        score: Number,
        issues: [String],
        strengths: [String]
      },
      length: {
        score: Number,
        wordCount: Number,
        pageCount: Number,
        feedback: String
      },
      readability: {
        score: Number,
        feedback: String
      }
    },
    recommendations: {
      immediate: [String],
      longTerm: [String],
      examples: [{
        section: String,
        before: String,
        after: String
      }]
    },
    strengths: [String],
    weaknesses: [String],
    industrySpecific: {
      targetIndustry: String,
      relevanceScore: Number,
      industryKeywords: [String],
      suggestions: [String]
    }
  },
  // Job matching analysis
  jobMatching: {
    targetRole: String,
    matchScore: Number,
    matchingSkills: [String],
    missingSkills: [String],
    recommendations: [String]
  },
  // ATS (Applicant Tracking System) analysis
  atsAnalysis: {
    score: Number,
    compatibility: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor']
    },
    issues: [String],
    improvements: [String]
  },
  analysisVersion: {
    type: String,
    default: '1.0'
  },
  analysisDate: {
    type: Date,
    default: Date.now
  },
  processingStatus: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },
  processingError: String,
  processingTime: Number, // in milliseconds
  isPublic: {
    type: Boolean,
    default: false
  },
  tags: [String],
  feedback: {
    helpful: {
      type: Boolean,
      default: null
    },
    rating: {
      type: Number,
      min: 1,
      max: 5
    },
    comments: String,
    submittedAt: Date
  },
  // OCR information for image-based resumes
  ocrInfo: {
    confidence: Number,
    imageQuality: {
      type: String,
      enum: ['excellent', 'good', 'fair', 'poor']
    },
    issues: [String],
    suggestions: [String],
    processingMethod: String
  }
}, {
  timestamps: true
});

// Indexes for better query performance
resumeSchema.index({ userId: 1, createdAt: -1 });
resumeSchema.index({ 'analysis.overall.score': -1 });
resumeSchema.index({ processingStatus: 1 });
resumeSchema.index({ analysisDate: -1 });

// Virtual for file size in KB/MB
resumeSchema.virtual('fileSizeFormatted').get(function() {
  const size = this.size;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
});

// Virtual for analysis status
resumeSchema.virtual('analysisStatus').get(function() {
  if (!this.analysis || !this.analysis.overall) return 'not_analyzed';
  if (this.processingStatus === 'failed') return 'failed';
  if (this.processingStatus === 'completed') return 'completed';
  return this.processingStatus;
});

// Method to get overall analysis summary
resumeSchema.methods.getAnalysisSummary = function() {
  if (!this.analysis || !this.analysis.overall) {
    return {
      status: 'not_analyzed',
      message: 'Resume has not been analyzed yet'
    };
  }

  const { score, grade, summary } = this.analysis.overall;
  return {
    status: 'completed',
    score,
    grade,
    summary,
    strengths: this.analysis.strengths || [],
    weaknesses: this.analysis.weaknesses || [],
    recommendationsCount: (this.analysis.recommendations?.immediate?.length || 0) + 
                         (this.analysis.recommendations?.longTerm?.length || 0)
  };
};

// Method to get section-wise scores
resumeSchema.methods.getSectionScores = function() {
  if (!this.analysis || !this.analysis.sections) {
    return {};
  }

  const sections = this.analysis.sections;
  return {
    personalInfo: sections.personalInfo?.score || 0,
    summary: sections.summary?.score || 0,
    experience: sections.experience?.score || 0,
    education: sections.education?.score || 0,
    skills: sections.skills?.score || 0,
    projects: sections.projects?.score || 0,
    certifications: sections.certifications?.score || 0
  };
};

// Method to check if analysis is stale (older than 30 days)
resumeSchema.methods.isAnalysisStale = function() {
  if (!this.analysisDate) return true;
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return this.analysisDate < thirtyDaysAgo;
};

// Static method to get user's resume analytics
resumeSchema.statics.getUserAnalytics = function(userId) {
  return this.aggregate([
    { $match: { userId: mongoose.Types.ObjectId(userId) } },
    {
      $group: {
        _id: null,
        totalResumes: { $sum: 1 },
        averageScore: { $avg: '$analysis.overall.score' },
        highestScore: { $max: '$analysis.overall.score' },
        lowestScore: { $min: '$analysis.overall.score' },
        lastAnalyzed: { $max: '$analysisDate' }
      }
    }
  ]);
};

// Ensure virtual fields are serialized
resumeSchema.set('toJSON', {
  virtuals: true,
  transform: function(doc, ret) {
    // Remove sensitive data when converting to JSON
    delete ret.fileData;
    return ret;
  }
});

resumeSchema.set('toObject', { virtuals: true });

const Resume = mongoose.model('Resume', resumeSchema);

module.exports = Resume;
