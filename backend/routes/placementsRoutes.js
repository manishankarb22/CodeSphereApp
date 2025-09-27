const express = require('express');
const router = express.Router();

// Import controllers
const placementsController = require('../controllers/placementsController');

// Import validation middleware
const {
  validateAddReview,
  validateCompanyId,
  validateRoleId,
  validateReviewId,
  validateCompaniesQuery,
  validateRolesQuery,
  validateReviewsQuery,
  validateVoteReview,
  validateReportReview,
  validatePackageRange,
  validateFinalRoundRequirement
} = require('../middleware/placementsValidation');

// Import authentication middleware (optional, based on your requirements)
// const auth = require('../middleware/auth');

/**
 * @route   GET /api/placements/companies
 * @desc    Get all companies with optional search and filters
 * @access  Public
 * @query   search, industry, sortBy, sortOrder, page, limit, verified
 */
router.get('/companies', 
  validateCompaniesQuery,
  placementsController.getAllCompanies
);

/**
 * @route   GET /api/placements/companies/:companyId
 * @desc    Get company details by ID
 * @access  Public
 */
router.get('/companies/:companyId',
  validateCompanyId,
  placementsController.getCompanyById
);

/**
 * @route   GET /api/placements/companies/:companyId/roles
 * @desc    Get all roles for a specific company
 * @access  Public
 * @query   search, location, minPackage, maxPackage, jobType, difficulty, sortBy, sortOrder, page, limit
 */
router.get('/companies/:companyId/roles',
  validateCompanyId,
  validateRolesQuery,
  validatePackageRange,
  placementsController.getCompanyRoles
);

/**
 * @route   GET /api/placements/roles/:roleId
 * @desc    Get detailed role information with reviews
 * @access  Public
 */
router.get('/roles/:roleId',
  validateRoleId,
  placementsController.getRoleDetails
);

/**
 * @route   GET /api/placements/roles/:roleId/reviews
 * @desc    Get all reviews for a specific role with pagination and filters
 * @access  Public
 * @query   page, limit, rating, difficulty, result, sortBy, sortOrder
 */
router.get('/roles/:roleId/reviews',
  validateRoleId,
  validateReviewsQuery,
  placementsController.getRoleReviews
);

/**
 * @route   POST /api/placements/roles/:roleId/reviews
 * @desc    Add a review for a role
 * @access  Public (could be protected with auth if needed)
 */
router.post('/roles/:roleId/reviews',
  validateAddReview,
  validateFinalRoundRequirement,
  placementsController.addRoleReview
);

/**
 * @route   POST /api/placements/reviews/:reviewId/vote
 * @desc    Vote on a review (helpful/not helpful)
 * @access  Public (could be protected with auth if needed)
 */
router.post('/reviews/:reviewId/vote',
  validateVoteReview,
  placementsController.voteOnReview
);

/**
 * @route   POST /api/placements/reviews/:reviewId/report
 * @desc    Report a review for inappropriate content
 * @access  Public (could be protected with auth if needed)
 */
router.post('/reviews/:reviewId/report',
  validateReportReview,
  placementsController.reportReview
);

/**
 * Additional routes that could be added for enhanced functionality:
 */

// Advanced search across all roles
router.get('/search/roles', (req, res) => {
  // This could implement global role search across all companies
  res.status(501).json({
    success: false,
    message: 'Global role search endpoint - coming soon'
  });
});

// Get trending/popular companies
router.get('/companies/trending', (req, res) => {
  // This could return companies sorted by recent activity, reviews, etc.
  res.status(501).json({
    success: false,
    message: 'Trending companies endpoint - coming soon'
  });
});

// Get placement statistics
router.get('/statistics', (req, res) => {
  // This could return overall placement statistics, success rates, etc.
  res.status(501).json({
    success: false,
    message: 'Placement statistics endpoint - coming soon'
  });
});

// Bookmark/save role (would require authentication)
router.post('/roles/:roleId/bookmark', validateRoleId, (req, res) => {
  // This would handle bookmarking roles for logged-in users
  res.status(501).json({
    success: false,
    message: 'Bookmark role endpoint - coming soon (requires user authentication)'
  });
});

// Get user's bookmarked roles (would require authentication)
router.get('/bookmarks', (req, res) => {
  // This would return user's bookmarked roles
  res.status(501).json({
    success: false,
    message: 'User bookmarks endpoint - coming soon (requires user authentication)'
  });
});

// Admin routes (would require admin authentication)
router.post('/admin/companies', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Admin create company endpoint - coming soon (requires admin authentication)'
  });
});

router.post('/admin/roles', (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Admin create role endpoint - coming soon (requires admin authentication)'
  });
});

router.put('/admin/reviews/:reviewId/moderate', validateReviewId, (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Admin moderate review endpoint - coming soon (requires admin authentication)'
  });
});

// Error handling for invalid routes - handled by main app.js

module.exports = router;
