const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
// @desc    Get user profile
// @route   GET /api/profile
// @access  Private
const getProfile = async (req, res) => {
  try {
    const user = req.user;

    // Create profile response with enhanced fields
    const profile = {
      id: user._id,
      name: user.name,
      email: user.email,
      phoneNumber: user.phoneNumber || '',
      location: user.location || {},
      education: user.education || {},
      experience: user.experience || {},
      personalInfo: user.personalInfo || {},
      contactInfo: user.contactInfo || {},
      professionalInfo: user.professionalInfo || {},
      college: user.college || '',
      branch: user.branch || '',
      year: user.year || '',
      skills: user.skills || [],
      bio: user.bio || '',
      hasProfilePicture: !!(user.profilePicture && user.profilePicture.data),
      profilePictureUrl: (user.profilePicture && user.profilePicture.data) ? `/api/profile/picture/${user._id}` : null,
      socialLinks: user.socialLinks || {},
      preferences: user.preferences || {
        emailNotifications: true,
        pushNotifications: true,
        theme: 'system'
      },
      profileCompleted: user.profileCompleted || false,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
      lastLogin: user.lastLogin
    };

    res.json({
      success: true,
      message: 'Profile retrieved successfully',
      data: profile
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving profile'
    });
  }
};

// @desc    Update user profile
// @route   PUT /api/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const updateData = req.body;

    // Fields that can be updated
    const allowedFields = [
      'name', 'phoneNumber', 'location', 'education', 'experience',
      'personalInfo', 'contactInfo', 'professionalInfo', 'college', 'branch', 
      'year', 'skills', 'bio', 'socialLinks', 'preferences'
    ];

    // Filter update data to only include allowed fields
    const filteredUpdate = {};
    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key)) {
        filteredUpdate[key] = updateData[key];
      }
    });

    // Validate email if being updated (email should be updated separately with verification)
    if (updateData.email && updateData.email !== req.user.email) {
      return res.status(400).json({
        success: false,
        message: 'Email cannot be updated through this endpoint. Please contact support.'
      });
    }

    // Validate phone number format if provided
    if (filteredUpdate.phoneNumber && filteredUpdate.phoneNumber !== '') {
      const phoneRegex = /^[0-9]{10}$/;
      if (!phoneRegex.test(filteredUpdate.phoneNumber)) {
        return res.status(400).json({
          success: false,
          message: 'Please provide a valid 10-digit phone number'
        });
      }
    }

    // Validate bio length
    if (filteredUpdate.bio && filteredUpdate.bio.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Bio cannot exceed 1000 characters'
      });
    }

    // Enhanced profile completion check
    const requiredBasicFields = ['name', 'phoneNumber'];
    const requiredLocationFields = filteredUpdate.location ? 
      Object.keys(filteredUpdate.location).length > 0 || 
      (req.user.location && Object.keys(req.user.location).length > 0) : false;
    const requiredEducationFields = filteredUpdate.education ? 
      Object.keys(filteredUpdate.education).length > 0 ||
      (req.user.education && Object.keys(req.user.education).length > 0) : false;

    const isBasicComplete = requiredBasicFields.every(field => 
      (filteredUpdate[field] && filteredUpdate[field] !== '') || 
      (req.user[field] && req.user[field] !== '')
    );

    if (isBasicComplete && requiredLocationFields && requiredEducationFields && !req.user.profileCompleted) {
      filteredUpdate.profileCompleted = true;
    }

    // Update user profile
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $set: filteredUpdate },
      { new: true, runValidators: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prepare response data
    const responseData = {
      id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      phoneNumber: updatedUser.phoneNumber,
      location: updatedUser.location,
      education: updatedUser.education,
      experience: updatedUser.experience,
      personalInfo: updatedUser.personalInfo,
      contactInfo: updatedUser.contactInfo,
      professionalInfo: updatedUser.professionalInfo,
      college: updatedUser.college,
      branch: updatedUser.branch,
      year: updatedUser.year,
      skills: updatedUser.skills,
      bio: updatedUser.bio,
      hasProfilePicture: !!(updatedUser.profilePicture && updatedUser.profilePicture.data),
      profilePictureUrl: (updatedUser.profilePicture && updatedUser.profilePicture.data) ? 
        `/api/profile/picture/${updatedUser._id}` : null,
      socialLinks: updatedUser.socialLinks,
      preferences: updatedUser.preferences,
      profileCompleted: updatedUser.profileCompleted,
      isVerified: updatedUser.isVerified
    };

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: responseData
    });
  } catch (error) {
    console.error('Update profile error:', error);
    
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors: Object.values(error.errors).map(err => err.message)
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while updating profile'
    });
  }
};

