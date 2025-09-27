const express = require('express');
const router = express.Router();
const aiMentorController = require('../controllers/aiMentorController');
const { required: auth } = require('../middleware/auth');
const { body, param, query, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors for', req.method, req.url);
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    console.log('Validation errors:', JSON.stringify(errors.array(), null, 2));
    
    return res.status(400).json({
      success: false,
      error: 'Validation failed',
      details: errors.array()
    });
  }
  next();
};

// All routes require authentication
router.use(auth);

/**
 * @route   POST /api/ai-mentor/initialize
 * @desc    Initialize AI mentor for a topic/module
 * @access  Private
 */
router.post('/initialize', [
  body('topicId')
    .notEmpty()
    .withMessage('Topic ID is required')
    .isMongoId()
    .withMessage('Invalid topic ID'),
  body('moduleId')
    .optional()
    .isMongoId()
    .withMessage('Invalid module ID'),
  handleValidationErrors
], aiMentorController.initializeMentor);

/**
 * @route   GET /api/ai-mentor/mentors
 * @desc    Get user's mentors list
 * @access  Private
 */
router.get('/mentors', [
  query('activeOnly')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('activeOnly must be true or false'),
  handleValidationErrors
], aiMentorController.getUserMentors);

/**
 * @route   GET /api/ai-mentor/:mentorId
 * @desc    Get mentor information and current session
 * @access  Private
 */
router.get('/:mentorId', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.getMentor);

/**
 * @route   POST /api/ai-mentor/:mentorId/ask
 * @desc    Ask a question to the AI mentor
 * @access  Private
 */
router.post('/:mentorId/ask', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('question')
    .notEmpty()
    .withMessage('Question is required')
    .isLength({ min: 1, max: 2000 })
    .withMessage('Question must be between 1 and 2000 characters'),
  body('options')
    .optional()
    .isObject()
    .withMessage('Options must be an object'),
  body('options.urgency')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Urgency must be low, medium, or high'),
  body('options.prefersFast')
    .optional()
    .isBoolean()
    .withMessage('prefersFast must be a boolean'),
  body('options.needsVision')
    .optional()
    .isBoolean()
    .withMessage('needsVision must be a boolean'),
  handleValidationErrors
], aiMentorController.askQuestion);

/**
 * @route   GET /api/ai-mentor/:mentorId/conversation
 * @desc    Get conversation history
 * @access  Private
 */
router.get('/:mentorId/conversation', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  handleValidationErrors
], aiMentorController.getConversation);

/**
 * @route   POST /api/ai-mentor/:mentorId/study-plan
 * @desc    Generate personalized study plan
 * @access  Private
 */
router.post('/:mentorId/study-plan', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('preferences')
    .optional()
    .isObject()
    .withMessage('Preferences must be an object'),
  body('preferences.duration')
    .optional()
    .isString()
    .withMessage('Duration must be a string'),
  body('preferences.difficulty')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced'])
    .withMessage('Difficulty must be beginner, intermediate, or advanced'),
  body('preferences.focusAreas')
    .optional()
    .isArray()
    .withMessage('Focus areas must be an array'),
  body('preferences.dailyTimeCommitment')
    .optional()
    .isString()
    .withMessage('Daily time commitment must be a string'),
  handleValidationErrors
], aiMentorController.generateStudyPlan);

/**
 * @route   POST /api/ai-mentor/:mentorId/quiz
 * @desc    Generate practice quiz
 * @access  Private
 */
