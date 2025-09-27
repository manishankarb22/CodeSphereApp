const mongoose = require('mongoose');

const UserAnalyticsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  
  // Learning Behavior Patterns
  learningPatterns: {
    preferredLearningTimes: [{
      dayOfWeek: { type: Number, min: 0, max: 6 }, // 0 = Sunday
      hourStart: { type: Number, min: 0, max: 23 },
      hourEnd: { type: Number, min: 0, max: 23 },
      frequency: Number // How often this pattern occurs
    }],
    averageSessionLength: { type: Number, default: 0 }, // in minutes
    learningStreak: {
      current: { type: Number, default: 0 },
      longest: { type: Number, default: 0 },
      lastActiveDate: Date
    },
    preferredDifficulty: {
      type: String,
      enum: ['Beginner', 'Intermediate', 'Advanced', 'Mixed'],
      default: 'Mixed'
    },
    learningSpeed: {
      type: String,
      enum: ['Slow', 'Normal', 'Fast', 'Variable'],
      default: 'Normal'
    }
  },
  
  // Skill Assessment and Progress
  skillProfile: {
    categories: [{
      name: String, // e.g., 'Programming', 'Data Science'
      proficiencyLevel: { type: Number, min: 0, max: 100 },
      timeSpent: Number, // in minutes
      topicsCompleted: Number,
      averageScore: Number,
      lastAssessed: Date,
      growthRate: Number // percentage per week
    }],
    overallProficiency: { type: Number, min: 0, max: 100, default: 0 },
    strongestAreas: [String],
    weakestAreas: [String],
    improvementAreas: [String]
  },
  
  // Learning Goals and Achievements
  goals: [{
    title: String,
    description: String,
    targetDate: Date,
    category: String,
    targetMetrics: {
      topicsToComplete: Number,
      hoursToSpend: Number,
      skillLevelTarget: Number
    },
    currentProgress: {
      topicsCompleted: { type: Number, default: 0 },
      hoursSpent: { type: Number, default: 0 },
      skillLevelCurrent: { type: Number, default: 0 }
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'paused', 'cancelled'],
      default: 'active'
    },
    createdAt: { type: Date, default: Date.now },
    completedAt: Date
  }],
  
  // Engagement Analytics
  engagementMetrics: {
    totalTimeSpent: { type: Number, default: 0 }, // in minutes
    totalSessions: { type: Number, default: 0 },
    topicsStarted: { type: Number, default: 0 },
    topicsCompleted: { type: Number, default: 0 },
    quizzesAttempted: { type: Number, default: 0 },
    quizzesCompleted: { type: Number, default: 0 },
    averageQuizScore: { type: Number, default: 0, min: 0, max: 100 },
    bookmarksCreated: { type: Number, default: 0 },
    notesCreated: { type: Number, default: 0 },
    socialInteractions: { type: Number, default: 0 }, // likes, shares, discussions
    
    // Weekly/Monthly trends
    weeklyMetrics: [{
      weekStart: Date,
      timeSpent: Number,
      topicsCompleted: Number,
      averageEngagement: Number,
      quizAverage: Number
    }],
    
    monthlyMetrics: [{
      monthStart: Date,
      timeSpent: Number,
      topicsCompleted: Number,
      skillGrowth: Number,
      achievementsUnlocked: Number
    }]
  },
  
  // Personalization Data
  personalization: {
    interests: [String], // derived from user behavior
    dislikedTopics: [String],
    preferredContentTypes: [{
      type: {
        type: String,
        enum: ['video', 'text', 'interactive', 'quiz', 'practical']
      },
      preference: { type: Number, min: 0, max: 10 }
    }],
    learningStyle: {
      visual: { type: Number, min: 0, max: 10, default: 5 },
      auditory: { type: Number, min: 0, max: 10, default: 5 },
      kinesthetic: { type: Number, min: 0, max: 10, default: 5 },
      reading: { type: Number, min: 0, max: 10, default: 5 }
    },
    personalizedRecommendations: [{
      topicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic'
      },
      reason: String,
      confidence: { type: Number, min: 0, max: 1 },
      priority: { type: Number, min: 1, max: 10 },
      createdAt: { type: Date, default: Date.now },
      interactedWith: { type: Boolean, default: false }
    }]
  },
  
  // Predictive Analytics
  predictions: {
    likelyToCompleteCurrentTopic: { type: Number, min: 0, max: 1 },
    estimatedCompletionTime: Number, // in days
    riskOfChurning: { type: Number, min: 0, max: 1 },
    nextBestTopics: [{
      topicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic'
      },
      probability: { type: Number, min: 0, max: 1 },
      reasoning: String
    }],
    skillProgressPrediction: [{
      skill: String,
      currentLevel: Number,
      predictedLevelIn30Days: Number,
      confidence: Number
    }]
  },
  
  // Achievements and Gamification
  achievements: [{
    achievementId: String,
    title: String,
    description: String,
    type: {
      type: String,
      enum: ['completion', 'streak', 'speed', 'mastery', 'social', 'exploration']
    },
    level: { type: Number, min: 1, max: 10 },
    earnedAt: { type: Date, default: Date.now },
    isDisplayed: { type: Boolean, default: false }
  }],
  
  gamification: {
    totalPoints: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    experiencePoints: { type: Number, default: 0 },
    badges: [String],
    rank: {
      global: Number,
      category: [{
        categoryName: String,
        rank: Number
      }]
    }
  },
  
  // Behavioral Analytics
  behaviorPatterns: {
    dropOffPoints: [{
      topicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic'
      },
      subtopicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Subtopic'
      },
      frequency: Number,
      lastOccurrence: Date
    }],
    retentionPoints: [{
      topicId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Topic'
      },
      engagementScore: Number,
      completionRate: Number
    }],
    navigationPatterns: [{
      fromTopic: String,
      toTopic: String,
      frequency: Number,
      averageTimeSpent: Number
    }]
  },
  
  // AI Learning Preferences
  aiLearningPreferences: {
    useAIRecommendations: { type: Boolean, default: true },
    adaptiveDifficulty: { type: Boolean, default: true },
    personalizedPacing: { type: Boolean, default: true },
    intelligentReminders: { type: Boolean, default: true },
    smartContentOrdering: { type: Boolean, default: true },
    
    feedbackPreferences: {
      immediateCorrection: { type: Boolean, default: true },
      detailedExplanations: { type: Boolean, default: true },
      progressCelebrations: { type: Boolean, default: true },
      strugglingSupport: { type: Boolean, default: true }
    }
  },
  
  // Real-time Status
  currentStatus: {
    isLearning: { type: Boolean, default: false },
    currentTopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Topic'
    },
    currentSubtopicId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subtopic'
    },
    sessionStartTime: Date,
    lastActivity: Date,
    currentStreak: Number,
    todayTimeSpent: { type: Number, default: 0 } // in minutes
  },
  
  // Data Quality and Metadata
  dataQuality: {
    completeness: { type: Number, min: 0, max: 100, default: 0 },
    lastDataUpdate: { type: Date, default: Date.now },
    version: { type: String, default: '1.0' },
    migrationFlags: [String]
  },
  
  // Privacy and Preferences
  privacy: {
    shareProgress: { type: Boolean, default: true },
    shareAchievements: { type: Boolean, default: true },
    allowDataAnalysis: { type: Boolean, default: true },
    allowPersonalization: { type: Boolean, default: true }
  },
  
  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

