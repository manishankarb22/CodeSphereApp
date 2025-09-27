const mongoose = require('mongoose');

const progressSchema = new mongoose.Schema({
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
  moduleId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Module',
    required: true
  },
  
  // Progress tracking
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  
  // Video progress
  videoProgress: [{
    videoUrl: String,
    watchedDuration: {
      type: Number,
      default: 0 // in seconds
    },
    totalDuration: {
      type: Number,
      default: 0 // in seconds
    },
    watchPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },
    completedAt: Date
  }],
  
  // Document progress
  documentProgress: [{
    documentUrl: String,
    opened: {
      type: Boolean,
      default: false
    },
    timeSpent: {
      type: Number,
      default: 0 // in seconds
    },
    downloadedAt: Date,
    openedAt: Date
  }],
  
  // Time tracking
  timeSpent: {
    type: Number,
    default: 0 // total time spent in seconds
  },
  
  // Session tracking
  sessions: [{
    startedAt: {
      type: Date,
      default: Date.now
    },
    endedAt: Date,
    duration: Number // in seconds
  }],
  
  // Completion tracking
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  
  startedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: Date,
  
  // Last activity
  lastAccessedAt: {
    type: Date,
    default: Date.now
  },
  
  // AI Mentor interactions
  aiMentorInteractions: [{
    question: String,
    response: String,
    timestamp: {
      type: Date,
      default: Date.now
    },
    helpful: Boolean
  }],
  
  // Notes and bookmarks
  notes: {
    type: String,
    default: ''
  },
  bookmarks: [{
    timestamp: Number, // For video bookmarks
    note: String,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true
});

// Compound indexes
progressSchema.index({ userId: 1, topicId: 1, moduleId: 1 }, { unique: true });
progressSchema.index({ userId: 1, topicId: 1 });
progressSchema.index({ userId: 1, status: 1 });
progressSchema.index({ topicId: 1, status: 1 });
progressSchema.index({ lastAccessedAt: -1 });

// Methods
progressSchema.methods.updateVideoProgress = function(videoUrl, watchedDuration, totalDuration) {
  const videoIndex = this.videoProgress.findIndex(v => v.videoUrl === videoUrl);
  const watchPercentage = totalDuration > 0 ? Math.min(100, (watchedDuration / totalDuration) * 100) : 0;
  
  const videoProgressData = {
    videoUrl,
    watchedDuration,
    totalDuration,
    watchPercentage,
    completedAt: watchPercentage >= 80 ? new Date() : null
  };
  
  if (videoIndex >= 0) {
    this.videoProgress[videoIndex] = videoProgressData;
  } else {
    this.videoProgress.push(videoProgressData);
  }
  
  this.lastAccessedAt = new Date();
  return this.save();
};

progressSchema.methods.updateDocumentProgress = function(documentUrl, timeSpent = 0, downloaded = false) {
  const docIndex = this.documentProgress.findIndex(d => d.documentUrl === documentUrl);
  
  const docProgressData = {
    documentUrl,
    opened: true,
    timeSpent,
    openedAt: new Date(),
    downloadedAt: downloaded ? new Date() : null
  };
  
  if (docIndex >= 0) {
    this.documentProgress[docIndex] = {
      ...this.documentProgress[docIndex].toObject(),
      ...docProgressData,
      timeSpent: this.documentProgress[docIndex].timeSpent + timeSpent
    };
  } else {
    this.documentProgress.push(docProgressData);
  }
  
  this.lastAccessedAt = new Date();
  return this.save();
};

progressSchema.methods.addTimeSpent = function(duration) {
  this.timeSpent += duration;
  this.lastAccessedAt = new Date();
  return this.save();
};

progressSchema.methods.startSession = function() {
  this.sessions.push({
    startedAt: new Date()
  });
  this.lastAccessedAt = new Date();
  return this.save();
};

progressSchema.methods.endSession = function() {
  const lastSession = this.sessions[this.sessions.length - 1];
  if (lastSession && !lastSession.endedAt) {
    lastSession.endedAt = new Date();
    lastSession.duration = (lastSession.endedAt - lastSession.startedAt) / 1000; // in seconds
    this.timeSpent += lastSession.duration;
  }
  this.lastAccessedAt = new Date();
  return this.save();
};

progressSchema.methods.calculateCompletionPercentage = async function() {
  await this.populate('moduleId');
  const module = this.moduleId;
  
  if (!module) return 0;
  
  let totalRequired = 0;
  let completed = 0;
  
  // Check video completion
  if (module.content.videos && module.content.videos.length > 0) {
    const requiredVideos = module.content.videos.filter(v => v.isRequired !== false);
    totalRequired += requiredVideos.length;
    
    const completedVideos = this.videoProgress.filter(vp => 
      vp.watchPercentage >= (module.completionCriteria.videoWatchPercentage || 80)
    );
    completed += Math.min(completedVideos.length, requiredVideos.length);
  }
  
  // Check document completion
  if (module.content.documents && module.content.documents.length > 0) {
    const requiredDocs = module.content.documents.filter(d => d.isRequired !== false);
    totalRequired += Math.min(requiredDocs.length, module.completionCriteria.documentsToRead || 1);
    
    const openedDocs = this.documentProgress.filter(dp => dp.opened);
    completed += Math.min(openedDocs.length, module.completionCriteria.documentsToRead || 1);
  }
  
  // Check minimum time spent
  if (module.completionCriteria.minimumTimeSpent > 0) {
    totalRequired += 1;
    if (this.timeSpent >= (module.completionCriteria.minimumTimeSpent * 60)) {
      completed += 1;
    }
  }
  
  const percentage = totalRequired > 0 ? Math.round((completed / totalRequired) * 100) : 0;
  this.completionPercentage = percentage;
  
  // Update status
  if (percentage >= 100) {
    this.status = 'completed';
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else if (percentage > 0) {
    this.status = 'in_progress';
  }
  
  return this.save();
};

module.exports = mongoose.model('Progress', progressSchema);
