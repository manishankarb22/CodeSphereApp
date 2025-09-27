const Progress = require('../models/Progress');
const Module = require('../models/Module');
const Topic = require('../models/Topic');
const { validationResult } = require('express-validator');

class ProgressController {
  // Start or resume a module session
  async startModule(req, res) {
    try {
      const { moduleId } = req.params;
      const userId = req.user._id;

      const module = await Module.findById(moduleId).populate('topicId');
      if (!module) {
        return res.status(404).json({
          success: false,
          message: 'Module not found'
        });
      }

      if (module.status !== 'published') {
        return res.status(403).json({
          success: false,
          message: 'Module not available'
        });
      }

      // Find or create progress record
      let progress = await Progress.findOne({
        userId,
        topicId: module.topicId._id,
        moduleId: module._id
      });

      if (!progress) {
        progress = new Progress({
          userId,
          topicId: module.topicId._id,
          moduleId: module._id
        });
      }

      // Start a new session
      await progress.startSession();

      res.json({
        success: true,
        message: 'Module session started',
        data: {
          progressId: progress._id,
          sessionId: progress.sessions[progress.sessions.length - 1]._id
        }
      });
    } catch (error) {
      console.error('Error starting module:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to start module',
        error: error.message
      });
    }
  }

  // End current module session
  async endModule(req, res) {
    try {
      const { moduleId } = req.params;
      const userId = req.user._id;

      const progress = await Progress.findOne({
        userId,
        moduleId
      });

      if (!progress) {
        return res.status(404).json({
          success: false,
          message: 'Progress record not found'
        });
      }

      await progress.endSession();

      res.json({
        success: true,
        message: 'Module session ended',
        data: {
          timeSpent: progress.timeSpent,
          completionPercentage: progress.completionPercentage
        }
      });
    } catch (error) {
      console.error('Error ending module:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to end module session',
        error: error.message
      });
    }
  }

  // Update video progress
  async updateVideoProgress(req, res) {
    try {
      const { moduleId } = req.params;
      const { videoUrl, watchedDuration, totalDuration } = req.body;
      const userId = req.user._id;

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      let progress = await Progress.findOne({
        userId,
        moduleId
      });

      if (!progress) {
        const module = await Module.findById(moduleId);
        if (!module) {
          return res.status(404).json({
            success: false,
            message: 'Module not found'
          });
        }

        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      // Update video progress
      await progress.updateVideoProgress(videoUrl, watchedDuration, totalDuration);
      await progress.calculateCompletionPercentage();

      res.json({
        success: true,
        message: 'Video progress updated',
        data: {
          completionPercentage: progress.completionPercentage,
          status: progress.status,
          videoProgress: progress.videoProgress.find(vp => vp.videoUrl === videoUrl)
        }
      });
    } catch (error) {
      console.error('Error updating video progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update video progress',
        error: error.message
      });
    }
  }

  // Update document progress
  async updateDocumentProgress(req, res) {
    try {
      const { moduleId } = req.params;
      const { documentUrl, timeSpent = 0, downloaded = false } = req.body;
      const userId = req.user._id;

      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      let progress = await Progress.findOne({
        userId,
        moduleId
      });

      if (!progress) {
        const module = await Module.findById(moduleId);
        if (!module) {
          return res.status(404).json({
            success: false,
            message: 'Module not found'
          });
        }

        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      // Update document progress
      await progress.updateDocumentProgress(documentUrl, timeSpent, downloaded);
      await progress.calculateCompletionPercentage();

      res.json({
        success: true,
        message: 'Document progress updated',
        data: {
          completionPercentage: progress.completionPercentage,
          status: progress.status,
          documentProgress: progress.documentProgress.find(dp => dp.documentUrl === documentUrl)
        }
      });
    } catch (error) {
      console.error('Error updating document progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update document progress',
        error: error.message
      });
    }
  }

  // Add time spent on module
  async addTimeSpent(req, res) {
    try {
      const { moduleId } = req.params;
      const { timeSpent } = req.body;
      const userId = req.user._id;

      if (!timeSpent || timeSpent <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid time spent is required'
        });
      }

      let progress = await Progress.findOne({
        userId,
        moduleId
      });

      if (!progress) {
        const module = await Module.findById(moduleId);
        if (!module) {
          return res.status(404).json({
            success: false,
            message: 'Module not found'
          });
        }

        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      await progress.addTimeSpent(timeSpent);
      await progress.calculateCompletionPercentage();

      res.json({
        success: true,
        message: 'Time spent updated',
        data: {
          totalTimeSpent: progress.timeSpent,
          completionPercentage: progress.completionPercentage,
          status: progress.status
        }
      });
    } catch (error) {
      console.error('Error adding time spent:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update time spent',
        error: error.message
      });
    }
  }

  // Mark module as completed manually
  async markCompleted(req, res) {
    try {
      const { moduleId } = req.params;
      const userId = req.user._id;

      const module = await Module.findById(moduleId);
      if (!module) {
        return res.status(404).json({
          success: false,
          message: 'Module not found'
        });
      }

      let progress = await Progress.findOne({
        userId,
        moduleId
      });

      if (!progress) {
        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      // Check if manual completion is allowed
      if (!module.completionCriteria.requiresManualCompletion) {
        return res.status(400).json({
          success: false,
          message: 'Module does not allow manual completion'
        });
      }

      progress.status = 'completed';
      progress.completionPercentage = 100;
      progress.completedAt = new Date();
      await progress.save();

      // Check if all modules in topic are completed
      const allModules = await Module.find({ topicId: module.topicId, status: 'published' });
      const userProgress = await Progress.find({ 
        userId, 
        topicId: module.topicId, 
        status: 'completed' 
      });

      const topicCompleted = allModules.length === userProgress.length;

      res.json({
        success: true,
        message: 'Module marked as completed',
        data: {
          moduleCompleted: true,
          topicCompleted,
          progress: {
            completionPercentage: progress.completionPercentage,
            status: progress.status,
            completedAt: progress.completedAt
          }
        }
      });
    } catch (error) {
      console.error('Error marking module as completed:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark module as completed',
        error: error.message
      });
    }
  }

  // Get user's progress for a specific module
  async getModuleProgress(req, res) {
    try {
      const { moduleId } = req.params;
      const userId = req.user._id;

      const progress = await Progress.findOne({
        userId,
        moduleId
      }).populate('moduleId', 'title type estimatedDuration completionCriteria');

      if (!progress) {
        return res.json({
          success: true,
          data: {
            status: 'not_started',
            completionPercentage: 0,
            timeSpent: 0,
            videoProgress: [],
            documentProgress: []
          }
        });
      }

      res.json({
        success: true,
        data: progress
      });
    } catch (error) {
      console.error('Error getting module progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get module progress',
        error: error.message
      });
    }
  }

  // Get user's progress for a specific topic
  async getTopicProgress(req, res) {
    try {
      const { topicId } = req.params;
      const userId = req.user._id;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Get all modules for this topic
      const modules = await Module.find({ 
        topicId: topic._id, 
        status: 'published' 
      }).sort({ order: 1 });

      // Get user's progress for all modules
      const progressRecords = await Progress.find({
        userId,
        topicId: topic._id
      });

      // Create progress map
      const progressMap = {};
      progressRecords.forEach(progress => {
        progressMap[progress.moduleId.toString()] = progress;
      });

      // Add progress info to each module
      const modulesWithProgress = modules.map(module => {
        const progress = progressMap[module._id.toString()];
        return {
          module: {
            _id: module._id,
            title: module.title,
            type: module.type,
            order: module.order,
            estimatedDuration: module.estimatedDuration
          },
          progress: progress || {
            status: 'not_started',
            completionPercentage: 0,
            timeSpent: 0,
            startedAt: null,
            completedAt: null
          },
          isCompleted: progress ? progress.status === 'completed' : false
        };
      });

      // Calculate overall progress
      const completedModules = modulesWithProgress.filter(m => m.isCompleted).length;
      const totalTimeSpent = progressRecords.reduce((sum, p) => sum + p.timeSpent, 0);
      const overallProgress = modules.length > 0 ? 
        Math.round((completedModules / modules.length) * 100) : 0;

      res.json({
        success: true,
        data: {
          topic: {
            _id: topic._id,
            title: topic.title,
            description: topic.description,
            category: topic.category,
            difficulty: topic.difficulty
          },
          progress: {
            totalModules: modules.length,
            completedModules,
            progressPercentage: overallProgress,
            totalTimeSpent,
            canTakeQuiz: overallProgress >= 100,
            isCompleted: overallProgress >= 100
          },
          modules: modulesWithProgress,
          stats: {
            averageTimePerModule: modules.length > 0 ? Math.round(totalTimeSpent / modules.length) : 0,
            estimatedTimeRemaining: modules.reduce((sum, module) => {
              const progress = progressMap[module._id.toString()];
              return sum + (progress && progress.status === 'completed' ? 0 : module.estimatedDuration * 60);
            }, 0)
          }
        }
      });
    } catch (error) {
      console.error('Error getting topic progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get topic progress',
        error: error.message
      });
    }
  }

  // Get user's overall progress across all topics
  async getUserProgress(req, res) {
    try {
      const userId = req.user._id;

      // Get all progress records for the user
      const progressRecords = await Progress.find({ userId })
        .populate('topicId', 'title category difficulty')
        .populate('moduleId', 'title type');

      // Group by topic
      const topicProgress = {};
      progressRecords.forEach(progress => {
        const topicId = progress.topicId._id.toString();
        if (!topicProgress[topicId]) {
          topicProgress[topicId] = {
            topic: progress.topicId,
            modules: [],
            totalTimeSpent: 0,
            completedModules: 0,
            totalModules: 0
          };
        }
        
        topicProgress[topicId].modules.push({
          module: progress.moduleId,
          progress: progress,
          isCompleted: progress.status === 'completed'
        });
        
        topicProgress[topicId].totalTimeSpent += progress.timeSpent;
        if (progress.status === 'completed') {
          topicProgress[topicId].completedModules++;
        }
      });

      // Get total modules for each topic and calculate percentages
      const topicIds = Object.keys(topicProgress);
      for (let topicId of topicIds) {
        const totalModules = await Module.countDocuments({ 
          topicId: topicId, 
          status: 'published' 
        });
        topicProgress[topicId].totalModules = totalModules;
        topicProgress[topicId].progressPercentage = totalModules > 0 ? 
          Math.round((topicProgress[topicId].completedModules / totalModules) * 100) : 0;
      }

      // Calculate overall statistics
      const totalTopics = topicIds.length;
      const completedTopics = Object.values(topicProgress).filter(tp => tp.progressPercentage >= 100).length;
      const totalTimeSpent = Object.values(topicProgress).reduce((sum, tp) => sum + tp.totalTimeSpent, 0);
      const totalModulesCount = Object.values(topicProgress).reduce((sum, tp) => sum + tp.totalModules, 0);
      const totalCompletedModules = Object.values(topicProgress).reduce((sum, tp) => sum + tp.completedModules, 0);

      res.json({
        success: true,
        data: {
          overallStats: {
            totalTopics,
            completedTopics,
            topicsInProgress: totalTopics - completedTopics,
            totalTimeSpent,
            totalModules: totalModulesCount,
            completedModules: totalCompletedModules,
            overallProgress: totalModulesCount > 0 ? 
              Math.round((totalCompletedModules / totalModulesCount) * 100) : 0
          },
          topicProgress: Object.values(topicProgress),
          recentActivity: progressRecords
            .sort((a, b) => b.lastAccessedAt - a.lastAccessedAt)
            .slice(0, 10)
        }
      });
    } catch (error) {
      console.error('Error getting user progress:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get user progress',
        error: error.message
      });
    }
  }

  // Add bookmark to video
  async addBookmark(req, res) {
    try {
      const { moduleId } = req.params;
      const { timestamp, note } = req.body;
      const userId = req.user._id;

      let progress = await Progress.findOne({ userId, moduleId });
      if (!progress) {
        const module = await Module.findById(moduleId);
        if (!module) {
          return res.status(404).json({
            success: false,
            message: 'Module not found'
          });
        }

        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      progress.bookmarks.push({
        timestamp,
        note,
        createdAt: new Date()
      });

      await progress.save();

      res.json({
        success: true,
        message: 'Bookmark added successfully',
        data: {
          bookmark: progress.bookmarks[progress.bookmarks.length - 1]
        }
      });
    } catch (error) {
      console.error('Error adding bookmark:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to add bookmark',
        error: error.message
      });
    }
  }

  // Update notes
  async updateNotes(req, res) {
    try {
      const { moduleId } = req.params;
      const { notes } = req.body;
      const userId = req.user._id;

      let progress = await Progress.findOne({ userId, moduleId });
      if (!progress) {
        const module = await Module.findById(moduleId);
        if (!module) {
          return res.status(404).json({
            success: false,
            message: 'Module not found'
          });
        }

        progress = new Progress({
          userId,
          topicId: module.topicId,
          moduleId: module._id
        });
      }

      progress.notes = notes;
      progress.lastAccessedAt = new Date();
      await progress.save();

      res.json({
        success: true,
        message: 'Notes updated successfully',
        data: {
          notes: progress.notes
        }
      });
    } catch (error) {
      console.error('Error updating notes:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update notes',
        error: error.message
      });
    }
  }

  // ===== ENHANCED METHODS FOR TOPIC-MODULE CONTEXT =====

  // Get module progress with topic context
  async getModuleProgressWithTopic(req, res) {
    try {
      const { topicId, moduleId } = req.params;
      const userId = req.user._id;

      const progress = await Progress.findOne({
        userId,
        topicId,
        moduleId
      }).populate('moduleId', 'title type estimatedDuration completionCriteria')
        .populate('topicId', 'title');

      if (!progress) {
        return res.json({
          success: true,
          data: {
            progress: {
              status: 'not_started',
              completionPercentage: 0,
              timeSpent: 0,
              videoProgress: [],
              documentProgress: []
            },
            completionStatus: {
              videosWatched: 0,
              documentsRead: 0,
              timeSpent: 0,
              isCompleted: false
            }
          }
        });
      }

      const completionStatus = {
        videosWatched: progress.videoProgress.filter(v => v.completed).length,
        documentsRead: progress.documentProgress.filter(d => d.accessed).length,
        timeSpent: progress.timeSpent,
        isCompleted: progress.status === 'completed'
      };

      res.json({
        success: true,
        data: {
          progress,
          completionStatus
        }
      });
    } catch (error) {
      console.error('Error getting module progress with topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get module progress',
        error: error.message
      });
    }
  }

  // Mark module complete with topic context
  async markModuleCompleteWithTopic(req, res) {
    try {
      const { topicId, moduleId } = req.params;
      const userId = req.user._id;

      const module = await Module.findById(moduleId);
      if (!module) {
        return res.status(404).json({
          success: false,
          message: 'Module not found'
        });
      }

      let progress = await Progress.findOne({
        userId,
        topicId,
        moduleId
      });

      if (!progress) {
        progress = new Progress({
          userId,
          topicId,
          moduleId
        });
      }

      // Mark as completed
      progress.status = 'completed';
      progress.completionPercentage = 100;
      progress.completedAt = new Date();
      await progress.save();

      // Check if all modules in topic are completed
      const allModules = await Module.find({ topicId, status: 'published' });
      const userProgress = await Progress.find({ 
        userId, 
        topicId, 
        status: 'completed' 
      });

      const topicCompleted = allModules.length === userProgress.length;

      res.json({
        success: true,
        message: 'Module marked as completed',
        data: {
          moduleCompleted: true,
          topicCompleted,
          progress: {
            completionPercentage: progress.completionPercentage,
            status: progress.status,
            completedAt: progress.completedAt
          }
        }
      });
    } catch (error) {
      console.error('Error marking module complete with topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to mark module as completed',
        error: error.message
      });
    }
  }

  // Update video progress with topic context
  async updateVideoProgressWithTopic(req, res) {
    try {
      const { topicId, moduleId, videoId } = req.params;
      const { watched, watchedDuration, totalDuration } = req.body;
      const userId = req.user._id;

      let progress = await Progress.findOne({
        userId,
        topicId,
        moduleId
      });

      if (!progress) {
        progress = new Progress({
          userId,
          topicId,
          moduleId
        });
      }

      // Find or create video progress entry
      let videoProgress = progress.videoProgress.find(vp => vp.videoId === videoId);
      if (!videoProgress) {
        progress.videoProgress.push({
          videoId,
          videoUrl: `video_${videoId}`, // placeholder
          watchedDuration: watchedDuration || 0,
          totalDuration: totalDuration || 0,
          completed: watched || false,
          lastWatchedAt: new Date()
        });
      } else {
        if (watchedDuration !== undefined) videoProgress.watchedDuration = watchedDuration;
        if (totalDuration !== undefined) videoProgress.totalDuration = totalDuration;
        if (watched !== undefined) videoProgress.completed = watched;
        videoProgress.lastWatchedAt = new Date();
      }

      await progress.save();
      await progress.calculateCompletionPercentage();

      res.json({
        success: true,
        message: 'Video progress updated',
        data: {
          completionPercentage: progress.completionPercentage,
          status: progress.status
        }
      });
    } catch (error) {
      console.error('Error updating video progress with topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update video progress',
        error: error.message
      });
    }
  }

  // Update resource progress with topic context
  async updateResourceProgressWithTopic(req, res) {
    try {
      const { topicId, moduleId, resourceId } = req.params;
      const { accessed, timeSpent } = req.body;
      const userId = req.user._id;

      let progress = await Progress.findOne({
        userId,
        topicId,
        moduleId
      });

      if (!progress) {
        progress = new Progress({
          userId,
          topicId,
          moduleId
        });
      }

      // Find or create document/resource progress entry
      let docProgress = progress.documentProgress.find(dp => dp.resourceId === resourceId);
      if (!docProgress) {
        progress.documentProgress.push({
          resourceId,
          documentUrl: `resource_${resourceId}`, // placeholder
          timeSpent: timeSpent || 0,
          accessed: accessed || true,
          downloaded: false,
          lastAccessedAt: new Date()
        });
      } else {
        if (accessed !== undefined) docProgress.accessed = accessed;
        if (timeSpent !== undefined) docProgress.timeSpent += timeSpent;
        docProgress.lastAccessedAt = new Date();
      }

      await progress.save();
      await progress.calculateCompletionPercentage();

      res.json({
        success: true,
        message: 'Resource progress updated',
        data: {
          completionPercentage: progress.completionPercentage,
          status: progress.status
        }
      });
    } catch (error) {
      console.error('Error updating resource progress with topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update resource progress',
        error: error.message
      });
    }
  }
}

module.exports = new ProgressController();