// Indexes for performance
UserAnalyticsSchema.index({ 'currentStatus.isLearning': 1 });
UserAnalyticsSchema.index({ 'gamification.totalPoints': -1 });
UserAnalyticsSchema.index({ 'engagementMetrics.totalTimeSpent': -1 });
UserAnalyticsSchema.index({ 'skillProfile.overallProficiency': -1 });

// Update timestamp on save
UserAnalyticsSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  this.dataQuality.lastDataUpdate = new Date();
  next();
});

// Instance Methods
UserAnalyticsSchema.methods.updateLearningStreak = function() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const lastActive = this.learningPatterns.learningStreak.lastActiveDate;
  if (!lastActive) {
    this.learningPatterns.learningStreak.current = 1;
    this.learningPatterns.learningStreak.lastActiveDate = today;
    return;
  }
  
  const daysDiff = Math.floor((today - lastActive) / (1000 * 60 * 60 * 24));
  
  if (daysDiff === 1) {
    // Consecutive day
    this.learningPatterns.learningStreak.current += 1;
    if (this.learningPatterns.learningStreak.current > this.learningPatterns.learningStreak.longest) {
      this.learningPatterns.learningStreak.longest = this.learningPatterns.learningStreak.current;
    }
  } else if (daysDiff > 1) {
    // Streak broken
    this.learningPatterns.learningStreak.current = 1;
  }
  // If daysDiff === 0, it's the same day, no change needed
  
  this.learningPatterns.learningStreak.lastActiveDate = today;
};

