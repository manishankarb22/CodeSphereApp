const Topic = require('../models/Topic');
const Module = require('../models/Module');
const Progress = require('../models/Progress');
const Quiz = require('../models/Quiz');
const { validationResult } = require('express-validator');

class TopicsController {
  // Get all published topics with pagination and filtering
  async getTopics(req, res) {
    try {
      const {
        page = 1,
        limit = 10,
        category,
        difficulty,
        search,
        sort = '-createdAt'
      } = req.query;

      const filter = { status: 'published' };

      // Add category filter
      if (category) {
        filter.category = category;
      }

      // Add difficulty filter
      if (difficulty) {
        filter.difficulty = difficulty;
      }

      // Add search filter
      if (search) {
        filter.$text = { $search: search };
      }

      const options = {
        page: parseInt(page),
        limit: parseInt(limit),
        sort,
        populate: {
          path: 'createdBy',
          select: 'name email'
        }
      };

      const topics = await Topic.paginate(filter, options);

      // Add module information and progress for all topics
      const enrichedTopics = await Promise.all(
        topics.docs.map(async (topic) => {
          const modules = await Module.find({ topicId: topic._id, status: 'published' });
          let completedModules = 0;
          let progressPercentage = 0;

          if (req.user) {
            const userProgress = await Progress.find({ userId: req.user._id, topicId: topic._id });
            completedModules = userProgress.filter(p => p.status === 'completed').length;
            progressPercentage = modules.length > 0 ? 
              Math.round((completedModules / modules.length) * 100) : 0;
          }

          // Transform to match frontend expected format
          return {
            _id: topic._id.toString(),
            title: topic.title,
            description: topic.description,
            category: topic.category,
            difficulty: topic.difficulty,
            estimatedDuration: topic.estimatedDuration,
            totalModules: modules.length,
            completedModules,
            progressPercentage,
            stats: {
              averageRating: topic.stats?.averageRating || 0,
              totalEnrollments: topic.stats?.totalEnrollments || 0,
              completionRate: topic.stats?.completionRate || 0
            },
            prerequisites: topic.prerequisites || [],
            tags: topic.tags || [],
            createdAt: topic.createdAt,
            updatedAt: topic.updatedAt,
            // Add modules with detailed info if requested
            modules: modules.map(module => ({
              id: module._id.toString(),
              title: module.title,
              description: module.description,
              duration: module.estimatedDuration,
              topics: module.content?.keyPoints || [],
              type: module.type,
              order: module.order
            }))
          };
        })
      );

      res.json({
        success: true,
        data: {
          docs: enrichedTopics,
          totalDocs: topics.totalDocs,
          limit: topics.limit,
          page: topics.page,
          totalPages: topics.totalPages,
          hasNextPage: topics.hasNextPage,
          hasPrevPage: topics.hasPrevPage
        }
      });
    } catch (error) {
      console.error('Error fetching topics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch topics',
        error: error.message
      });
    }
  }

  // Get single topic with modules
  async getTopic(req, res) {
    try {
      const { topicId } = req.params;
      console.log('=== getTopic Debug ===');
      console.log('req.params:', req.params);
      console.log('topicId:', topicId);
      console.log('topicId type:', typeof topicId);
      console.log('topicId length:', topicId ? topicId.length : 'undefined');
      console.log('===================');

      const topic = await Topic.findById(topicId)
        .populate('createdBy', 'name email');

      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      if (topic.status !== 'published' && (!req.user || topic.createdBy._id.toString() !== req.user._id.toString())) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to unpublished topic'
        });
      }

      // Get modules
      const modules = await Module.find({ 
        topicId: topic._id, 
        status: 'published' 
      }).sort({ order: 1 });

      // If user is authenticated, add progress information
      let userProgress = null;
      let moduleProgress = {};
      
      if (req.user) {
        userProgress = await Progress.find({ 
          userId: req.user._id, 
          topicId: topic._id 
        });

        // Create a map of module progress
        userProgress.forEach(progress => {
          moduleProgress[progress.moduleId.toString()] = progress;
        });
      }

      // Add progress info to modules
      const modulesWithProgress = modules.map(module => {
        const progress = moduleProgress[module._id.toString()];
        return {
          ...module._doc,
          userProgress: progress || null,
          isCompleted: progress ? progress.status === 'completed' : false,
          completionPercentage: progress ? progress.completionPercentage : 0
        };
      });

      // Calculate overall progress
      const completedModules = modulesWithProgress.filter(m => m.isCompleted).length;
      const overallProgress = modules.length > 0 ? 
        Math.round((completedModules / modules.length) * 100) : 0;

      res.json({
        success: true,
        data: {
          topic,
          modules: modulesWithProgress,
          progress: {
            totalModules: modules.length,
            completedModules,
            progressPercentage: overallProgress,
            canTakeQuiz: overallProgress >= 100
          }
        }
      });
    } catch (error) {
      console.error('Error fetching topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch topic',
        error: error.message
      });
    }
  }

  // Create new topic (admin/instructor only)
  async createTopic(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const topicData = {
        ...req.body,
        createdBy: req.user._id
      };

      const topic = new Topic(topicData);
      await topic.save();

      await topic.populate('createdBy', 'name email');

      res.status(201).json({
        success: true,
        message: 'Topic created successfully',
        data: topic
      });
    } catch (error) {
      console.error('Error creating topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create topic',
        error: error.message
      });
    }
  }

  // Update topic
  async updateTopic(req, res) {
    try {
      const { topicId } = req.params;
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check permissions
      if (topic.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this topic'
        });
      }

      Object.assign(topic, req.body);
      topic.updatedAt = new Date();
      await topic.save();

      await topic.populate('createdBy', 'name email');

      res.json({
        success: true,
        message: 'Topic updated successfully',
        data: topic
      });
    } catch (error) {
      console.error('Error updating topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update topic',
        error: error.message
      });
    }
  }

  // Delete topic
  async deleteTopic(req, res) {
    try {
      const { topicId } = req.params;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check permissions
      if (topic.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this topic'
        });
      }

      // Check if topic has modules
      const moduleCount = await Module.countDocuments({ topicId: topic._id });
      if (moduleCount > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete topic with modules. Delete modules first.'
        });
      }

      await Topic.findByIdAndDelete(topicId);

      res.json({
        success: true,
        message: 'Topic deleted successfully'
      });
    } catch (error) {
      console.error('Error deleting topic:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete topic',
        error: error.message
      });
    }
  }

  // Get topic modules
  async getTopicModules(req, res) {
    try {
      const { topicId } = req.params;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      const modules = await Module.find({ 
        topicId: topic._id,
        status: 'published' 
      }).sort({ order: 1 });

      // Add progress information if user is authenticated
      if (req.user) {
        const userProgress = await Progress.find({ 
          userId: req.user._id, 
          topicId: topic._id 
        });

        const progressMap = {};
        userProgress.forEach(progress => {
          progressMap[progress.moduleId.toString()] = progress;
        });

        const modulesWithProgress = modules.map(module => {
          const progress = progressMap[module._id.toString()];
          return {
            ...module._doc,
            userProgress: progress || null,
            isCompleted: progress ? progress.status === 'completed' : false,
            completionPercentage: progress ? progress.completionPercentage : 0
          };
        });

        return res.json({
          success: true,
          data: modulesWithProgress
        });
      }

      res.json({
        success: true,
        data: modules
      });
    } catch (error) {
      console.error('Error fetching topic modules:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch topic modules',
        error: error.message
      });
    }
  }

  // Create module for topic
  async createModule(req, res) {
    try {
      const { topicId } = req.params;
      const errors = validationResult(req);

      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      // Check permissions
      if (topic.createdBy.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to create modules for this topic'
        });
      }

      // Auto-assign order if not provided
      if (!req.body.order) {
        const lastModule = await Module.findOne({ topicId }).sort({ order: -1 });
        req.body.order = lastModule ? lastModule.order + 1 : 1;
      }

      const moduleData = {
        ...req.body,
        topicId: topic._id
      };

      const module = new Module(moduleData);
      await module.save();

      res.status(201).json({
        success: true,
        message: 'Module created successfully',
        data: module
      });
    } catch (error) {
      console.error('Error creating module:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to create module',
        error: error.message
      });
    }
  }

  // Get categories
  async getCategories(req, res) {
    try {
      const categories = await Topic.distinct('category', { status: 'published' });
      
      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch categories',
        error: error.message
      });
    }
  }

  // Get topic statistics
  async getTopicStats(req, res) {
    try {
      const { topicId } = req.params;

      const topic = await Topic.findById(topicId);
      if (!topic) {
        return res.status(404).json({
          success: false,
          message: 'Topic not found'
        });
      }

      const [
        moduleCount,
        totalEnrollments,
        completedCount,
        averageProgress
      ] = await Promise.all([
        Module.countDocuments({ topicId: topic._id, status: 'published' }),
        Progress.distinct('userId', { topicId: topic._id }),
        Progress.countDocuments({ topicId: topic._id, status: 'completed' }),
        Progress.aggregate([
          { $match: { topicId: topic._id } },
          { $group: { _id: null, avgProgress: { $avg: '$completionPercentage' } } }
        ])
      ]);

      const stats = {
        totalModules: moduleCount,
        totalEnrollments: totalEnrollments.length,
        completedCount,
        completionRate: totalEnrollments.length > 0 ? 
          Math.round((completedCount / totalEnrollments.length) * 100) : 0,
        averageProgress: averageProgress.length > 0 ? 
          Math.round(averageProgress[0].avgProgress) : 0
      };

      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching topic stats:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch topic statistics',
        error: error.message
      });
    }
  }
}

module.exports = new TopicsController();
