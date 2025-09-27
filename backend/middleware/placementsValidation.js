const { body, param, query } = require('express-validator');

// Validation for adding a review
exports.validateAddReview = [
  param('roleId')
    .isMongoId()
    .withMessage('Invalid role ID'),

  body('submittedByEmail')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),

  body('submittedByName')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Name must be between 1-100 characters'),

  body('rating')
    .isFloat({ min: 1, max: 5 })
    .withMessage('Rating must be between 1 and 5'),

  body('reviewText')
    .trim()
    .isLength({ min: 10, max: 2000 })
    .withMessage('Review text must be between 10-2000 characters'),

  body('batch')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Batch cannot exceed 20 characters'),

  body('passingYear')
    .optional()
    .isInt({ min: 2020, max: new Date().getFullYear() + 2 })
    .withMessage('Invalid passing year'),

  body('branch')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Branch cannot exceed 100 characters'),

  body('college')
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('College cannot exceed 200 characters'),

  body('interviewExperience.difficulty')
    .isIn(['Easy', 'Medium', 'Hard', 'Expert'])
    .withMessage('Invalid difficulty level'),

  body('interviewExperience.overallExperience')
    .isIn(['Excellent', 'Good', 'Average', 'Poor', 'Terrible'])
    .withMessage('Invalid overall experience'),

  body('interviewExperience.interviewerBehavior')
    .optional()
    .isIn(['Very Friendly', 'Friendly', 'Neutral', 'Formal', 'Intimidating'])
    .withMessage('Invalid interviewer behavior'),

  body('interviewExperience.processClarity')
    .optional()
    .isIn(['Very Clear', 'Clear', 'Somewhat Clear', 'Confusing', 'Very Confusing'])
    .withMessage('Invalid process clarity'),

  body('result.status')
    .isIn(['Selected', 'Rejected', 'Waiting', 'Withdrawn', 'Not Disclosed'])
    .withMessage('Invalid result status'),

  body('result.finalRound')
    .optional()
    .isIn(['Online Test', 'Technical', 'Coding', 'TR', 'HR', 'Group Discussion', 'Presentation'])
    .withMessage('Invalid final round'),

  body('result.offerDetails.package')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Package must be a positive number'),

  body('result.offerDetails.location')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Location cannot exceed 100 characters'),

  body('preparationDetails.preparationTime')
    .optional()
    .isInt({ min: 0, max: 52 })
    .withMessage('Preparation time must be between 0-52 weeks'),

  body('preparationDetails.tips')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Tips cannot exceed 1000 characters')
];

// Validation for company ID parameter
exports.validateCompanyId = [
  param('companyId')
    .isMongoId()
    .withMessage('Invalid company ID')
];

// Validation for role ID parameter
exports.validateRoleId = [
  param('roleId')
    .isMongoId()
    .withMessage('Invalid role ID')
];

// Validation for review ID parameter
exports.validateReviewId = [
  param('reviewId')
    .isMongoId()
    .withMessage('Invalid review ID')
];

// Validation for companies query parameters
exports.validateCompaniesQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1-100'),

  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1-100 characters'),

  query('industry')
    .optional()
    .trim()
    .isLength({ min: 1, max: 50 })
    .withMessage('Industry must be between 1-50 characters'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'name', 'industry'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc'),

  query('verified')
    .optional()
    .isBoolean()
    .withMessage('Verified must be a boolean')
];

// Validation for roles query parameters
exports.validateRolesQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1-100'),

  query('search')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1-100 characters'),

  query('location')
    .optional()
    .trim()
    .isLength({ min: 1, max: 100 })
    .withMessage('Location must be between 1-100 characters'),

  query('minPackage')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum package must be a positive number'),

  query('maxPackage')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum package must be a positive number'),

  query('jobType')
    .optional()
    .isIn(['Full-time', 'Internship', 'Part-time', 'Contract'])
    .withMessage('Invalid job type'),

  query('difficulty')
    .optional()
    .isIn(['Easy', 'Medium', 'Hard', 'Expert'])
    .withMessage('Invalid difficulty level'),

  query('sortBy')
    .optional()
    .isIn(['postedDate', 'title', 'package.base.min', 'successRate', 'reviewsCount'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

// Validation for reviews query parameters
exports.validateReviewsQuery = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1-50'),

  query('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be between 1-5'),

  query('difficulty')
    .optional()
    .isIn(['Easy', 'Medium', 'Hard', 'Expert'])
    .withMessage('Invalid difficulty level'),

  query('result')
    .optional()
    .isIn(['Selected', 'Rejected', 'Waiting', 'Withdrawn', 'Not Disclosed'])
    .withMessage('Invalid result status'),

  query('sortBy')
    .optional()
    .isIn(['createdAt', 'rating', 'helpful'])
    .withMessage('Invalid sort field'),

  query('sortOrder')
    .optional()
    .isIn(['asc', 'desc'])
    .withMessage('Sort order must be asc or desc')
];

// Validation for voting on review
exports.validateVoteReview = [
  param('reviewId')
    .isMongoId()
    .withMessage('Invalid review ID'),

  body('userEmail')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),

  body('action')
    .isIn(['add', 'remove'])
    .withMessage('Action must be add or remove')
];

// Validation for reporting review
exports.validateReportReview = [
  param('reviewId')
    .isMongoId()
    .withMessage('Invalid review ID'),

  body('reportedBy')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid reporter email is required'),

  body('reason')
    .isIn(['Spam', 'Inappropriate Content', 'False Information', 'Offensive Language', 'Other'])
    .withMessage('Invalid report reason'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters')
];

// Custom validation to ensure proper package range
exports.validatePackageRange = (req, res, next) => {
  const { minPackage, maxPackage } = req.query;
  
  if (minPackage && maxPackage && parseFloat(minPackage) > parseFloat(maxPackage)) {
    return res.status(400).json({
      success: false,
      message: 'Minimum package cannot be greater than maximum package'
    });
  }
  
  next();
};

// Custom validation for review final round requirement
exports.validateFinalRoundRequirement = (req, res, next) => {
  const { result } = req.body;
  
  if (result && result.status === 'Rejected' && !result.finalRound) {
    return res.status(400).json({
      success: false,
      message: 'Final round is required when result status is Rejected'
    });
  }
  
  next();
};