UserAnalyticsSchema.methods.addAchievement = function(achievementData) {
  const existing = this.achievements.find(a => a.achievementId === achievementData.achievementId);
  if (existing) {
    return false; // Already earned
  }
  
  this.achievements.push(achievementData);
  
  // Award points based on achievement type and level
  const basePoints = {
    completion: 100,
    streak: 150,
    speed: 120,
    mastery: 200,
    social: 80,
    exploration: 90
  };
  
  const points = (basePoints[achievementData.type] || 100) * achievementData.level;
  this.gamification.totalPoints += points;
  this.gamification.experiencePoints += points;
  
  // Level up logic
  const requiredXP = this.gamification.level * 1000;
  if (this.gamification.experiencePoints >= requiredXP) {
    this.gamification.level += 1;
    this.gamification.experiencePoints = 0;
  }
  
  return true;
};

UserAnalyticsSchema.methods.updateSkillProfile = function(category, scoreChange, timeSpent) {
  let categorySkill = this.skillProfile.categories.find(c => c.name === category);
  
  if (!categorySkill) {
    categorySkill = {
      name: category,
      proficiencyLevel: 0,
      timeSpent: 0,
      topicsCompleted: 0,
      averageScore: 0,
      lastAssessed: new Date(),
      growthRate: 0
    };
    this.skillProfile.categories.push(categorySkill);
  }
  
  // Update metrics
  const oldProficiency = categorySkill.proficiencyLevel;
  categorySkill.proficiencyLevel = Math.min(Math.max(categorySkill.proficiencyLevel + scoreChange, 0), 100);
  categorySkill.timeSpent += timeSpent;
  categorySkill.lastAssessed = new Date();
  
  // Calculate growth rate (simplified)
  const timeSinceLastWeek = Date.now() - (this.updatedAt.getTime() + 7 * 24 * 60 * 60 * 1000);
  if (timeSinceLastWeek > 0) {
    const weeksPassed = timeSinceLastWeek / (7 * 24 * 60 * 60 * 1000);
    categorySkill.growthRate = (categorySkill.proficiencyLevel - oldProficiency) / weeksPassed;
  }
  
  // Update overall proficiency
  this.skillProfile.overallProficiency = this.skillProfile.categories.reduce((sum, cat) => sum + cat.proficiencyLevel, 0) / this.skillProfile.categories.length;
  
  // Update strongest/weakest areas
  this.skillProfile.categories.sort((a, b) => b.proficiencyLevel - a.proficiencyLevel);
  this.skillProfile.strongestAreas = this.skillProfile.categories.slice(0, 3).map(c => c.name);
  this.skillProfile.weakestAreas = this.skillProfile.categories.slice(-3).map(c => c.name);
};

UserAnalyticsSchema.methods.calculateEngagementTrend = function() {
  const recent = this.engagementMetrics.weeklyMetrics.slice(-4); // Last 4 weeks
  if (recent.length < 2) return 0;
  
  const oldAvg = recent.slice(0, 2).reduce((sum, week) => sum + week.averageEngagement, 0) / 2;
  const newAvg = recent.slice(-2).reduce((sum, week) => sum + week.averageEngagement, 0) / 2;
  
  return ((newAvg - oldAvg) / oldAvg) * 100; // Percentage change
};

// Static Methods
UserAnalyticsSchema.statics.getLeaderboard = async function(category = null, limit = 10) {
  const pipeline = [
    { $match: { 'privacy.shareProgress': true } },
    { $sort: { 'gamification.totalPoints': -1 } },
    { $limit: limit },
    {
      $lookup: {
        from: 'users',
        localField: 'userId',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    {
      $project: {
        userId: 1,
        username: '$user.username',
        totalPoints: '$gamification.totalPoints',
        level: '$gamification.level',
        topicsCompleted: '$engagementMetrics.topicsCompleted',
        overallProficiency: '$skillProfile.overallProficiency'
      }
    }
  ];
  
  if (category) {
    pipeline.unshift({
      $match: {
        'skillProfile.categories.name': category,
        'privacy.shareProgress': true
      }
    });
  }
  
  return await this.aggregate(pipeline);
};

UserAnalyticsSchema.statics.getGlobalStats = async function() {
  return await this.aggregate([
    {
      $group: {
        _id: null,
        totalUsers: { $sum: 1 },
        averageTimeSpent: { $avg: '$engagementMetrics.totalTimeSpent' },
        averageTopicsCompleted: { $avg: '$engagementMetrics.topicsCompleted' },
        averageProficiency: { $avg: '$skillProfile.overallProficiency' },
        totalPointsAwarded: { $sum: '$gamification.totalPoints' }
      }
    }
  ]);
};

module.exports = mongoose.model('UserAnalytics', UserAnalyticsSchema);
