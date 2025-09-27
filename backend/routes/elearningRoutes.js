const express = require('express');
const router = express.Router();
const { body } = require('express-validator');

// Import controllers
const topicsController = require('../controllers/topicsController');
const progressController = require('../controllers/progressController');
const quizController = require('../controllers/quizController');
const certificateService = require('../services/certificateService');

// Import middleware
const auth = require('../middleware/auth');

// Validation middleware
const topicValidation = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('category').isIn(['programming', 'design', 'business', 'science', 'mathematics', 'other'])
    .withMessage('Invalid category'),
  body('difficulty').isIn(['beginner', 'intermediate', 'advanced'])
    .withMessage('Invalid difficulty level'),
  body('estimatedDuration').isNumeric().withMessage('Estimated duration must be a number')
];

const moduleValidation = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('type').isIn(['intro', 'video', 'document', 'quiz', 'assignment', 'interactive'])
    .withMessage('Invalid module type'),
  body('estimatedDuration').isNumeric().withMessage('Estimated duration must be a number')
];

const progressValidation = [
  body('videoUrl').optional().isURL().withMessage('Invalid video URL'),
  body('documentUrl').optional().isURL().withMessage('Invalid document URL'),
  body('timeSpent').optional().isNumeric().withMessage('Time spent must be a number')
];

// ===== TOPIC ROUTES =====

// Get all topics (public)
router.get('/topics', auth.verifyOptional, topicsController.getTopics);

// Get single topic with modules
router.get('/topics/:topicId', auth.verifyOptional, topicsController.getTopic);

// Get topic statistics (admin)
router.get('/topics/:topicId/stats', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  topicsController.getTopicStats);

// Create topic (admin/instructor)
router.post('/topics', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  topicValidation, topicsController.createTopic);

// Update topic (admin/instructor)
router.put('/topics/:topicId', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  topicValidation, topicsController.updateTopic);

// Delete topic (admin/instructor)
router.delete('/topics/:topicId', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  topicsController.deleteTopic);

// Get categories
router.get('/categories', topicsController.getCategories);

// ===== MODULE ROUTES =====

// Get topic modules
router.get('/topics/:topicId/modules', auth.verifyOptional, topicsController.getTopicModules);

// Create module for topic (admin/instructor)
router.post('/topics/:topicId/modules', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  moduleValidation, topicsController.createModule);

// ===== PROGRESS ROUTES =====

// Start module session
router.post('/progress/modules/:moduleId/start', auth.verifyToken, progressController.startModule);

// End module session
router.post('/progress/modules/:moduleId/end', auth.verifyToken, progressController.endModule);

// Update video progress
router.post('/progress/modules/:moduleId/video', auth.verifyToken, 
  [
    body('videoUrl').isURL().withMessage('Valid video URL is required'),
    body('watchedDuration').isNumeric().withMessage('Watched duration must be a number'),
    body('totalDuration').isNumeric().withMessage('Total duration must be a number')
  ],
  progressController.updateVideoProgress);

// Update document progress
router.post('/progress/modules/:moduleId/document', auth.verifyToken,
  [
    body('documentUrl').isURL().withMessage('Valid document URL is required'),
    body('timeSpent').optional().isNumeric().withMessage('Time spent must be a number'),
    body('downloaded').optional().isBoolean().withMessage('Downloaded must be a boolean')
  ],
  progressController.updateDocumentProgress);

// Add time spent
router.post('/progress/modules/:moduleId/time', auth.verifyToken,
  [body('timeSpent').isNumeric().withMessage('Time spent must be a number')],
  progressController.addTimeSpent);

// Mark module as completed
router.post('/progress/modules/:moduleId/complete', auth.verifyToken, progressController.markCompleted);

// Get module progress
router.get('/progress/modules/:moduleId', auth.verifyToken, progressController.getModuleProgress);

// Get topic progress
router.get('/progress/topics/:topicId', auth.verifyToken, progressController.getTopicProgress);

// Get user's overall progress
router.get('/progress/user', auth.verifyToken, progressController.getUserProgress);

// ===== ENHANCED MODULE PROGRESS ROUTES =====

// Get module progress with topic context
router.get('/progress/topics/:topicId/modules/:moduleId', auth.verifyToken, progressController.getModuleProgressWithTopic);

// Mark module complete with topic context
router.post('/progress/topics/:topicId/modules/:moduleId/complete', auth.verifyToken, progressController.markModuleCompleteWithTopic);

// Update video progress with topic context
router.post('/progress/topics/:topicId/modules/:moduleId/videos/:videoId', auth.verifyToken,
  [
    body('watched').optional().isBoolean().withMessage('Watched must be a boolean'),
    body('watchedDuration').optional().isNumeric().withMessage('Watched duration must be a number'),
    body('totalDuration').optional().isNumeric().withMessage('Total duration must be a number')
  ],
  progressController.updateVideoProgressWithTopic);

