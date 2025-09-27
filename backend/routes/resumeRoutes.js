const express = require('express');
const ResumeController = require('../controllers/resumeController');
const { required: auth } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all routes
router.use(auth);

// Upload and analyze resume
router.post(
  '/analyze',
  ResumeController.getMulterConfig(),
  async (req, res) => {
    try {
      await ResumeController.analyzeResume(req, res);
    } catch (error) {
      console.error('Resume analysis route error:', error);
      
      // Handle multer errors
      if (error.code === 'LIMIT_FILE_SIZE') {
        return res.status(413).json({
          success: false,
          message: 'File too large. Please select a resume file smaller than 10MB.'
        });
      }
      
      if (error.message.includes('Unsupported file type')) {
        return res.status(415).json({
          success: false,
          message: error.message
        });
      }
      
      res.status(500).json({
        success: false,
        message: 'File upload failed',
        error: error.message
      });
    }
  }
);

// Get analysis history
router.get('/history', ResumeController.getAnalysisHistory);

// Get specific analysis by ID
router.get('/analysis/:analysisId', ResumeController.getAnalysisById);

// Delete analysis
router.delete('/analysis/:analysisId', ResumeController.deleteAnalysis);

// Get user analytics
router.get('/analytics', ResumeController.getUserAnalytics);

// Re-analyze existing resume
router.post('/reanalyze/:analysisId', ResumeController.reanalyzeResume);

// Submit feedback for analysis
router.post('/feedback/:analysisId', ResumeController.submitFeedback);

// Compare multiple resumes
router.post('/compare', ResumeController.compareResumes);

// === Enhanced Analysis Endpoints ===

// Enhanced ATS compatibility analysis with platform-specific optimization
router.get('/analysis/:analysisId/ats', ResumeController.analyzeATSCompatibility);

// Career intelligence and market analysis
router.get('/analysis/:analysisId/career-intelligence', ResumeController.getCareerIntelligence);

// Market insights and salary intelligence (no resume required)
router.get('/market-insights', ResumeController.getMarketInsights);

// Skills gap analysis
router.get('/analysis/:analysisId/skills-gap', ResumeController.analyzeSkillsGap);

// Enhanced comprehensive analysis
router.get('/analysis/:analysisId/enhanced', ResumeController.getEnhancedAnalysis);

// Batch analysis for multiple resumes
router.post('/batch-analyze', ResumeController.batchAnalyzeResumes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Resume analysis service is healthy',
    timestamp: new Date().toISOString()
  });
});

// Error handling middleware for this router
router.use((error, req, res, next) => {
  console.error('Resume routes error:', error);
  
  if (error.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors: Object.values(error.errors).map(err => err.message)
    });
  }
  
  if (error.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid ID format'
    });
  }
  
  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'Duplicate entry'
    });
  }
  
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

module.exports = router;