// @desc    Change password
// @route   POST /api/profile/change-password
// @access  Private
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.user._id;

    // Validation
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Please provide current password and new password'
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'New password must be at least 6 characters long'
      });
    }

    // Get user with password
    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify current password
    const isCurrentPasswordCorrect = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect'
      });
    }

    // Check if new password is same as current password
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: 'New password must be different from current password'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully'
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while changing password'
    });
  }
};

// @desc    Upload profile picture (Binary storage)
// @route   POST /api/profile/upload-picture
// @access  Private
const uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const userId = req.user._id;
    const file = req.file;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Only JPEG, PNG, and WebP files are allowed'
      });
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'File size should not exceed 5MB'
      });
    }

    try {
      // Process and resize image using Sharp
      const processedImageBuffer = await sharp(file.buffer)
        .resize(400, 400, {
          fit: 'cover',
          position: 'center'
        })
        .jpeg({ quality: 85 })
        .toBuffer();

      // Update user profile picture in database as binary
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        {
          profilePicture: {
            data: processedImageBuffer,
            contentType: 'image/jpeg',
            filename: `profile-${userId}-${Date.now()}.jpg`,
            uploadedAt: new Date()
          }
        },
        { new: true }
      ).select('-password');

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        message: 'Profile picture uploaded successfully',
        data: {
          hasProfilePicture: true,
          profilePictureUrl: `/api/profile/picture/${userId}`,
          uploadedAt: updatedUser.profilePicture.uploadedAt
        }
      });
    } catch (processingError) {
      console.error('Image processing error:', processingError);
      return res.status(500).json({
        success: false,
        message: 'Error processing image'
      });
    }
  } catch (error) {
    console.error('Upload profile picture error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while uploading profile picture'
    });
  }
};

// @desc    Get profile picture
// @route   GET /api/profile/picture/:userId
// @access  Public
const getProfilePicture = async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate ObjectId format
    if (!userId.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID format'
      });
    }

    const user = await User.findById(userId).select('profilePicture');
    if (!user || !user.profilePicture || !user.profilePicture.data) {
      return res.status(404).json({
        success: false,
        message: 'Profile picture not found'
      });
    }

    // Handle missing uploadedAt field (for backwards compatibility)
    const uploadedAt = user.profilePicture.uploadedAt || new Date();
    const lastModified = uploadedAt.toUTCString();
    const etag = `"${userId}-${uploadedAt.getTime()}"`;
    
    res.set({
      'Content-Type': user.profilePicture.contentType || 'image/jpeg',
      'Content-Length': user.profilePicture.data.length,
      'Cache-Control': 'no-cache, no-store, must-revalidate', // Disable caching to prevent stale images
      'Pragma': 'no-cache',
      'Expires': '0',
      'ETag': etag,
      'Last-Modified': lastModified,
      'Vary': 'Accept-Encoding'
    });
    
    // Check if client has fresh version (only if we have a proper uploadedAt)
    if (user.profilePicture.uploadedAt) {
      const clientETag = req.headers['if-none-match'];
      const clientLastModified = req.headers['if-modified-since'];
      
      if (clientETag === etag || clientLastModified === lastModified) {
        return res.status(304).send(); // Not modified
      }
    }

    // Send the binary data
    res.send(user.profilePicture.data);
  } catch (error) {
    console.error('Get profile picture error:', error);
    
    // Provide specific error messages for debugging
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving profile picture'
    });
  }
};