router.post('/:mentorId/quiz', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('difficulty')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty/null/undefined
      const validDifficulties = ['beginner', 'intermediate', 'advanced', 'medium', 'easy', 'hard', 'basic', 'expert'];
      return validDifficulties.includes(value.toLowerCase());
    })
    .withMessage('Difficulty must be one of: beginner, intermediate, advanced, medium, easy, hard, basic, expert'),
  body('questionCount')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value && value !== 0) return true; // Allow empty/null/undefined
      const num = parseInt(value);
      return !isNaN(num) && num >= 1 && num <= 50;
    })
    .withMessage('Question count must be a number between 1 and 50'),
  body('concepts')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty/null/undefined
      return Array.isArray(value);
    })
    .withMessage('Concepts must be an array'),
  body('quizType')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty/null/undefined
      const validTypes = ['multiple-choice', 'true-false', 'mixed', 'mcq', 'multipleChoice', 'trueFalse'];
      return validTypes.includes(value);
    })
    .withMessage('Quiz type must be one of: multiple-choice, true-false, mixed, mcq'),
  body('topic')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value) return true; // Allow empty/null/undefined
      return typeof value === 'string' && value.trim().length > 0;
    })
    .withMessage('Topic must be a non-empty string'),
  body('timeLimit')
    .optional({ checkFalsy: true })
    .custom((value) => {
      if (!value && value !== 0) return true; // Allow empty/null/undefined
      const num = parseInt(value);
      return !isNaN(num) && num >= 30 && num <= 3600;
    })
    .withMessage('Time limit must be a number between 30 and 3600 seconds'),
  handleValidationErrors
], aiMentorController.generateQuiz);

/**
 * @route   GET /api/ai-mentor/:mentorId/progress
 * @desc    Get learning progress analysis
 * @access  Private
 */
router.get('/:mentorId/progress', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.getProgressAnalysis);

/**
 * @route   GET /api/ai-mentor/:mentorId/suggestions
 * @desc    Get smart suggestions
 * @access  Private
 */
router.get('/:mentorId/suggestions', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  query('count')
    .optional()
    .isInt({ min: 3, max: 10 })
    .withMessage('Count must be between 3 and 10'),
  handleValidationErrors
], aiMentorController.getSmartSuggestions);

/**
 * @route   GET /api/ai-mentor/:mentorId/dashboard
 * @desc    Get mentor analytics dashboard data
 * @access  Private
 */
router.get('/:mentorId/dashboard', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.getDashboard);

/**
 * @route   GET /api/ai-mentor/:mentorId/settings
 * @desc    Get mentor settings
 * @access  Private
 */
router.get('/:mentorId/settings', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.getSettings);

/**
 * @route   PUT /api/ai-mentor/:mentorId/settings
 * @desc    Update mentor settings
 * @access  Private
 */
router.put('/:mentorId/settings', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('personality')
    .optional()
    .isObject()
    .withMessage('Personality must be an object'),
  body('personality.name')
    .optional()
    .isLength({ min: 2, max: 20 })
    .withMessage('Mentor name must be between 2 and 20 characters'),
  body('personality.style')
    .optional()
    .isIn(['friendly', 'professional', 'encouraging', 'analytical', 'creative'])
    .withMessage('Invalid personality style'),
  body('personality.responseLength')
    .optional()
    .isIn(['concise', 'detailed', 'adaptive'])
    .withMessage('Response length must be concise, detailed, or adaptive'),
  body('personality.explanation_preference')
    .optional()
    .isIn(['examples', 'analogies', 'step-by-step', 'visual', 'practical'])
    .withMessage('Invalid explanation preference'),
  body('personality.motivationLevel')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Motivation level must be low, medium, or high'),
  body('personality.useEmojis')
    .optional()
    .isBoolean()
    .withMessage('useEmojis must be a boolean'),
  body('learningPreferences')
    .optional()
    .isObject()
    .withMessage('Learning preferences must be an object'),
  body('learningPreferences.learningStyle')
    .optional()
    .isIn(['visual', 'auditory', 'kinesthetic', 'reading'])
    .withMessage('Invalid learning style'),
  body('learningPreferences.preferredDifficulty')
    .optional()
    .isIn(['beginner', 'intermediate', 'advanced'])
    .withMessage('Invalid preferred difficulty'),
  body('notifications')
    .optional()
    .isObject()
    .withMessage('Notifications must be an object'),
  body('notifications.enabled')
    .optional()
    .isBoolean()
    .withMessage('Notifications enabled must be a boolean'),
  body('notifications.frequency')
    .optional()
    .isIn(['immediate', 'daily', 'weekly'])
    .withMessage('Invalid notification frequency'),
  body('smartSuggestions')
    .optional()
    .isObject()
    .withMessage('Smart suggestions must be an object'),
  body('smartSuggestions.enabled')
    .optional()
    .isBoolean()
    .withMessage('Smart suggestions enabled must be a boolean'),
  body('smartSuggestions.frequency')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Invalid smart suggestions frequency'),
  body('aiModel')
    .optional()
    .isObject()
    .withMessage('AI model must be an object'),
  body('aiModel.primary')
    .optional()
    .isString()
    .withMessage('Primary AI model must be a string'),
  body('aiModel.fallback')
    .optional()
    .isString()
    .withMessage('Fallback AI model must be a string'),
  body('aiModel.useMultimodal')
    .optional()
    .isBoolean()
    .withMessage('useMultimodal must be a boolean'),
  handleValidationErrors
], aiMentorController.updateSettings);