// Update resource progress with topic context
router.post('/progress/topics/:topicId/modules/:moduleId/resources/:resourceId', auth.verifyToken,
  [
    body('accessed').optional().isBoolean().withMessage('Accessed must be a boolean'),
    body('timeSpent').optional().isNumeric().withMessage('Time spent must be a number')
  ],
  progressController.updateResourceProgressWithTopic);

// Add bookmark
router.post('/progress/modules/:moduleId/bookmark', auth.verifyToken,
  [
    body('timestamp').isNumeric().withMessage('Timestamp must be a number'),
    body('note').optional().isString().withMessage('Note must be a string')
  ],
  progressController.addBookmark);

// Update notes
router.put('/progress/modules/:moduleId/notes', auth.verifyToken,
  [body('notes').isString().withMessage('Notes must be a string')],
  progressController.updateNotes);

// ===== QUIZ ROUTES =====

// Generate quiz for topic
router.post('/topics/:topicId/quiz/generate', auth.verifyToken,
  [
    body('questionsCount').optional().isInt({ min: 5, max: 50 }).withMessage('Questions count must be between 5-50'),
    body('difficulty').optional().isIn(['easy', 'medium', 'hard', 'mixed']).withMessage('Invalid difficulty'),
    body('regenerate').optional().isBoolean().withMessage('Regenerate must be a boolean')
  ],
  quizController.generateQuiz);

// Get quiz for topic
router.get('/topics/:topicId/quiz', auth.verifyToken, quizController.getQuiz);

// Start quiz attempt
router.post('/topics/:topicId/quiz/start', auth.verifyToken, quizController.startAttempt);


// Submit answer to question
router.post('/quiz/attempts/:attemptId/answer', auth.verifyToken,
  [
    body('questionId').notEmpty().withMessage('Question ID is required'),
    body('answer').notEmpty().withMessage('Answer is required'),
    body('timeSpent').optional().isNumeric().withMessage('Time spent must be a number')
  ],
  quizController.submitAnswer);

// Submit quiz attempt
router.post('/quiz/attempts/:attemptId/submit', auth.verifyToken, quizController.submitAttempt);

// Get attempt results
router.get('/quiz/attempts/:attemptId/results', auth.verifyToken, quizController.getAttemptResults);

// Get quiz history for topic
router.get('/topics/:topicId/quiz/history', auth.verifyToken, quizController.getQuizHistory);

// Admin: Get quiz analytics
router.get('/quiz/:quizId/analytics', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  quizController.getQuizAnalytics);

// Admin: Regenerate specific questions
router.post('/quiz/:quizId/regenerate', auth.verifyToken, auth.requireRole(['admin', 'instructor']),
  [body('questionIds').isArray().withMessage('Question IDs must be an array')],
  quizController.regenerateQuestions);

// Admin: Validate quiz quality
router.get('/quiz/:quizId/validate', auth.verifyToken, auth.requireRole(['admin', 'instructor']), 
  quizController.validateQuiz);

// ===== CERTIFICATE ROUTES =====

// Generate certificate for quiz attempt
router.post('/quiz/attempts/:attemptId/certificate/generate', auth.verifyToken, async (req, res) => {
  try {
    const { attemptId } = req.params;
    console.log('Generating certificate for attempt:', attemptId);
    
    const result = await certificateService.generateCertificateForAttempt(attemptId, req.user._id);
    
    if (result.success) {
      res.json({
        success: true,
        data: {
          certificateUrl: result.certificateUrl,
          certificateId: result.certificateId,
          downloadUrl: result.downloadUrl
        }
      });
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    console.error('Error generating certificate for attempt:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate certificate',
      error: error.message
    });
  }
});

// Get certificate for quiz attempt
router.get('/quiz/attempts/:attemptId/certificate', auth.verifyToken, async (req, res) => {
  try {
    const { attemptId } = req.params;
    const result = await certificateService.getCertificateByAttempt(attemptId, req.user._id);
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get certificate',
      error: error.message
    });
  }
});

// Get user's certificates
router.get('/certificates', auth.verifyToken, async (req, res) => {
  try {
    const result = await certificateService.getUserCertificates(req.user._id, {
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      sort: req.query.sort ? JSON.parse(req.query.sort) : undefined
    });

    if (result.success) {
      res.json({
        success: true,
        data: result
      });
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to get certificates',
      error: error.message
    });
  }
});