// @desc    Delete profile picture
// @route   DELETE /api/profile/picture
// @access  Private
const deleteProfilePicture = async (req, res) => {
  try {
    const userId = req.user._id;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { $unset: { profilePicture: 1 } },
      { new: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Profile picture deleted successfully',
      data: {
        hasProfilePicture: false,
        profilePictureUrl: null
      }
    });
  } catch (error) {
    console.error('Delete profile picture error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting profile picture'
    });
  }
};

// @desc    Upload resume/CV
// @route   POST /api/profile/upload-resume
// @access  Private
const uploadResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded'
      });
    }

    const userId = req.user._id;
    const file = req.file;

    // Validate file type (PDF only)
    const allowedTypes = ['application/pdf'];
    if (!allowedTypes.includes(file.mimetype)) {
      return res.status(400).json({
        success: false,
        message: 'Only PDF files are allowed for resume uploads'
      });
    }

    // Validate file size (max 10MB for resumes)
    if (file.size > 10 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'Resume file size should not exceed 10MB'
      });
    }

    // Update user resume in database as binary
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        'professionalInfo.resume': {
          data: file.buffer,
          contentType: file.mimetype,
          filename: file.originalname,
          uploadedAt: new Date()
        }
      },
      { new: true }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Resume uploaded successfully',
      data: {
        hasResume: true,
        resumeUrl: `/api/profile/resume/${userId}`,
        filename: file.originalname,
        uploadedAt: updatedUser.professionalInfo.resume.uploadedAt
      }
    });
  } catch (error) {
    console.error('Upload resume error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while uploading resume'
    });
  }
};

// @desc    Get resume/CV
// @route   GET /api/profile/resume/:userId
// @access  Private (only owner or authorized users)
const getResume = async (req, res) => {
  try {
    const { userId } = req.params;

    // Check if user is accessing their own resume or is authorized
    if (req.user._id.toString() !== userId) {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const user = await User.findById(userId).select('professionalInfo.resume');
    if (!user || !user.professionalInfo || !user.professionalInfo.resume || !user.professionalInfo.resume.data) {
      return res.status(404).json({
        success: false,
        message: 'Resume not found'
      });
    }

    const resume = user.professionalInfo.resume;

    // Set appropriate headers
    res.set({
      'Content-Type': resume.contentType,
      'Content-Length': resume.data.length,
      'Content-Disposition': `attachment; filename="${resume.filename}"`,
      'Cache-Control': 'private, no-cache'
    });

    // Send the binary data
    res.send(resume.data);
  } catch (error) {
    console.error('Get resume error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving resume'
    });
  }
};

// @desc    Get user statistics
// @route   GET /api/profile/stats
// @access  Private
const getUserStats = async (req, res) => {
  try {
    const user = req.user;

    // Basic stats (you can expand this based on your app's features)
    const stats = {
      profileCompletion: calculateProfileCompletion(user),
      joinedDays: Math.floor((new Date() - user.createdAt) / (1000 * 60 * 60 * 24)),
      skillsCount: user.skills ? user.skills.length : 0,
      isVerified: user.isVerified,
      lastLoginDays: user.lastLogin ? 
        Math.floor((new Date() - user.lastLogin) / (1000 * 60 * 60 * 24)) : null
    };

    res.json({
      success: true,
      message: 'User statistics retrieved successfully',
      data: stats
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving statistics'
    });
  }
};

