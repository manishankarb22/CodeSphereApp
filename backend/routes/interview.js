const express = require('express');
const router = express.Router();
const interviewController = require('../controllers/interviewController');
const { required: authMiddleware } = require('../middleware/auth');
const { body, param, query, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
  next();
};

// GET /api/interview/topics - Get available topics
router.get('/topics', interviewController.getAvailableTopics);

// POST /api/interview/create - Create a new interview
router.post('/create',
  authMiddleware,
  [
    body('topics')
      .isArray({ min: 1 })
      .withMessage('Topics must be an array with at least one topic'),
    body('topics.*')
      .isString()
      .trim()
      .isLength({ min: 1 })
      .withMessage('Each topic must be a non-empty string'),
    body('time_limit_minutes')
      .isInt({ min: 30, max: 60 })
      .withMessage('Time limit must be 30, 45, or 60 minutes'),
    body('mode')
      .isIn(['mcq', 'written', 'mixed'])
      .withMessage('Mode must be mcq, written, or mixed'),
    body('difficulty')
      .isIn(['easy', 'medium', 'hard'])
      .withMessage('Difficulty must be easy, medium, or hard')
  ],
  handleValidationErrors,
  interviewController.createInterview
);

// GET /api/interview/history - Get user's interview history
router.get('/history',
  authMiddleware,
  [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Page must be a positive integer'),
    query('limit')
      .optional()
      .isInt({ min: 1, max: 50 })
      .withMessage('Limit must be between 1 and 50'),
    query('status')
      .optional()
      .isIn(['created', 'in_progress', 'completed', 'expired'])
      .withMessage('Invalid status filter')
  ],
  handleValidationErrors,
  interviewController.getUserInterviews
);

// GET /api/interview/stats - Get user's interview statistics
router.get('/stats',
  authMiddleware,
  interviewController.getInterviewStats
);

// GET /api/interview/:sessionId - Get interview details
router.get('/:sessionId',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  handleValidationErrors,
  interviewController.getInterview
);

// POST /api/interview/:sessionId/start - Start an interview
router.post('/:sessionId/start',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  handleValidationErrors,
  interviewController.startInterview
);

// POST /api/interview/:sessionId/next-stage - Proceed to next stage
router.post('/:sessionId/next-stage',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    body('currentStage')
      .isIn(['welcome', 'tech_check', 'warmup', 'core_interview', 'wrapup'])
      .withMessage('Invalid current stage')
  ],
  handleValidationErrors,
  interviewController.proceedToNextStage
);

// GET /api/interview/:sessionId/question/:questionId - Get a specific question
router.get('/:sessionId/question/:questionId',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    param('questionId')
      .isInt({ min: 1 })
      .withMessage('Question ID must be a positive integer')
  ],
  handleValidationErrors,
  interviewController.getQuestion
);

// POST /api/interview/:sessionId/question/:questionId/answer - Submit answer
router.post('/:sessionId/question/:questionId/answer',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    param('questionId')
      .isInt({ min: 1 })
      .withMessage('Question ID must be a positive integer'),
    body('answer')
      .isString()
      .trim()
      .isLength({ min: 1 })
      .withMessage('Answer is required and must be a non-empty string'),
    body('timeSpent')
      .optional()
      .isInt({ min: 0 })
      .withMessage('Time spent must be a non-negative integer')
  ],
  handleValidationErrors,
  interviewController.submitAnswer
);

// POST /api/interview/:sessionId/complete - Complete interview
router.post('/:sessionId/complete',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  handleValidationErrors,
  interviewController.completeInterview
);

// GET /api/interview/:sessionId/results - Get interview results
router.get('/:sessionId/results',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  handleValidationErrors,
  interviewController.getResults
);

// POST /api/interview/:sessionId/abandon - Abandon/quit interview
router.post('/:sessionId/abandon',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID'),
    body('reason')
      .optional()
      .isIn(['user_quit', 'network_issue', 'browser_closed', 'timeout', 'technical_error'])
      .withMessage('Invalid abandon reason')
  ],
  handleValidationErrors,
  interviewController.abandonInterview
);

// DELETE /api/interview/:sessionId - Delete interview (only if not started)
router.delete('/:sessionId',
  authMiddleware,
  [
    param('sessionId')
      .isUUID()
      .withMessage('Session ID must be a valid UUID')
  ],
  handleValidationErrors,
  interviewController.deleteInterview
);

module.exports = router;
