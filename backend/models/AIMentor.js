const mongoose = require('mongoose');

const conversationMessageSchema = new mongoose.Schema({
  id: {
    type: String,
    required: true,
    default: () => new mongoose.Types.ObjectId().toString()
  },
  role: {
    type: String,
    enum: ['user', 'mentor'],
    required: true
  },
  content: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  messageType: {
    type: String,
    enum: ['text', 'suggestion', 'explanation', 'quiz', 'code', 'summary'],
    default: 'text'
  },
  metadata: {
    confidence: { type: Number, min: 0, max: 1 },
    sources: [String],
    concepts: [String],
    difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced', 'medium', 'easy', 'hard', 'basic', 'expert'] },
    estimatedReadTime: Number,
    relatedModules: [String],
    actionItems: [String]
  }
});

const learningAnalyticsSchema = new mongoose.Schema({
  conceptsLearned: [String],
  conceptsMastered: [String],
  conceptsStruggling: [String],
  learningStyle: {
    type: String,
    enum: ['visual', 'auditory', 'kinesthetic', 'reading'],
    default: 'visual'
  },
  preferredDifficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced', 'medium', 'easy', 'hard', 'basic', 'expert'],
    default: 'intermediate'
  },
  averageResponseTime: Number,
  questionsAsked: Number,
  conceptsExplored: Number,
  quizzesGenerated: Number,
  studyPlansCreated: Number,
  totalInteractionTime: { type: Number, default: 0 },
  lastActiveDate: Date,
  learningStreak: { type: Number, default: 0 },
  weeklyGoals: {
    questionsToAsk: { type: Number, default: 10 },
    conceptsToLearn: { type: Number, default: 5 },
    practiceQuizzes: { type: Number, default: 3 }
  },
  weeklyProgress: {
    questionsAsked: { type: Number, default: 0 },
    conceptsLearned: { type: Number, default: 0 },
    quizzesCompleted: { type: Number, default: 0 }
  }
});

const mentorPersonalitySchema = new mongoose.Schema({
  name: {
    type: String,
    default: 'Alex'
  },
  style: {
    type: String,
    enum: ['friendly', 'professional', 'encouraging', 'analytical', 'creative'],
    default: 'encouraging'
  },
  responseLength: {
    type: String,
    enum: ['concise', 'detailed', 'adaptive'],
    default: 'adaptive'
  },
  explanation_preference: {
    type: String,
    enum: ['examples', 'analogies', 'step-by-step', 'visual', 'practical'],
    default: 'examples'
  },
  motivationLevel: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'medium'
  },
  useEmojis: {
    type: Boolean,
    default: true
  },
  focusAreas: {
    type: [String],
    default: ['concept-explanation', 'doubt-resolution', 'practice-generation']
  }
});