// @desc    Delete user account
// @route   DELETE /api/profile
// @access  Private
const deleteAccount = async (req, res) => {
  try {
    const { password } = req.body;
    const userId = req.user._id;

    if (!password) {
      return res.status(400).json({
        success: false,
        message: 'Password is required to delete account'
      });
    }

    // Get user with password
    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Verify password
    const isPasswordCorrect = await user.comparePassword(password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        success: false,
        message: 'Incorrect password'
      });
    }

    // Delete profile picture if exists
    if (user.profilePicture && fs.existsSync(user.profilePicture)) {
      fs.unlinkSync(user.profilePicture);
    }

    // Delete user account
    await User.findByIdAndDelete(userId);

    res.json({
      success: true,
      message: 'Account deleted successfully'
    });
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting account'
    });
  }
};

// Helper function to calculate profile completion percentage
const calculateProfileCompletion = (user) => {
  const requiredFields = [
    'name', 'email', 'phoneNumber', 'location', 
    'education', 'college', 'branch'
  ];
  
  const optionalFields = ['experience', 'skills', 'bio', 'profilePicture'];
  
  let completedRequired = 0;
  let completedOptional = 0;
  
  requiredFields.forEach(field => {
    if (user[field] && user[field] !== '' && 
        (Array.isArray(user[field]) ? user[field].length > 0 : true)) {
      completedRequired++;
    }
  });
  
  optionalFields.forEach(field => {
    if (user[field] && user[field] !== '' && 
        (Array.isArray(user[field]) ? user[field].length > 0 : true)) {
      completedOptional++;
    }
  });
  
  // Required fields are worth 70% of completion, optional 30%
  const requiredPercentage = (completedRequired / requiredFields.length) * 70;
  const optionalPercentage = (completedOptional / optionalFields.length) * 30;
  
  return Math.round(requiredPercentage + optionalPercentage);
};

// @desc    Update notification preferences
// @route   PUT /api/profile/notifications
// @access  Private
const updateNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user._id;
    const preferences = req.body;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      { 
        $set: { 
          'notificationPreferences': preferences,
          'updatedAt': new Date()
        }
      },
      { new: true, upsert: false }
    ).select('-password');

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      message: 'Notification preferences updated successfully',
      data: {
        notificationPreferences: updatedUser.notificationPreferences || {}
      }
    });
  } catch (error) {
    console.error('Update notification preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating notification preferences'
    });
  }
};

// @desc    Get notification preferences
// @route   GET /api/profile/notifications
// @access  Private
const getNotificationPreferences = async (req, res) => {
  try {
    const userId = req.user._id;

    const user = await User.findById(userId).select('notificationPreferences');
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.json({
      success: true,
      data: {
        notificationPreferences: user.notificationPreferences || {
          emailNotifications: true,
          pushNotifications: true,
          smsNotifications: false,
          marketingEmails: false
        }
      }
    });
  } catch (error) {
    console.error('Get notification preferences error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching notification preferences'
    });
  }
};

// @desc    Get user's quiz history
// @route   GET /api/profile/quiz-history
// @access  Private
const getQuizHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const QuizAttempt = require('../models/QuizAttempt');
    const Topic = require('../models/Topic');

    // Get completed quiz attempts with topic information
    const quizHistory = await QuizAttempt.find({
      userId,
      status: { $in: ['completed', 'submitted'] }
    })
    .populate('topicId', 'title category difficulty')
    .sort({ completedAt: -1, submittedAt: -1 })
    .limit(100); // Limit to last 100 attempts

    // Format the response data
    const formattedHistory = quizHistory.map(attempt => ({
      _id: attempt._id,
      topicId: attempt.topicId?._id,
      topicTitle: attempt.topicId?.title || 'Unknown Topic',
      topicCategory: attempt.topicId?.category || 'general',
      topicDifficulty: attempt.topicId?.difficulty || 'medium',
      attemptNumber: attempt.attemptNumber,
      status: attempt.status,
      startedAt: attempt.startedAt,
      completedAt: attempt.completedAt || attempt.submittedAt,
      timeSpent: attempt.timeSpent,
      results: attempt.results,
      feedback: attempt.feedback
    }));

    res.json({
      success: true,
      message: 'Quiz history retrieved successfully',
      data: formattedHistory,
      count: formattedHistory.length
    });
  } catch (error) {
    console.error('Get quiz history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving quiz history',
      error: error.message
    });
  }
};

