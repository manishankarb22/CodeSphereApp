const express = require('express');
const multer = require('multer');
const path = require('path');
const router = express.Router();
const { required: auth } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  changePassword,
  uploadProfilePicture,
  getProfilePicture,
  deleteProfilePicture,
  uploadResume,
  getResume,
  getUserStats,
  deleteAccount,
  updateNotificationPreferences,
  getNotificationPreferences,
  getQuizHistory,
  getExaminationHistory,
  getCertificates,
  getSecurityInfo,
  getEnhancedStats
} = require('../controllers/profileController');

// Multer configuration for file uploads (Memory storage for binary data)
const imageFileFilter = (req, file, cb) => {
  // Accept only image files
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed'), false);
  }
};

const pdfFileFilter = (req, file, cb) => {
  // Accept only PDF files for resume
  if (file.mimetype === 'application/pdf') {
    cb(null, true);
  } else {
    cb(new Error('Only PDF files are allowed for resume uploads'), false);
  }
};

const uploadImage = multer({
  storage: multer.memoryStorage(),
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit for images
  }
});

const uploadPDF = multer({
  storage: multer.memoryStorage(),
  fileFilter: pdfFileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit for PDFs
  }
});

// Validation middleware functions
const validateProfileUpdate = (req, res, next) => {
  const { name, phoneNumber, bio, year } = req.body;
  
  // Validate name
  if (name !== undefined && (typeof name !== 'string' || name.trim().length === 0)) {
    return res.status(400).json({
      success: false,
      message: 'Name must be a non-empty string'
    });
  }
  
  // Validate phone number
  if (phoneNumber !== undefined && phoneNumber !== '') {
    const phoneRegex = /^[0-9]{10}$/;
    if (!phoneRegex.test(phoneNumber)) {
      return res.status(400).json({
        success: false,
        message: 'Phone number must be a valid 10-digit number'
      });
    }
  }
  
  // Validate bio length (updated to 1000 characters)
  if (bio !== undefined && bio.length > 1000) {
    return res.status(400).json({
      success: false,
      message: 'Bio cannot exceed 1000 characters'
    });
  }
  
  // Validate year
  if (year !== undefined && year !== '') {
    const currentYear = new Date().getFullYear();
    if (!Number.isInteger(year) || year < 1 || year > 4) {
      return res.status(400).json({
        success: false,
        message: 'Year must be between 1 and 4'
      });
    }
  }
  
  next();
};

const validatePasswordChange = (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  
  if (!currentPassword || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Current password and new password are required'
    });
  }
  
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Passwords must be strings'
    });
  }
  
  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 6 characters long'
    });
  }
  
  if (currentPassword === newPassword) {
    return res.status(400).json({
      success: false,
      message: 'New password must be different from current password'
    });
  }
  
  next();
};

const validateDeleteAccount = (req, res, next) => {
  const { password } = req.body;
  
  if (!password) {
    return res.status(400).json({
      success: false,
      message: 'Password is required to delete account'
    });
  }
  
  if (typeof password !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Password must be a string'
    });
  }
  
  next();
};

// Debug route to test if profile routes are working
router.get('/debug', (req, res) => {
  res.json({
    success: true,
    message: 'Profile routes are working',
    timestamp: new Date().toISOString()
  });
});

// Profile routes

// @route   GET /api/profile
// @desc    Get user profile
// @access  Private
router.get('/', auth, getProfile);

// @route   PUT /api/profile
// @desc    Update user profile
// @access  Private
router.put('/', auth, validateProfileUpdate, updateProfile);

// @route   POST /api/profile/change-password
// @desc    Change user password
// @access  Private
router.post('/change-password', auth, validatePasswordChange, changePassword);

// @route   POST /api/profile/upload-picture
// @desc    Upload profile picture (Binary storage)
// @access  Private
router.post('/upload-picture', auth, uploadImage.single('profilePicture'), uploadProfilePicture);

// @route   GET /api/profile/picture/:userId
// @desc    Get profile picture
// @access  Public
router.get('/picture/:userId', getProfilePicture);

// @route   DELETE /api/profile/picture
// @desc    Delete profile picture
// @access  Private
router.delete('/picture', auth, deleteProfilePicture);

// @route   POST /api/profile/upload-resume
// @desc    Upload resume/CV
// @access  Private
router.post('/upload-resume', auth, uploadPDF.single('resume'), uploadResume);

// @route   GET /api/profile/resume/:userId
// @desc    Get resume/CV
// @access  Private
router.get('/resume/:userId', auth, getResume);

// @route   GET /api/profile/stats
// @desc    Get user statistics
// @access  Private
router.get('/stats', auth, getUserStats);

// @route   PUT /api/profile/notifications
// @desc    Update notification preferences
// @access  Private
router.put('/notifications', auth, updateNotificationPreferences);

// @route   GET /api/profile/notifications
// @desc    Get notification preferences
// @access  Private
router.get('/notifications', auth, getNotificationPreferences);

// Enhanced Profile Data Routes

// @route   GET /api/profile/quiz-history
// @desc    Get user's quiz history
// @access  Private
router.get('/quiz-history', auth, getQuizHistory);

// @route   GET /api/profile/examinations
// @desc    Get user's examination history
// @access  Private
router.get('/examinations', auth, getExaminationHistory);

// @route   GET /api/profile/security
// @desc    Get user security information
// @access  Private
router.get('/security', auth, getSecurityInfo);

// @route   GET /api/profile/enhanced-stats
// @desc    Get enhanced user statistics
// @access  Private
router.get('/enhanced-stats', auth, getEnhancedStats);

// Import existing certificate service for consistency
const certificateService = require('../services/certificateService');

// @route   GET /api/certificates/user
// @desc    Get user's certificates (alias for consistency with frontend)
// @access  Private
router.get('/certificates', auth, async (req, res) => {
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

// @route   DELETE /api/profile
// @desc    Delete user account
// @access  Private
router.delete('/', auth, validateDeleteAccount, deleteAccount);

// Error handling middleware for multer
router.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File size too large. Maximum size is 5MB for images and 10MB for PDFs'
      });
    }
    if (error.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        message: 'Unexpected file field'
      });
    }
  }
  
  if (error.message === 'Only image files are allowed') {
    return res.status(400).json({
      success: false,
      message: 'Only image files are allowed'
    });
  }
  
  if (error.message === 'Only PDF files are allowed for resume uploads') {
    return res.status(400).json({
      success: false,
      message: 'Only PDF files are allowed for resume uploads'
    });
  }
  
  next(error);
});

module.exports = router;