const aiMentorSchema = new mongoose.Schema({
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
    ref: 'Module'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  
  // Conversation Management
  conversations: [conversationMessageSchema],
  activeSessionId: String,
  sessionStartTime: Date,
  totalSessions: { type: Number, default: 0 },
  
  // AI Context & Memory
  context: {
    currentModule: String,
    currentTopic: String,
    recentConcepts: [String],
    userQuestions: [String],
    mentorSuggestions: [String],
    learningObjectives: [String],
    keyTerms: [String]
  },
  
  // Personalization
  personality: mentorPersonalitySchema,
  learningAnalytics: learningAnalyticsSchema,
  
  // Mentor Capabilities
  capabilities: {
    conceptExplanation: { type: Boolean, default: true },
    quizGeneration: { type: Boolean, default: true },
    codeHelp: { type: Boolean, default: true },
    studyPlanCreation: { type: Boolean, default: true },
    progressAnalysis: { type: Boolean, default: true },
    doubtResolution: { type: Boolean, default: true },
    motivationalSupport: { type: Boolean, default: true },
    resourceRecommendation: { type: Boolean, default: true }
  },
  
  // Smart Features
  smartSuggestions: {
    enabled: { type: Boolean, default: true },
    frequency: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    categories: {
      type: [String],
      default: ['concept-review', 'practice-questions', 'related-topics', 'study-tips']
    }
  },
  
  adaptiveFeatures: {
    difficultyAdjustment: { type: Boolean, default: true },
    paceAdaptation: { type: Boolean, default: true },
    contentPersonalization: { type: Boolean, default: true },
    learningPathOptimization: { type: Boolean, default: true }
  },
  
  // Configuration
  settings: {
    notifications: {
      enabled: { type: Boolean, default: true },
      frequency: { type: String, enum: ['immediate', 'daily', 'weekly'], default: 'daily' },
      types: {
        type: [String],
        default: ['progress-updates', 'study-reminders', 'concept-reviews']
      }
    },
    privacy: {
      dataCollection: { type: Boolean, default: true },
      personalization: { type: Boolean, default: true },
      analytics: { type: Boolean, default: true }
    },
    aiModel: {
      primary: { type: String, default: 'deepseek-ai/deepseek-r1' },
      fallback: { type: String, default: 'meta/llama-3.1-70b-instruct' },
      useMultimodal: { type: Boolean, default: true }
    }
  },
  
  // Performance & Quality
  metrics: {
    averageResponseTime: Number,
    userSatisfactionRating: Number,
    helpfulnessScore: Number,
    accuracyScore: Number,
    engagementLevel: Number,
    totalQuestions: { type: Number, default: 0 },
    resolvedQuestions: { type: Number, default: 0 },
    generatedQuizzes: { type: Number, default: 0 },
    createdStudyPlans: { type: Number, default: 0 }
  },
  
  // Learning Progress Integration
  progressTracking: {
    conceptProgress: [{
      concept: String,
      understanding: { type: Number, min: 0, max: 100 },
      practice: { type: Number, min: 0, max: 100 },
      mastery: { type: Number, min: 0, max: 100 },
      lastReviewed: Date,
      needsReview: { type: Boolean, default: false }
    }],
    weakAreas: [String],
    strongAreas: [String],
    recommendedActions: [String],
    nextMilestones: [String]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for performance
aiMentorSchema.index({ userId: 1, topicId: 1, moduleId: 1 });
aiMentorSchema.index({ userId: 1, isActive: 1 });
aiMentorSchema.index({ 'conversations.timestamp': -1 });
aiMentorSchema.index({ sessionStartTime: -1 });

// Virtual for recent conversations
aiMentorSchema.virtual('recentConversations').get(function() {
  return this.conversations
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 50); // Last 50 messages
});

// Virtual for session duration
aiMentorSchema.virtual('currentSessionDuration').get(function() {
  if (this.sessionStartTime) {
    return Date.now() - this.sessionStartTime.getTime();
  }
  return 0;
});

// Virtual for learning progress percentage
aiMentorSchema.virtual('overallProgress').get(function() {
  if (!this.progressTracking.conceptProgress.length) return 0;
  
  const totalMastery = this.progressTracking.conceptProgress.reduce(
    (sum, concept) => sum + concept.mastery, 0
  );
  return Math.round(totalMastery / this.progressTracking.conceptProgress.length);
});

// Methods
aiMentorSchema.methods.addMessage = function(role, content, messageType = 'text', metadata = {}) {
  const message = {
    role,
    content,
    messageType,
    metadata,
    timestamp: new Date()
  };
  
  this.conversations.push(message);
  
  // Keep only last 1000 messages to prevent unlimited growth
  if (this.conversations.length > 1000) {
    this.conversations = this.conversations.slice(-1000);
  }
  
  return message;
};

aiMentorSchema.methods.startNewSession = function() {
  this.activeSessionId = new mongoose.Types.ObjectId().toString();
  this.sessionStartTime = new Date();
  this.totalSessions += 1;
  return this.activeSessionId;
};

aiMentorSchema.methods.endSession = function() {
  if (this.sessionStartTime) {
    const sessionDuration = Date.now() - this.sessionStartTime.getTime();
    this.learningAnalytics.totalInteractionTime += sessionDuration;
  }
  
  this.activeSessionId = null;
  this.sessionStartTime = null;
};

aiMentorSchema.methods.updateLearningProgress = function(concept, understanding, practice, mastery) {
  let conceptProgress = this.progressTracking.conceptProgress.find(
    cp => cp.concept === concept
  );
  
  if (!conceptProgress) {
    conceptProgress = {
      concept,
      understanding: 0,
      practice: 0,
      mastery: 0,
      lastReviewed: new Date(),
      needsReview: false
    };
    this.progressTracking.conceptProgress.push(conceptProgress);
  }
  
  conceptProgress.understanding = understanding;
  conceptProgress.practice = practice;
  conceptProgress.mastery = mastery;
  conceptProgress.lastReviewed = new Date();
  conceptProgress.needsReview = mastery < 70; // Needs review if mastery < 70%
};

aiMentorSchema.methods.getPersonalizedPrompt = function(userQuestion, context) {
  const personality = this.personality || { name: 'Alex', style: 'encouraging', explanation_preference: 'examples', responseLength: 'adaptive', useEmojis: true };
  const analytics = this.learningAnalytics || { learningStyle: 'visual', preferredDifficulty: 'intermediate', conceptsStruggling: [] };
  
  let prompt = `You are ${personality.name}, an AI learning mentor with a ${personality.style} personality. `;
  prompt += `The user prefers ${personality.explanation_preference} explanations and ${personality.responseLength} responses. `;
  
  if (personality.useEmojis) {
    prompt += `Use appropriate emojis to make interactions engaging. `;
  }
  
  prompt += `User's learning style: ${analytics.learningStyle}. `;
  prompt += `Preferred difficulty: ${analytics.preferredDifficulty}. `;
  
  if (analytics.conceptsStruggling?.length > 0) {
    prompt += `User is struggling with: ${analytics.conceptsStruggling.join(', ')}. `;
  }
  
  prompt += `Current context: ${context}. `;
  prompt += `User question: "${userQuestion}". `;
  
  prompt += `\n\nIMPORTANT GUIDELINES:
  - NEVER automatically generate quizzes, tests, or assessments unless the user explicitly requests them using words like "quiz", "test", "practice questions", or "assess me".
  - For greetings like "hi", "hello", "hey", respond with a friendly greeting and ask how you can help with their learning.
  - For general questions, provide helpful explanations, examples, or guidance.
  - Only suggest creating a quiz if the user specifically asks for practice or testing.
  - Focus on answering the user's actual question rather than assuming they want additional content.
  
  Provide helpful, personalized assistance based on their learning profile and respond directly to what they asked.`;
  
  return prompt;
};

// Static methods
aiMentorSchema.statics.findOrCreateMentor = async function(userId, topicId, moduleId = null) {
  let mentor = await this.findOne({ userId, topicId, moduleId, isActive: true });
  
  if (!mentor) {
    mentor = new this({
      userId,
      topicId,
      moduleId,
      isActive: true,
      // Ensure personality is explicitly set with defaults
      personality: {
        name: 'Alex',
        style: 'encouraging',
        responseLength: 'adaptive',
        explanation_preference: 'examples',
        motivationLevel: 'medium',
        useEmojis: true,
        focusAreas: ['concept-explanation', 'doubt-resolution', 'practice-generation']
      },
      // Ensure learning analytics is initialized
      learningAnalytics: {
        conceptsLearned: [],
        conceptsMastered: [],
        conceptsStruggling: [],
        learningStyle: 'visual',
        preferredDifficulty: 'intermediate',
        questionsAsked: 0,
        conceptsExplored: 0,
        quizzesGenerated: 0,
        studyPlansCreated: 0,
        totalInteractionTime: 0,
        learningStreak: 0,
        weeklyGoals: {
          questionsToAsk: 10,
          conceptsToLearn: 5,
          practiceQuizzes: 3
        },
        weeklyProgress: {
          questionsAsked: 0,
          conceptsLearned: 0,
          quizzesCompleted: 0
        }
      },
      // Ensure other critical fields are initialized
      context: {
        recentConcepts: [],
        userQuestions: [],
        mentorSuggestions: [],
        learningObjectives: [],
        keyTerms: []
      },
      conversations: [],
      totalSessions: 0,
      progressTracking: {
        conceptProgress: [],
        weakAreas: [],
        strongAreas: [],
        recommendedActions: [],
        nextMilestones: []
      }
    });
    await mentor.save();
  }
  
  return mentor;
};

aiMentorSchema.statics.getUserMentors = async function(userId, activeOnly = true) {
  const query = { userId };
  if (activeOnly) query.isActive = true;
  
  return this.find(query)
    .populate('topicId', 'title description category')
    .sort({ updatedAt: -1 });
};

const AIMentor = mongoose.model('AIMentor', aiMentorSchema);

module.exports = AIMentor;
