const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const cors = require('cors');
const secureConfig = require('../config/secureConfig');

// Rate limiting configurations
const createRateLimit = (options = {}) => {
  const defaultOptions = {
    windowMs: secureConfig.get('security.rateLimitWindowMs'),
    max: secureConfig.get('security.rateLimitMax'),
    message: {
      error: 'Too many requests from this IP, please try again later.',
      retryAfter: Math.ceil(secureConfig.get('security.rateLimitWindowMs') / 1000 / 60) + ' minutes'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      console.warn(`🚨 Rate limit exceeded for IP: ${req.ip}`);
      res.status(429).json({
        success: false,
        error: 'Rate limit exceeded',
        message: 'Too many requests from this IP, please try again later.',
        retryAfter: Math.ceil(secureConfig.get('security.rateLimitWindowMs') / 1000 / 60) + ' minutes'
      });
    },
    skip: (req, res) => {
      // Skip rate limiting for health checks in development
      if (!secureConfig.isProduction() && req.path === '/health') {
        return true;
      }
      return false;
    }
  };

  return rateLimit({ ...defaultOptions, ...options });
};

// General API rate limiting
const generalRateLimit = createRateLimit({
  max: 500, // 500 requests per window
  windowMs: 15 * 60 * 1000, // 15 minutes
});

// Strict rate limiting for authentication endpoints
const authRateLimit = createRateLimit({
  max: 50, // 50 requests per window (increased from 10)
  windowMs: 15 * 60 * 1000, // 15 minutes
  skipSuccessfulRequests: true, // Don't count successful requests
});

// Very strict rate limiting for sensitive operations
const sensitiveRateLimit = createRateLimit({
  max: 25, // 25 requests per window (increased from 5)
  windowMs: 15 * 60 * 1000, // 15 minutes
  skipSuccessfulRequests: false,
});

// AI API rate limiting (more generous but still controlled)
const aiRateLimit = createRateLimit({
  max: 100, // 100 AI requests per window (increased from 20)
  windowMs: 15 * 60 * 1000, // 15 minutes
});

// E-learning rate limiting (very generous for normal learning flow)
const elearningRateLimit = createRateLimit({
  max: 1000, // 1000 requests per window (increased from 200)
  windowMs: 15 * 60 * 1000, // 15 minutes
  skipSuccessfulRequests: false,
});

// CORS configuration
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = secureConfig.get('security.allowedOrigins');
    
    // Allow requests with no origin (mobile apps, postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      console.warn(`🚨 CORS: Blocked request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'Cache-Control'
  ],
  exposedHeaders: ['X-Rate-Limit-Remaining', 'X-Rate-Limit-Reset'],
  maxAge: 86400 // 24 hours
};

// Security headers configuration
const helmetOptions = {
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
      connectSrc: ["'self'", "https://integrate.api.nvidia.com"],
      fontSrc: ["'self'"],
      objectSrc: ["'none'"],
      mediaSrc: ["'self'"],
      frameSrc: ["'none'"],
    },
  },
  crossOriginEmbedderPolicy: false, // Disable for API compatibility
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
};

// Request sanitization middleware - simplified to prevent errors
const sanitizeRequest = (req, res, next) => {
  try {
    // Basic sanitization for strings only to prevent issues
    if (req.body && typeof req.body === 'object') {
      req.body = basicSanitize(req.body);
    }
    
    if (req.query && typeof req.query === 'object') {
      req.query = basicSanitize(req.query);
    }
    
    next();
  } catch (error) {
    console.error('Sanitization error:', error.message);
    // Continue processing even if sanitization fails
    next();
  }
};

// Basic sanitization that won't cause hasOwnProperty errors
const basicSanitize = (obj) => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  
  if (typeof obj === 'string') {
    return sanitizeString(obj);
  }
  
  if (typeof obj !== 'object') {
    return obj;
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => basicSanitize(item));
  }
  
  const result = {};
  for (const key in obj) {
    result[key] = basicSanitize(obj[key]);
  }
  
  return result;
};

