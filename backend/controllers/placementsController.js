const Company = require('../models/Company');
const Role = require('../models/Role');
const Review = require('../models/Review');
const { validationResult } = require('express-validator');

// Get all companies with optional search and filters
exports.getAllCompanies = async (req, res) => {
  try {
    const {
      search,
      industry,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 20,
      verified
    } = req.query;

    // Build query conditions
    const query = { isActive: true };

    // Search functionality
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { industry: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by industry
    if (industry) {
      query.industry = { $regex: industry, $options: 'i' };
    }

    // Filter by verification status
    if (verified !== undefined) {
      query.isVerified = verified === 'true';
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query with population
    const companies = await Company.find(query)
      .populate('rolesCount')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const totalCount = await Company.countDocuments(query);

    // Calculate additional stats for each company
    const companiesWithStats = await Promise.all(
      companies.map(async (company) => {
        const rolesCount = await Role.countDocuments({ 
          companyId: company._id, 
          isActive: true 
        });

        const activeRoles = await Role.find({ 
          companyId: company._id, 
          isActive: true 
        }).select('successRate reviewsCount');

        const avgSuccessRate = activeRoles.length > 0 
          ? activeRoles.reduce((sum, role) => sum + role.successRate, 0) / activeRoles.length
          : 0;

        return {
          ...company,
          rolesCount,
          avgSuccessRate: Math.round(avgSuccessRate),
          averageRating: Math.round(avgSuccessRate / 20 * 100) / 100 // Convert to 5-star scale
        };
      })
    );

    res.json({
      success: true,
      data: {
        companies: companiesWithStats,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalCount,
          hasNext: skip + companies.length < totalCount,
          hasPrev: parseInt(page) > 1
        }
      },
      message: 'Companies retrieved successfully'
    });

  } catch (error) {
    console.error('Get companies error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving companies',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get company by ID with detailed information
exports.getCompanyById = async (req, res) => {
  try {
    const { companyId } = req.params;

    const company = await Company.findOne({ 
      _id: companyId, 
      isActive: true 
    }).lean();

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Get roles count and other statistics
    const rolesCount = await Role.countDocuments({ 
      companyId: company._id, 
      isActive: true 
    });

    const recentRoles = await Role.find({ 
      companyId: company._id, 
      isActive: true 
    })
    .select('title location package postedDate')
    .sort({ postedDate: -1 })
    .limit(5);

    res.json({
      success: true,
      data: {
        company: {
          ...company,
          rolesCount,
          recentRoles
        }
      },
      message: 'Company details retrieved successfully'
    });

  } catch (error) {
    console.error('Get company error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving company details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get roles for a specific company
exports.getCompanyRoles = async (req, res) => {
  try {
    const { companyId } = req.params;
    const {
      search,
      location,
      minPackage,
      maxPackage,
      jobType,
      difficulty,
      sortBy = 'postedDate',
      sortOrder = 'desc',
      page = 1,
      limit = 20
    } = req.query;

    // Verify company exists
    const company = await Company.findOne({ 
      _id: companyId, 
      isActive: true 
    }).select('name');

    if (!company) {
      return res.status(404).json({
        success: false,
        message: 'Company not found'
      });
    }

    // Build query conditions
    const query = { 
      companyId: companyId,
      isActive: true 
    };

    // Search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'requiredSkills.skill': { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by location
    if (location) {
      query.location = { $regex: location, $options: 'i' };
    }

    // Filter by package range
    if (minPackage) {
      query['package.base.min'] = { $gte: parseInt(minPackage) };
    }
    if (maxPackage) {
      query['package.base.max'] = { $lte: parseInt(maxPackage) };
    }

    // Filter by job type
    if (jobType) {
      query.jobType = jobType;
    }

    // Filter by difficulty
    if (difficulty) {
      query.difficultyLevel = difficulty;
    }

    // Sort options
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const roles = await Role.find(query)
      .populate('reviewsCount')
      .select('title description location package jobType difficultyLevel postedDate successRate verificationCount isVerified requiredSkills')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count
    const totalCount = await Role.countDocuments(query);

    // Calculate average rating for each role
    const rolesWithRatings = await Promise.all(
      roles.map(async (role) => {
        const reviewStats = await Review.getRoleStats(role._id);
        return {
          ...role,
          reviewsCount: reviewStats.totalReviews,
          averageRating: Math.round(reviewStats.averageRating * 100) / 100,
          shouldShowVerificationBadge: role.verificationCount >= 3 && role.isVerified
        };
      })
    );

    res.json({
      success: true,
      data: {
        company: {
          _id: company._id,
          name: company.name
        },
        roles: rolesWithRatings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalCount,
          hasNext: skip + roles.length < totalCount,
          hasPrev: parseInt(page) > 1
        }
      },
      message: 'Company roles retrieved successfully'
    });

  } catch (error) {
    console.error('Get company roles error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving company roles',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get detailed role information
exports.getRoleDetails = async (req, res) => {
  try {
    const { roleId } = req.params;

    // Get role with company information
    const role = await Role.findOne({ 
      _id: roleId, 
      isActive: true 
    })
    .populate('companyId', 'name logoUrl industry website headquarters')
    .lean();

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Get review statistics
    const reviewStats = await Review.getRoleStats(roleId);

    // Get recent reviews with user details
    const reviews = await Review.find({ 
      roleId: roleId, 
      isActive: true 
    })
    .select('-reports -moderationNotes')
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

    // Calculate rating distribution
    const ratingDistribution = [0, 0, 0, 0, 0]; // [1-star, 2-star, 3-star, 4-star, 5-star]
    reviewStats.ratingDistribution.forEach(rating => {
      if (rating >= 1 && rating <= 5) {
        ratingDistribution[Math.floor(rating) - 1]++;
      }
    });

    // Calculate difficulty distribution
    const difficultyCount = {
      Easy: 0,
      Medium: 0,
      Hard: 0,
      Expert: 0
    };
    reviewStats.difficultyDistribution.forEach(difficulty => {
      if (difficultyCount.hasOwnProperty(difficulty)) {
        difficultyCount[difficulty]++;
      }
    });

    // Calculate result distribution
    const resultCount = {
      Selected: 0,
      Rejected: 0,
      Waiting: 0,
      Withdrawn: 0,
      'Not Disclosed': 0
    };
    reviewStats.resultDistribution.forEach(result => {
      if (resultCount.hasOwnProperty(result)) {
        resultCount[result]++;
      }
    });

    const responseData = {
      role: {
        ...role,
        shouldShowVerificationBadge: role.verificationCount >= 3 && role.isVerified
      },
      company: role.companyId,
      reviews: {
        items: reviews,
        statistics: {
          totalReviews: reviewStats.totalReviews,
          averageRating: Math.round(reviewStats.averageRating * 100) / 100,
          ratingDistribution,
          difficultyDistribution: difficultyCount,
          resultDistribution: resultCount
        }
      }
    };

    // Remove companyId from role object to avoid duplication
    delete responseData.role.companyId;

    res.json({
      success: true,
      data: responseData,
      message: 'Role details retrieved successfully'
    });

  } catch (error) {
    console.error('Get role details error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving role details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Add review for a role
exports.addRoleReview = async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { roleId } = req.params;
    const reviewData = req.body;

    // Verify role exists
    const role = await Role.findOne({ 
      _id: roleId, 
      isActive: true 
    });

    if (!role) {
      return res.status(404).json({
        success: false,
        message: 'Role not found'
      });
    }

    // Check if user has already reviewed this role
    const existingReview = await Review.findOne({
      roleId: roleId,
      submittedByEmail: reviewData.submittedByEmail.toLowerCase().trim(),
      isActive: true
    });

    if (existingReview) {
      return res.status(400).json({
        success: false,
        message: 'You have already reviewed this role'
      });
    }

    // Create new review
    const review = new Review({
      roleId,
      ...reviewData,
      submittedByEmail: reviewData.submittedByEmail.toLowerCase().trim()
    });

    await review.save();

    // Update role statistics
    const allReviews = await Review.find({ 
      roleId: roleId, 
      isActive: true 
    }).select('rating result.status');

    if (allReviews.length > 0) {
      const selectedCount = allReviews.filter(r => r.result.status === 'Selected').length;
      const totalApplications = allReviews.length;
      
      role.successRate = Math.round((selectedCount / totalApplications) * 100);
      await role.save();
    }

    // Return the created review without sensitive information
    const sanitizedReview = await Review.findById(review._id)
      .select('-reports -moderationNotes')
      .lean();

    res.status(201).json({
      success: true,
      data: {
        review: sanitizedReview
      },
      message: 'Review added successfully'
    });

  } catch (error) {
    console.error('Add review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error adding review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get all reviews for a role (with pagination)
exports.getRoleReviews = async (req, res) => {
  try {
    const { roleId } = req.params;
    const {
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
      rating,
      difficulty,
      result
    } = req.query;

    // Build query conditions
    const query = { 
      roleId: roleId, 
      isActive: true 
    };

    // Filter by rating
    if (rating) {
      query.rating = parseInt(rating);
    }

    // Filter by difficulty
    if (difficulty) {
      query['interviewExperience.difficulty'] = difficulty;
    }

    // Filter by result
    if (result) {
      query['result.status'] = result;
    }

    // Sort options
    const sortOptions = {};
    if (sortBy === 'helpful') {
      sortOptions['helpfulVotes.count'] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);

    // Execute query
    const reviews = await Review.find(query)
      .select('-reports -moderationNotes')
      .sort(sortOptions)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count
    const totalCount = await Review.countDocuments(query);

    res.json({
      success: true,
      data: {
        reviews,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(totalCount / parseInt(limit)),
          totalCount,
          hasNext: skip + reviews.length < totalCount,
          hasPrev: parseInt(page) > 1
        }
      },
      message: 'Reviews retrieved successfully'
    });

  } catch (error) {
    console.error('Get role reviews error:', error);
    res.status(500).json({
      success: false,
      message: 'Error retrieving reviews',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Vote on a review (helpful/not helpful)
exports.voteOnReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { userEmail, action } = req.body; // action: 'add' or 'remove'

    if (!userEmail) {
      return res.status(400).json({
        success: false,
        message: 'User email is required'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review || !review.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    try {
      if (action === 'add') {
        await review.addHelpfulVote(userEmail);
      } else if (action === 'remove') {
        await review.removeHelpfulVote(userEmail);
      } else {
        return res.status(400).json({
          success: false,
          message: 'Invalid action. Use "add" or "remove"'
        });
      }

      res.json({
        success: true,
        data: {
          helpfulCount: review.helpfulVotes.count
        },
        message: `Vote ${action === 'add' ? 'added' : 'removed'} successfully`
      });

    } catch (voteError) {
      return res.status(400).json({
        success: false,
        message: voteError.message
      });
    }

  } catch (error) {
    console.error('Vote on review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing vote',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Report a review
exports.reportReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { reportedBy, reason, description } = req.body;

    if (!reportedBy || !reason) {
      return res.status(400).json({
        success: false,
        message: 'Reporter email and reason are required'
      });
    }

    const review = await Review.findById(reviewId);
    if (!review || !review.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Review not found'
      });
    }

    // Check if user has already reported this review
    const alreadyReported = review.reports.some(
      report => report.reportedBy === reportedBy.toLowerCase().trim()
    );

    if (alreadyReported) {
      return res.status(400).json({
        success: false,
        message: 'You have already reported this review'
      });
    }

    await review.addReport({
      reportedBy: reportedBy.toLowerCase().trim(),
      reason,
      description: description || ''
    });

    res.json({
      success: true,
      message: 'Review reported successfully'
    });

  } catch (error) {
    console.error('Report review error:', error);
    res.status(500).json({
      success: false,
      message: 'Error reporting review',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