// @desc    Get user's examination history
// @route   GET /api/profile/examinations
// @access  Private
const getExaminationHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const QuizAttempt = require('../models/QuizAttempt');
    const Topic = require('../models/Topic');

    // Get examination attempts (you can distinguish exams from regular quizzes)
    // For now, we'll return quiz attempts that are marked as examinations
    const examinations = await QuizAttempt.find({
      userId,
      status: { $in: ['completed', 'submitted'] },
      // Add any criteria to distinguish examinations from regular quizzes
      // For example: 'examination': true, or check topic type, etc.
      $or: [
        { 'metadata.type': 'examination' },
        { 'questions.0': { $exists: true } } // Has questions (all for now)
      ]
    })
    .populate('topicId', 'title category difficulty')
    .sort({ completedAt: -1, submittedAt: -1 })
    .limit(50);

    // Format the response data
    const formattedExaminations = examinations.map(exam => ({
      _id: exam._id,
      topic: {
        _id: exam.topicId?._id,
        title: exam.topicId?.title || 'Unknown Topic',
        category: exam.topicId?.category || 'general',
        difficulty: exam.topicId?.difficulty || 'medium'
      },
      attemptNumber: exam.attemptNumber,
      status: exam.status,
      startedAt: exam.startedAt,
      submittedAt: exam.submittedAt || exam.completedAt,
      timeSpent: exam.timeSpent,
      totalQuestions: exam.results?.totalQuestions || exam.questions?.length || 0,
      correctAnswers: exam.results?.correctAnswers || 0,
      percentage: exam.results?.percentage || 0,
      passed: exam.results?.passed || false,
      results: exam.results
    }));

    res.json({
      success: true,
      message: 'Examination history retrieved successfully',
      data: formattedExaminations,
      count: formattedExaminations.length
    });
  } catch (error) {
    console.error('Get examination history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving examination history',
      error: error.message
    });
  }
};

// @desc    Get user's certificates
// @route   GET /api/profile/certificates (handled via existing certificateService)
// @access  Private
const getCertificates = async (req, res) => {
  try {
    const certificateService = require('../services/certificateService');
    const result = await certificateService.getUserCertificates(req.user._id, {
      limit: req.query.limit ? parseInt(req.query.limit) : undefined,
      sort: req.query.sort ? JSON.parse(req.query.sort) : undefined
    });

    if (result.success) {
      res.json({
        success: true,
        message: 'Certificates retrieved successfully',
        data: result
      });
    } else {
      res.status(500).json(result);
    }
  } catch (error) {
    console.error('Get certificates error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving certificates',
      error: error.message
    });
  }
};

// @desc    Get user security information
// @route   GET /api/profile/security
// @access  Private
const getSecurityInfo = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = req.user;

    // Get security-related information (without exposing sensitive data)
    const securityInfo = {
      accountCreated: user.createdAt,
      lastLogin: user.lastLogin,
      lastPasswordChange: user.lastPasswordChange || user.createdAt, // Fallback to account creation
      isVerified: user.isVerified,
      twoFactorEnabled: user.twoFactorEnabled || false, // Add this field to User model if needed
      activeDevices: 1, // Placeholder - implement device tracking if needed
      recentActivity: [
        {
          action: 'Login',
          timestamp: user.lastLogin || new Date(),
          device: 'Mobile App',
          location: 'Unknown' // Implement geolocation if needed
        }
      ],
      securityScore: calculateSecurityScore(user),
      recommendations: getSecurityRecommendations(user)
    };

    res.json({
      success: true,
      message: 'Security information retrieved successfully',
      data: securityInfo
    });
  } catch (error) {
    console.error('Get security info error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving security information',
      error: error.message
    });
  }
};

