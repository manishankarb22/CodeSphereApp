const aiMentorService = require('../services/aiMentorService');
const AIMentor = require('../models/AIMentor');
const responseFormatter = require('../utils/responseFormatter');

// Helper function for consistent response formatting
const formatResponse = (res, status, data) => {
  return res.status(status).json(data);
};

class AIMentorController {
  /**
   * Initialize AI Mentor for a topic/module
   */
  async initializeMentor(req, res) {
    try {
      const { topicId, moduleId } = req.body;
      const userId = req.user._id;

      const mentor = await aiMentorService.initializeMentor(userId, topicId, moduleId);

      return formatResponse(res, 200, {
        success: true,
        data: {
          mentorId: mentor._id,
          sessionId: mentor.activeSessionId,
          personality: mentor.personality,
          capabilities: mentor.capabilities,
          context: mentor.context
        },
        message: 'AI Mentor initialized successfully'
      });
    } catch (error) {
      console.error('Error initializing AI mentor:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mentor information and current session
   */
  async getMentor(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      }).populate('topicId', 'title description')
        .populate('moduleId', 'title description');

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      return formatResponse(res, 200, {
        success: true,
        data: {
          mentor: {
            id: mentor._id,
            topicTitle: mentor.topicId?.title,
            moduleTitle: mentor.moduleId?.title,
            personality: mentor.personality,
            capabilities: mentor.capabilities,
            context: mentor.context,
            analytics: mentor.learningAnalytics,
            progressTracking: mentor.progressTracking,
            sessionInfo: {
              activeSessionId: mentor.activeSessionId,
              sessionStartTime: mentor.sessionStartTime,
              totalSessions: mentor.totalSessions,
              sessionDuration: mentor.currentSessionDuration
            },
            metrics: mentor.metrics,
            conversations: mentor.recentConversations || []
          }
        }
      });
    } catch (error) {
      console.error('Error getting mentor:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Ask a question to the AI mentor
   */
  async askQuestion(req, res) {
    try {
      const { mentorId } = req.params;
      const { question, options = {} } = req.body;
      const userId = req.user._id;

      if (!question?.trim()) {
        return formatResponse(res, 400, {
          success: false,
          error: 'Question is required'
        });
      }

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const response = await aiMentorService.processQuestion(mentorId, question, options);

      return formatResponse(res, 200, {
        success: true,
        data: response
      });
    } catch (error) {
      console.error('Error processing question:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get conversation history
   */
  async getConversation(req, res) {
    try {
      const { mentorId } = req.params;
      const { limit = 50, offset = 0 } = req.query;
      const userId = req.user._id;

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const conversations = mentor.conversations
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(offset, offset + parseInt(limit));

      return formatResponse(res, 200, {
        success: true,
        data: {
          conversations: conversations.reverse(), // Return in chronological order
          total: mentor.conversations.length,
          hasMore: offset + parseInt(limit) < mentor.conversations.length
        }
      });
    } catch (error) {
      console.error('Error getting conversation:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Generate personalized study plan
   */
  async generateStudyPlan(req, res) {
    try {
      const { mentorId } = req.params;
      const { preferences = {} } = req.body;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.generateStudyPlan(mentorId, preferences);

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error generating study plan:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Generate practice quiz
   */
  async generateQuiz(req, res) {
    try {
      const { mentorId } = req.params;
      const options = req.body;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.generatePracticeQuiz(mentorId, options);

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error generating quiz:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get learning progress analysis
   */
  async getProgressAnalysis(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.analyzeProgress(mentorId);

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error analyzing progress:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get smart suggestions
   */
  async getSmartSuggestions(req, res) {
    try {
      const { mentorId } = req.params;
      const { count = 6 } = req.query;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.getSmartSuggestions(mentorId, parseInt(count));

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error getting smart suggestions:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update mentor settings
   */
  async updateSettings(req, res) {
    try {
      const { mentorId } = req.params;
      const settings = req.body;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.updateMentorSettings(mentorId, settings);

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error updating mentor settings:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mentor settings
   */
  async getSettings(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      return formatResponse(res, 200, {
        success: true,
        data: {
          personality: mentor.personality,
          learningPreferences: {
            learningStyle: mentor.learningAnalytics.learningStyle,
            preferredDifficulty: mentor.learningAnalytics.preferredDifficulty,
            weeklyGoals: mentor.learningAnalytics.weeklyGoals
          },
          notifications: mentor.settings.notifications,
          privacy: mentor.settings.privacy,
          aiModel: mentor.settings.aiModel,
          smartSuggestions: mentor.smartSuggestions,
          adaptiveFeatures: mentor.adaptiveFeatures,
          capabilities: mentor.capabilities
        }
      });
    } catch (error) {
      console.error('Error getting mentor settings:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get user's chat history across all mentors
   */
  async getChatHistory(req, res) {
    try {
      const userId = req.user._id;
      const {
        limit = 20,
        offset = 0,
        includeMessages = 'false',
        sortBy = 'lastActivity',
        sortOrder = 'desc',
        search = ''
      } = req.query;

      const options = {
        limit: parseInt(limit),
        offset: parseInt(offset),
        includeMessages: includeMessages === 'true',
        sortBy,
        sortOrder
      };

      const result = await aiMentorService.getUserChatHistory(userId, options);

      if (!result.success) {
        return formatResponse(res, 500, {
          success: false,
          error: result.error
        });
      }

      // Apply search filter if provided
      let conversations = result.data.conversations;
      if (search.trim()) {
        const searchLower = search.toLowerCase();
        conversations = conversations.filter(conv => 
          conv.topicTitle.toLowerCase().includes(searchLower) ||
          conv.moduleTitle.toLowerCase().includes(searchLower) ||
          conv.lastMessage.toLowerCase().includes(searchLower)
        );
      }

      return formatResponse(res, 200, {
        success: true,
        data: {
          conversations,
          total: conversations.length,
          hasMore: result.data.hasMore,
          filters: {
            search,
            sortBy,
            sortOrder,
            includeMessages: includeMessages === 'true'
          }
        }
      });
    } catch (error) {
      console.error('Error getting chat history:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Export user's chat history in different formats
   */
  async exportChatHistory(req, res) {
    try {
      const userId = req.user._id;
      const { format = 'json', mentorId = null } = req.query;

      const options = {
        limit: 1000, // Export more data
        includeMessages: true,
        sortBy: 'lastActivity',
        sortOrder: 'desc'
      };

      const result = await aiMentorService.getUserChatHistory(userId, options);

      if (!result.success) {
        return formatResponse(res, 500, {
          success: false,
          error: result.error
        });
      }

      let conversations = result.data.conversations;

      // Filter by specific mentor if requested
      if (mentorId) {
        conversations = conversations.filter(conv => conv.mentorId.toString() === mentorId);
      }

      // Generate filename
      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `chat_history_${timestamp}.${format}`;

      if (format === 'csv') {
        // Convert to CSV format
        const csvData = this.convertToCsv(conversations);
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.send(csvData);
      } else {
        // Default to JSON
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return res.json({
          exportedAt: new Date().toISOString(),
          userId,
          totalConversations: conversations.length,
          conversations
        });
      }
    } catch (error) {
      console.error('Error exporting chat history:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Convert conversations to CSV format
   */
  convertToCsv(conversations) {
    const headers = [
      'Date',
      'Topic',
      'Module',
      'Type',
      'Messages',
      'Duration (mins)',
      'Has Quiz',
      'Has Study Plan',
      'Quiz Score',
      'Last Message'
    ].join(',');

    const rows = conversations.map(conv => {
      const date = new Date(conv.lastActivity).toLocaleDateString();
      const topic = `"${conv.topicTitle.replace(/"/g, '""')}"`;
      const module = `"${conv.moduleTitle.replace(/"/g, '""')}"`;
      const type = conv.type;
      const messages = conv.messageCount;
      const duration = conv.duration;
      const hasQuiz = conv.hasQuiz ? 'Yes' : 'No';
      const hasStudyPlan = conv.hasStudyPlan ? 'Yes' : 'No';
      const quizScore = conv.quizScore ? `${conv.quizScore}%` : 'N/A';
      const lastMessage = `"${conv.lastMessage.substring(0, 100).replace(/"/g, '""')}..."`;

      return [date, topic, module, type, messages, duration, hasQuiz, hasStudyPlan, quizScore, lastMessage].join(',');
    });

    return [headers, ...rows].join('\n');
  }

  /**
   * Get user's mentors list
   */
  async getUserMentors(req, res) {
    try {
      const userId = req.user._id;
      const { activeOnly = 'true' } = req.query;

      const mentors = await AIMentor.getUserMentors(userId, activeOnly === 'true');

      const mentorsData = mentors.map(mentor => ({
        id: mentor._id,
        topicId: mentor.topicId._id,
        topicTitle: mentor.topicId.title,
        topicDescription: mentor.topicId.description,
        topicCategory: mentor.topicId.category,
        moduleId: mentor.moduleId,
        isActive: mentor.isActive,
        lastInteraction: mentor.updatedAt,
        totalSessions: mentor.totalSessions,
        questionsAsked: mentor.learningAnalytics?.questionsAsked || 0,
        learningStreak: mentor.learningAnalytics?.learningStreak || 0,
        overallProgress: mentor.overallProgress,
        personality: mentor.personality?.name || 'Alex',
        sessionActive: !!mentor.activeSessionId
      }));

      return formatResponse(res, 200, {
        success: true,
        data: {
          mentors: mentorsData,
          count: mentorsData.length
        }
      });
    } catch (error) {
      console.error('Error getting user mentors:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * End mentor session
   */
  async endSession(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      // Verify mentor belongs to user
      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const result = await aiMentorService.endSession(mentorId);

      return formatResponse(res, 200, {
        success: true,
        data: result
      });
    } catch (error) {
      console.error('Error ending session:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Deactivate mentor
   */
  async deactivateMentor(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      mentor.isActive = false;
      if (mentor.activeSessionId) {
        mentor.endSession();
      }
      await mentor.save();

      return formatResponse(res, 200, {
        success: true,
        message: 'Mentor deactivated successfully'
      });
    } catch (error) {
      console.error('Error deactivating mentor:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Update learning progress for a concept
   */
  async updateLearningProgress(req, res) {
    try {
      const { mentorId } = req.params;
      const { concept, understanding, practice, mastery } = req.body;
      const userId = req.user._id;

      if (!concept || understanding === undefined || practice === undefined || mastery === undefined) {
        return formatResponse(res, 400, {
          success: false,
          error: 'Missing required fields: concept, understanding, practice, mastery'
        });
      }

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      mentor.updateLearningProgress(concept, understanding, practice, mastery);
      await mentor.save();

      return formatResponse(res, 200, {
        success: true,
        message: 'Learning progress updated successfully',
        data: {
          concept,
          progress: {
            understanding,
            practice,
            mastery
          }
        }
      });
    } catch (error) {
      console.error('Error updating learning progress:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Rate mentor response (for improving AI quality)
   */
  async rateResponse(req, res) {
    try {
      const { mentorId } = req.params;
      const { messageId, rating, feedback } = req.body;
      const userId = req.user._id;

      if (!messageId || rating === undefined) {
        return formatResponse(res, 400, {
          success: false,
          error: 'Message ID and rating are required'
        });
      }

      if (rating < 1 || rating > 5) {
        return formatResponse(res, 400, {
          success: false,
          error: 'Rating must be between 1 and 5'
        });
      }

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      });

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      // Find and update the specific message
      const message = mentor.conversations.id(messageId);
      if (!message) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Message not found'
        });
      }

      // Add rating to message metadata
      if (!message.metadata) message.metadata = {};
      message.metadata.userRating = rating;
      message.metadata.userFeedback = feedback;

      // Update overall metrics
      const currentRating = mentor.metrics.userSatisfactionRating || 0;
      const totalRatings = mentor.metrics.totalRatings || 0;
      
      mentor.metrics.userSatisfactionRating = 
        ((currentRating * totalRatings) + rating) / (totalRatings + 1);
      mentor.metrics.totalRatings = totalRatings + 1;

      await mentor.save();

      return formatResponse(res, 200, {
        success: true,
        message: 'Response rated successfully',
        data: {
          messageId,
          rating,
          newAverageRating: mentor.metrics.userSatisfactionRating
        }
      });
    } catch (error) {
      console.error('Error rating response:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }

  /**
   * Get mentor analytics dashboard data
   */
  async getDashboard(req, res) {
    try {
      const { mentorId } = req.params;
      const userId = req.user._id;

      const mentor = await AIMentor.findOne({ 
        _id: mentorId, 
        userId, 
        isActive: true 
      }).populate('topicId', 'title category')
        .populate('moduleId', 'title');

      if (!mentor) {
        return formatResponse(res, 404, {
          success: false,
          error: 'Mentor not found'
        });
      }

      const analytics = mentor.learningAnalytics;
      const progress = mentor.progressTracking;
      const metrics = mentor.metrics;

      const dashboardData = {
        overview: {
          topicTitle: mentor.topicId?.title,
          moduleTitle: mentor.moduleId?.title,
          mentorPersonality: mentor.personality?.name || 'Alex',
          learningStreak: analytics?.learningStreak || 0,
          overallProgress: mentor.overallProgress,
          sessionActive: !!mentor.activeSessionId,
          totalSessions: mentor.totalSessions
        },
        statistics: {
          questionsAsked: analytics.questionsAsked || 0,
          conceptsExplored: analytics.conceptsExplored || 0,
          quizzesGenerated: analytics.quizzesGenerated || 0,
          studyPlansCreated: analytics.studyPlansCreated || 0,
          totalInteractionTime: analytics.totalInteractionTime || 0
        },
        weeklyGoals: {
          current: analytics.weeklyProgress,
          target: analytics.weeklyGoals,
          completion: {
            questions: Math.round((analytics.weeklyProgress.questionsAsked / analytics.weeklyGoals.questionsToAsk) * 100),
            concepts: Math.round((analytics.weeklyProgress.conceptsLearned / analytics.weeklyGoals.conceptsToLearn) * 100),
            quizzes: Math.round((analytics.weeklyProgress.quizzesCompleted / analytics.weeklyGoals.practiceQuizzes) * 100)
          }
        },
        learningPath: {
          conceptsMastered: analytics.conceptsMastered || [],
          conceptsStruggling: analytics.conceptsStruggling || [],
          strongAreas: progress.strongAreas || [],
          weakAreas: progress.weakAreas || [],
          recommendations: progress.recommendedActions || []
        },
        quality: {
          averageResponseTime: metrics.averageResponseTime,
          userSatisfactionRating: metrics.userSatisfactionRating,
          helpfulnessScore: metrics.helpfulnessScore,
          accuracyScore: metrics.accuracyScore,
          resolvedQuestions: metrics.resolvedQuestions || 0
        },
        recentActivity: mentor.recentConversations.slice(0, 10)
      };

      return formatResponse(res, 200, {
        success: true,
        data: dashboardData
      });
    } catch (error) {
      console.error('Error getting dashboard:', error);
      return formatResponse(res, 500, {
        success: false,
        error: error.message
      });
    }
  }
}

module.exports = new AIMentorController();
