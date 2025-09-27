const express = require('express');
const bodyParser = require('body-parser');
const connectDB = require('./config/database');
const secureConfig = require('./config/secureConfig');
const security = require('./middleware/security');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const interviewRoutes = require('./routes/interview');
const resumeRoutes = require('./routes/resumeRoutes');
const placementsRoutes = require('./routes/placementsRoutes');
const elearningRoutes = require('./routes/elearningRoutes');
const aiMentorRoutes = require('./routes/aiMentorRoutes');

const app = express();

// Connect to MongoDB
connectDB();

// Security middleware (must be first)
app.use(security.helmet);
app.use(security.cors);
app.use(security.generalRateLimit);
app.use(security.validateRequest);
app.use(security.sanitizeRequest);

// Body parsing middleware with size limits
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));

// Static file serving for uploads
app.use('/uploads', express.static('uploads'));

// Create upload directories if they don't exist
const fs = require('fs');
const uploadDirs = ['uploads', 'uploads/profiles', 'uploads/temp', 'uploads/certificates', 'uploads/course-content'];
uploadDirs.forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Routes with specific security middleware
app.use('/api/auth', security.authRateLimit, authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/interview', security.aiRateLimit, interviewRoutes);
app.use('/api/resume', security.aiRateLimit, resumeRoutes);
app.use('/api/placements', placementsRoutes);
app.use('/api/elearning', security.elearningRateLimit, elearningRoutes);
app.use('/api/ai-mentor', security.aiRateLimit, aiMentorRoutes);

// Health check route
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Codesperhee backend server is running',
    environment: secureConfig.get('server.nodeEnv'),
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    security: 'enabled'
  });
});

// Security error handler (must be before general error handler)
app.use(security.securityErrorHandler);

// Error handling middleware
app.use((err, req, res, next) => {
  // Log security events for suspicious errors
  if (err.name === 'ValidationError' || err.code === 'LIMIT_FILE_SIZE') {
    security.logSecurityEvent('ERROR_INTERCEPTED', {
      errorType: err.name || 'Unknown',
      errorCode: err.code || 'None',
      message: err.message
    }, req);
  }
  
  console.error('🚨 Server Error:', {
    message: err.message,
    stack: secureConfig.get('server.nodeEnv') === 'development' ? err.stack : undefined,
    path: req.path,
    method: req.method,
    ip: req.ip
  });
  
  // Don't expose internal errors in production
  const isDev = secureConfig.get('server.nodeEnv') === 'development';
  
  res.status(500).json({
    success: false,
    message: isDev ? err.message : 'Internal server error',
    error: isDev ? {
      name: err.name,
      message: err.message,
      stack: err.stack
    } : undefined
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

// Only start server if not in test mode
if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Codesperhee backend server running on port ${PORT}`);
    console.log(`🏥 Health check: http://localhost:${PORT}/health`);
    console.log(`📱 Mobile access: http://172.7.37.0:${PORT}/health`);
    console.log(`🔑 Available APIs:`);
    console.log(`   • Auth API: /api/auth`);
    console.log(`   • Profile API: /api/profile`);
    console.log(`   • Interview AI: /api/interview`);
    console.log(`   • Resume Analysis: /api/resume`);
    console.log(`   • Job Placements: /api/placements`);
    console.log(`   • E-Learning System: /api/elearning`);
    console.log(`   • AI Mentor: /api/ai-mentor`);
  });
}

module.exports = app;