// @desc    Get enhanced user statistics
// @route   GET /api/profile/enhanced-stats
// @access  Private
const getEnhancedStats = async (req, res) => {
  try {
    const userId = req.user._id;
    const user = req.user;
    const QuizAttempt = require('../models/QuizAttempt');
    const Progress = require('../models/Progress');
    const Certificate = require('../models/Certificate');

    // Get basic stats
    const totalQuizAttempts = await QuizAttempt.countDocuments({ userId });
    const completedQuizzes = await QuizAttempt.countDocuments({ 
      userId, 
      status: { $in: ['completed', 'submitted'] }
    });
    const passedQuizzes = await QuizAttempt.countDocuments({
      userId,
      'results.passed': true
    });
    
    // Get certificates count
    const certificatesEarned = await Certificate.countDocuments({ 
      userId, 
      status: 'active' 
    });

    // Get average quiz performance
    const quizStats = await QuizAttempt.aggregate([
      { $match: { userId, 'results.percentage': { $exists: true } } },
      {
        $group: {
          _id: null,
          averageScore: { $avg: '$results.percentage' },
          totalTimeSpent: { $sum: '$timeSpent' },
          bestScore: { $max: '$results.percentage' }
        }
      }
    ]);

    // Get learning progress
    const progressStats = await Progress.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalModulesStarted: { $sum: 1 },
          totalModulesCompleted: {
            $sum: { $cond: ['$completed', 1, 0] }
          },
          totalTimeSpent: { $sum: '$timeSpent' }
        }
      }
    ]);

    const stats = quizStats[0] || {};
    const progress = progressStats[0] || {};
    
    // Calculate learning streaks and other gamification metrics
    const learningStreak = user.learningStreak || 0;
    const totalXP = user.experiencePoints || 0;
    const level = user.skillLevel || 1;
    const badges = user.badges || [];

    // Calculate completion rates
    const quizPassRate = completedQuizzes > 0 ? Math.round((passedQuizzes / completedQuizzes) * 100) : 0;
    const moduleCompletionRate = progress.totalModulesStarted > 0 ? 
      Math.round((progress.totalModulesCompleted / progress.totalModulesStarted) * 100) : 0;

    const enhancedStats = {
      // Quiz Statistics
      quizStats: {
        totalAttempts: totalQuizAttempts,
        completedQuizzes,
        passedQuizzes,
        passRate: quizPassRate,
        averageScore: Math.round(stats.averageScore || 0),
        bestScore: Math.round(stats.bestScore || 0),
        totalQuizTime: Math.round((stats.totalTimeSpent || 0) / 60) // in minutes
      },
      
      // Learning Progress
      learningProgress: {
        modulesStarted: progress.totalModulesStarted || 0,
        modulesCompleted: progress.totalModulesCompleted || 0,
        completionRate: moduleCompletionRate,
        totalLearningTime: Math.round(((progress.totalTimeSpent || 0) + (stats.totalTimeSpent || 0)) / 60) // in minutes
      },
      
      // Achievements
      achievements: {
        certificatesEarned,
        currentStreak: learningStreak,
        longestStreak: user.longestStreak || 0,
        totalXP,
        currentLevel: level,
        badges: badges.length,
        badgesList: badges.slice(0, 5) // Show last 5 badges
      },
      
      // Performance Metrics
      performance: {
        consistency: calculateConsistencyScore(user),
        improvement: calculateImprovementTrend(userId), // You'd implement this
        strengths: await getTopPerformingCategories(userId),
        weaknesses: await getWeakPerformingCategories(userId)
      },
      
      // Goals and Targets
      goals: {
        weeklyTarget: user.advancedPreferences?.weeklyTarget || 5, // 5 modules per week
        monthlyTarget: user.advancedPreferences?.monthlyTarget || 20,
        currentWeekProgress: await getCurrentWeekProgress(userId),
        currentMonthProgress: await getCurrentMonthProgress(userId)
      }
    };

    res.json({
      success: true,
      message: 'Enhanced statistics retrieved successfully',
      data: enhancedStats
    });
  } catch (error) {
    console.error('Get enhanced stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while retrieving enhanced statistics',
      error: error.message
    });
  }
};