/**
 * @route   POST /api/ai-mentor/:mentorId/progress/update
 * @desc    Update learning progress for a concept
 * @access  Private
 */
router.post('/:mentorId/progress/update', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('concept')
    .notEmpty()
    .withMessage('Concept is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Concept must be between 2 and 100 characters'),
  body('understanding')
    .isInt({ min: 0, max: 100 })
    .withMessage('Understanding must be between 0 and 100'),
  body('practice')
    .isInt({ min: 0, max: 100 })
    .withMessage('Practice must be between 0 and 100'),
  body('mastery')
    .isInt({ min: 0, max: 100 })
    .withMessage('Mastery must be between 0 and 100'),
  handleValidationErrors
], aiMentorController.updateLearningProgress);

/**
 * @route   POST /api/ai-mentor/:mentorId/rate
 * @desc    Rate mentor response
 * @access  Private
 */
router.post('/:mentorId/rate', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  body('messageId')
    .notEmpty()
    .withMessage('Message ID is required')
    .isString()
    .withMessage('Message ID must be a string'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),
  body('feedback')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Feedback must be less than 500 characters'),
  handleValidationErrors
], aiMentorController.rateResponse);

/**
 * @route   POST /api/ai-mentor/:mentorId/session/end
 * @desc    End mentor session
 * @access  Private
 */
router.post('/:mentorId/session/end', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.endSession);

/**
 * @route   GET /api/ai-mentor/chat-history
 * @desc    Get user's chat history across all mentors
 * @access  Private
 */
router.get('/chat-history', [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be a non-negative integer'),
  query('includeMessages')
    .optional()
    .isIn(['true', 'false'])
    .withMessage('includeMessages must be true or false'),
  query('sortBy')
    .optional()
    .isIn(['lastActivity', 'messageCount', 'topicTitle'])
    .withMessage('sortBy must be lastActivity, messageCount, or topicTitle'),
  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('sortOrder must be asc or desc'),
  query('search')
    .optional()
    .isLength({ max: 100 })
    .withMessage('Search query must be less than 100 characters'),
  handleValidationErrors
], aiMentorController.getChatHistory);

/**
 * @route   GET /api/ai-mentor/chat-history/export
 * @desc    Export user's chat history in different formats
 * @access  Private
 */
router.get('/chat-history/export', [
  query('format')
    .optional()
    .isIn(['json', 'csv'])
    .withMessage('Format must be json or csv'),
  query('mentorId')
    .optional()
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.exportChatHistory);

/**
 * @route   DELETE /api/ai-mentor/:mentorId
 * @desc    Deactivate mentor
 * @access  Private
 */
router.delete('/:mentorId', [
  param('mentorId')
    .isMongoId()
    .withMessage('Invalid mentor ID'),
  handleValidationErrors
], aiMentorController.deactivateMentor);

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error('AI Mentor Routes Error:', error);
  
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Validation error',
      details: error.message
    });
  }
  
  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      error: 'Invalid ID format'
    });
  }
  
  return res.status(500).json({
    success: false,
    error: 'Internal server error'
  });
});

module.exports = router;