// Sanitize object recursively
const sanitizeObject = (obj) => {
  if (typeof obj !== 'object' || obj === null) {
    return sanitizeString(obj);
  }
  
  // Handle arrays
  if (Array.isArray(obj)) {
    return obj.map(item => sanitizeObject(item));
  }
  
  const sanitized = {};
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const sanitizedKey = sanitizeString(key);
      if (Array.isArray(obj[key])) {
        sanitized[sanitizedKey] = obj[key].map(item => sanitizeObject(item));
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        sanitized[sanitizedKey] = sanitizeObject(obj[key]);
      } else {
        sanitized[sanitizedKey] = sanitizeString(obj[key]);
      }
    }
  }
  return sanitized;
};

// Sanitize string values
const sanitizeString = (value) => {
  if (typeof value !== 'string') {
    return value;
  }
  
  // Remove potentially dangerous characters and patterns
  return value
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') // Remove script tags
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .replace(/data:/gi, '') // Remove data: protocol
    .trim();
};

// Request validation middleware
const validateRequest = (req, res, next) => {
  try {
    // Check request size
    const contentLength = req.get('content-length');
    if (contentLength && parseInt(contentLength) > 10 * 1024 * 1024) { // 10MB limit
      return res.status(413).json({
        success: false,
        error: 'Request too large',
        message: 'Request body size exceeds limit'
      });
    }
    
    // Only validate content type for requests with body content
    if (['POST', 'PUT', 'PATCH'].includes(req.method) && contentLength && parseInt(contentLength) > 0) {
      const contentType = req.get('content-type');
      if (contentType && !contentType.includes('application/json') && !contentType.includes('multipart/form-data') && !contentType.includes('application/x-www-form-urlencoded')) {
        return res.status(400).json({
          success: false,
          error: 'Invalid content type',
          message: 'Content-Type must be application/json, multipart/form-data, or application/x-www-form-urlencoded'
        });
      }
    }
    
    next();
  } catch (error) {
    console.error('Request validation error:', error);
    next(); // Continue processing even if validation fails
  }
};

// Error handling for security middleware
const securityErrorHandler = (error, req, res, next) => {
  console.error('🚨 Security middleware error:', error.message);
  
  if (error.message === 'Not allowed by CORS') {
    return res.status(403).json({
      success: false,
      error: 'CORS error',
      message: 'Origin not allowed'
    });
  }
  
  // Don't expose internal error details
  res.status(500).json({
    success: false,
    error: 'Security error',
    message: 'A security error occurred'
  });
};

// Log security events
const logSecurityEvent = (event, details, req) => {
  const logData = {
    timestamp: new Date().toISOString(),
    event,
    details,
    ip: req.ip,
    userAgent: req.get('user-agent'),
    path: req.path,
    method: req.method
  };
  
  console.log('🛡️  Security Event:', JSON.stringify(logData));
  
  // In production, you might want to send this to a security monitoring service
  if (secureConfig.isProduction()) {
    // TODO: Send to security monitoring service
  }
};

// API key validation middleware
const validateAPIKey = (req, res, next) => {
  const apiKey = req.get('x-api-key');
  
  if (!apiKey) {
    logSecurityEvent('MISSING_API_KEY', 'API key not provided', req);
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      message: 'API key is required'
    });
  }
  
  // Validate API key format (basic validation)
  if (apiKey.length < 20) {
    logSecurityEvent('INVALID_API_KEY', 'API key too short', req);
    return res.status(401).json({
      success: false,
      error: 'Invalid API key',
      message: 'API key format is invalid'
    });
  }
  
  next();
};

module.exports = {
  // Rate limiting
  generalRateLimit,
  authRateLimit,
  sensitiveRateLimit,
  aiRateLimit,
  elearningRateLimit,
  
  // Security middleware
  cors: cors(corsOptions),
  helmet: helmet(helmetOptions),
  sanitizeRequest,
  validateRequest,
  validateAPIKey,
  securityErrorHandler,
  
  // Utility functions
  logSecurityEvent
};