// Helper functions for enhanced stats
const calculateSecurityScore = (user) => {
  let score = 0;
  if (user.isVerified) score += 30;
  if (user.phoneNumber) score += 20;
  if (user.twoFactorEnabled) score += 30;
  if (user.lastPasswordChange && (Date.now() - user.lastPasswordChange) < 90 * 24 * 60 * 60 * 1000) score += 20; // Password changed in last 90 days
  return Math.min(score, 100);
};

const getSecurityRecommendations = (user) => {
  const recommendations = [];
  if (!user.isVerified) recommendations.push('Verify your email address');
  if (!user.phoneNumber) recommendations.push('Add a phone number for account recovery');
  if (!user.twoFactorEnabled) recommendations.push('Enable two-factor authentication');
  if (!user.lastPasswordChange || (Date.now() - user.lastPasswordChange) > 90 * 24 * 60 * 60 * 1000) {
    recommendations.push('Consider changing your password');
  }
  return recommendations;
};

const calculateConsistencyScore = (user) => {
  // Simple consistency based on streak
  const streak = user.learningStreak || 0;
  if (streak >= 30) return 100;
  if (streak >= 14) return 80;
  if (streak >= 7) return 60;
  if (streak >= 3) return 40;
  return 20;
};

const calculateImprovementTrend = (userId) => {
  // Placeholder - implement based on historical quiz scores
  return 'improving'; // 'improving', 'stable', 'declining'
};

const getTopPerformingCategories = async (userId) => {
  try {
    const QuizAttempt = require('../models/QuizAttempt');
    const results = await QuizAttempt.aggregate([
      { $match: { userId, 'results.passed': true } },
      { $lookup: { from: 'topics', localField: 'topicId', foreignField: '_id', as: 'topic' } },
      { $unwind: '$topic' },
      { $group: { _id: '$topic.category', averageScore: { $avg: '$results.percentage' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 2 } } }, // At least 2 attempts
      { $sort: { averageScore: -1 } },
      { $limit: 3 }
    ]);
    return results.map(r => ({ category: r._id, score: Math.round(r.averageScore) }));
  } catch (error) {
    return [];
  }
};

const getWeakPerformingCategories = async (userId) => {
  try {
    const QuizAttempt = require('../models/QuizAttempt');
    const results = await QuizAttempt.aggregate([
      { $match: { userId, 'results.percentage': { $lt: 70 } } },
      { $lookup: { from: 'topics', localField: 'topicId', foreignField: '_id', as: 'topic' } },
      { $unwind: '$topic' },
      { $group: { _id: '$topic.category', averageScore: { $avg: '$results.percentage' }, count: { $sum: 1 } } },
      { $match: { count: { $gte: 2 } } },
      { $sort: { averageScore: 1 } },
      { $limit: 3 }
    ]);
    return results.map(r => ({ category: r._id, score: Math.round(r.averageScore) }));
  } catch (error) {
    return [];
  }
};

const getCurrentWeekProgress = async (userId) => {
  try {
    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    
    const Progress = require('../models/Progress');
    const weekProgress = await Progress.countDocuments({
      userId,
      updatedAt: { $gte: startOfWeek },
      completed: true
    });
    return weekProgress;
  } catch (error) {
    return 0;
  }
};

const getCurrentMonthProgress = async (userId) => {
  try {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);
    
    const Progress = require('../models/Progress');
    const monthProgress = await Progress.countDocuments({
      userId,
      updatedAt: { $gte: startOfMonth },
      completed: true
    });
    return monthProgress;
  } catch (error) {
    return 0;
  }
};

module.exports = {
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
};
