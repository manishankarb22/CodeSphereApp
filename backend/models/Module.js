const mongoose = require('mongoose');

const moduleSchema = new mongoose.Schema({
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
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
  order: {
    type: Number,
    required: true
  },
  type: {
    type: String,
    required: true,
    enum: ['intro', 'video', 'document', 'quiz', 'assignment', 'interactive']
  },
  estimatedDuration: {
    type: Number, // in minutes
    required: true
  },
  
  // Content based on type
  content: {
    // For intro modules
    introText: {
      type: String
    },
    
    // For video modules
    videos: [{
      title: String,
      url: String, // YouTube URL or file path
      duration: Number, // in seconds
      thumbnail: String,
      transcript: String,
      isRequired: {
        type: Boolean,
        default: true
      }
    }],
    
    // For document modules
    documents: [{
      title: String,
      fileUrl: String,
      fileType: {
        type: String,
        enum: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'txt', 'md']
      },
      fileSize: Number,
      isRequired: {
        type: Boolean,
        default: true
      }
    }],
    
    // For interactive content
    interactiveContent: {
      type: String, // HTML content or embed code
      allowedDomains: [String] // For iframe security
    },
    
    // Additional resources
    resources: [{
      title: String,
      url: String,
      type: {
        type: String,
        enum: ['link', 'download', 'reference']
      }
    }],
    
    // Key points/highlights
    keyPoints: [String],
    
    // Prerequisites for this module
    prerequisites: [String]
  },
  
  // Completion criteria
  completionCriteria: {
    videoWatchPercentage: {
      type: Number,
      default: 80,
      min: 0,
      max: 100
    },
    documentsToRead: {
      type: Number,
      default: 1
    },
    minimumTimeSpent: {
      type: Number,
      default: 0 // in minutes
    },
    requiresManualCompletion: {
      type: Boolean,
      default: false
    }
  },
  
  // AI Mentor configuration
  aiMentor: {
    enabled: {
      type: Boolean,
      default: true
    },
    contextSummary: String, // Summary for AI context
    suggestedQuestions: [String],
    difficulty: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner'
    }
  },
  
  status: {
    type: String,
    enum: ['draft', 'published', 'archived'],
    default: 'draft'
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
moduleSchema.index({ topicId: 1, order: 1 });
moduleSchema.index({ topicId: 1, status: 1 });
moduleSchema.index({ type: 1 });

// Virtual for progress
moduleSchema.virtual('userProgress', {
  ref: 'Progress',
  localField: '_id',
  foreignField: 'moduleId'
});

// Method to get YouTube video ID from URL
moduleSchema.methods.getYouTubeVideoId = function(url) {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
  return match ? match[1] : null;
};

// Method to calculate total duration
moduleSchema.methods.getTotalDuration = function() {
  let total = 0;
  if (this.content.videos) {
    total += this.content.videos.reduce((sum, video) => sum + (video.duration || 0), 0);
  }
  return total + (this.estimatedDuration * 60); // Convert minutes to seconds
};

module.exports = mongoose.model('Module', moduleSchema);
