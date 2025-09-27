const jwt = require('jsonwebtoken');
const User = require('../models/User');
const secureConfig = require('../config/secureConfig');

const authRequired = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    console.log('Auth header received:', authHeader ? authHeader.substring(0, 50) + '...' : 'None');
    
    if (!authHeader) {
      return res.status(401).json({
        success: false,
        message: 'No token provided, authorization denied'
      });
    }

    // Extract token more carefully
    let token;
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim(); // Remove 'Bearer ' prefix and trim
    } else {
      token = authHeader.trim(); // In case Bearer is missing, just trim
    }

    console.log('Extracted token length:', token.length);
    console.log('Token starts with:', token.substring(0, 20));

    if (!token || token === '' || token === 'undefined' || token === 'null') {
      console.log('Invalid token detected:', token);
      return res.status(401).json({
        success: false,
        message: 'Invalid token format'
      });
    }

    // Check basic JWT format (should have 2 dots for 3 parts)
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      console.log('Malformed JWT - wrong number of parts:', tokenParts.length);
      return res.status(401).json({
        success: false,
        message: 'Malformed JWT token'
      });
    }

    // Verify token using secure configuration
    const jwtSecret = secureConfig.get('jwt.secret');
    const decoded = jwt.verify(token, jwtSecret);
    
    // Get user from token
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Token is not valid, user not found'
      });
    }

    // Check if user is verified
    if (!user.isVerified) {
      return res.status(401).json({
        success: false,
        message: 'User account is not verified'
      });
    }

    // Add user to request
    req.user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      console.log('JWT Error details:', error.message);
      
      // Provide more specific error message for signature issues
      if (error.message.includes('invalid signature')) {
        return res.status(401).json({
          success: false,
          message: 'Session expired - please login again',
          error: 'INVALID_TOKEN_SIGNATURE',
          requiresLogin: true
        });
      }
      
      return res.status(401).json({
        success: false,
        message: 'Invalid token - please login again',
        requiresLogin: true
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token has expired'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error in authentication'
    });
  }
};

// Optional authentication - doesn't fail if no token provided
const authOptional = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.header('Authorization');
    
    // If no auth header, just continue without user
    if (!authHeader) {
      req.user = null;
      return next();
    }

    // Extract token more carefully
    let token;
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      token = authHeader.trim();
    }

    if (!token || token === '' || token === 'undefined' || token === 'null') {
      req.user = null;
      return next();
    }

    // Check basic JWT format
    const tokenParts = token.split('.');
    if (tokenParts.length !== 3) {
      req.user = null;
      return next();
    }

    // Verify token using secure configuration
    const jwtSecret = secureConfig.get('jwt.secret');
    const decoded = jwt.verify(token, jwtSecret);
    
    // Get user from token
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user || !user.isVerified) {
      req.user = null;
      return next();
    }

    // Add user to request
    req.user = user;
    next();
  } catch (error) {
    console.log('Optional auth failed, continuing without user:', error.message);
    // For optional auth, we don't fail - just continue without user
    req.user = null;
    next();
  }
};

// Role-based access control middleware
const requireRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required'
      });
    }

    // If roles is a string, convert to array
    const allowedRoles = Array.isArray(roles) ? roles : [roles];
    
    // Check if user has the required role (default role is 'user')
    const userRole = req.user.role || 'user';
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions',
        requiredRoles: allowedRoles,
        userRole: userRole
      });
    }

    next();
  };
};

// Check if user is admin
const requireAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required'
    });
  }

  const userRole = req.user.role || 'user';
  if (userRole !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Admin access required'
    });
  }

  next();
};

module.exports = {
  required: authRequired,
  optional: authOptional,
  requireRole,
  requireAdmin,
  // Aliases for easier use
  verifyToken: authRequired,
  verifyOptional: authOptional,
  // Keep backward compatibility
  default: authRequired
};