// Download certificate PDF
router.get('/certificates/:certificateId/download', auth.verifyToken, async (req, res) => {
  try {
    const { certificateId } = req.params;
    const { mobile } = req.query; // Check if request is from mobile
    const result = await certificateService.getCertificate(certificateId, req.user._id);

    if (!result.success) {
      return res.status(404).json(result);
    }

    if (!result.pdfFilePath) {
      return res.status(404).json({
        success: false,
        message: 'Certificate PDF not found'
      });
    }

    // Set headers for PDF download with mobile optimization
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', result.certificate.pdf?.size || 0);
    
    // Mobile-specific headers for better document handling
    if (mobile === 'true') {
      res.setHeader('Content-Disposition', `inline; filename="certificate_${result.certificate.certificateId}.pdf"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Accept-Ranges', 'bytes');
    } else {
      res.setHeader('Content-Disposition', `attachment; filename="certificate_${result.certificate.certificateId}.pdf"`);
    }
    
    // Stream the PDF file
    const fs = require('fs');
    if (fs.existsSync(result.pdfFilePath)) {
      const stream = fs.createReadStream(result.pdfFilePath);
      stream.pipe(res);
      
      stream.on('error', (error) => {
        console.error('Error streaming PDF:', error);
        if (!res.headersSent) {
          res.status(500).json({ success: false, message: 'Error streaming PDF' });
        }
      });
    } else if (result.certificate.pdf?.data) {
      // Fallback to binary data from database
      res.send(result.certificate.pdf.data);
    } else {
      res.status(404).json({
        success: false,
        message: 'Certificate PDF not available'
      });
    }

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to download certificate',
      error: error.message
    });
  }
});

// Public certificate verification
router.get('/verify-certificate/:verificationCode', async (req, res) => {
  try {
    const { verificationCode } = req.params;
    const result = await certificateService.verifyCertificate(verificationCode);
    res.json(result);
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Verification failed',
      error: error.message
    });
  }
});

// Admin: Revoke certificate
router.post('/certificates/:certificateId/revoke', auth.verifyToken, auth.requireRole(['admin']),
  [
    body('reason').notEmpty().withMessage('Reason is required')
  ],
  async (req, res) => {
    try {
      const { certificateId } = req.params;
      const { reason } = req.body;
      
      const result = await certificateService.revokeCertificate(certificateId, req.user._id, reason);
      
      if (result.success) {
        res.json(result);
      } else {
        res.status(400).json(result);
      }
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to revoke certificate',
        error: error.message
      });
    }
  });

// Mobile-specific certificate download endpoint
router.get('/quiz/attempts/:attemptId/certificate/download', auth.verifyToken, async (req, res) => {
  try {
    const { attemptId } = req.params;
    const result = await certificateService.getCertificateByAttempt(attemptId, req.user._id);

    if (!result.success) {
      return res.status(404).json(result);
    }

    if (!result.pdfFilePath && !result.certificate.pdf?.data) {
      return res.status(404).json({
        success: false,
        message: 'Certificate PDF not found'
      });
    }

    // Set mobile-optimized headers for PDF
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename="certificate_${result.certificate.certificateId}.pdf"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    
    if (result.certificate.pdf?.size) {
      res.setHeader('Content-Length', result.certificate.pdf.size);
    }

    // Try file first, then fallback to database
    const fs = require('fs');
    if (result.pdfFilePath && fs.existsSync(result.pdfFilePath)) {
      const stream = fs.createReadStream(result.pdfFilePath);
      stream.pipe(res);
      
      stream.on('error', (error) => {
        console.error('Error streaming PDF:', error);
        if (!res.headersSent && result.certificate.pdf?.data) {
          // Fallback to binary data
          res.send(result.certificate.pdf.data);
        } else if (!res.headersSent) {
          res.status(500).json({ success: false, message: 'Error streaming PDF' });
        }
      });
    } else if (result.certificate.pdf?.data) {
      // Serve from database binary data
      res.send(result.certificate.pdf.data);
    } else {
      res.status(404).json({
        success: false,
        message: 'Certificate PDF not available'
      });
    }

  } catch (error) {
    console.error('Error downloading certificate:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to download certificate',
      error: error.message
    });
  }
});

// Admin: Generate batch certificates
router.post('/topics/:topicId/certificates/batch', auth.verifyToken, auth.requireRole(['admin', 'instructor']),
  [body('userIds').isArray().withMessage('User IDs must be an array')],
  async (req, res) => {
    try {
      const { topicId } = req.params;
      const { userIds } = req.body;
      
      const result = await certificateService.generateBatchCertificates(topicId, userIds);
      res.json(result);
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to generate batch certificates',
        error: error.message
      });
    }
  });

// ===== AI MENTOR ROUTES =====

// Get AI mentor response (placeholder for future implementation)
router.post('/ai-mentor/chat', auth.verifyToken,
  [
    body('question').notEmpty().withMessage('Question is required'),
    body('context').optional().isObject().withMessage('Context must be an object')
  ],
  async (req, res) => {
    try {
      // TODO: Implement AI mentor chat functionality
      res.json({
        success: true,
        message: 'AI Mentor feature coming soon!',
        data: {
          response: "I'm here to help! This feature is currently under development.",
          suggestions: [
            "Review the module content carefully",
            "Practice the concepts with examples",
            "Take notes on key points",
            "Ask specific questions about topics you find challenging"
          ]
        }
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'AI Mentor temporarily unavailable',
        error: error.message
      });
    }
  });

module.exports = router;
