const express = require('express');
const router = express.Router();
const { signup, login, verifyOTP, resendOTP, forgotPassword, resetPassword, getMe } = require('../controllers/authController');
const { required: auth } = require('../middleware/auth');

// Validation middleware
const validateSignup = (req, res, next) => {
  const { name, email, password } = req.body;
  
  if (!name || !email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide all required fields: name, email, and password'
    });
  }
  
  if (password.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'Password must be at least 6 characters long'
    });
  }
  
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: 'Please provide email and password'
    });
  }
  
  next();
};

const validateOTP = (req, res, next) => {
  const { userId, otp } = req.body;
  
  if (!userId || !otp) {
    return res.status(400).json({
      success: false,
      message: 'Please provide userId and OTP'
    });
  }
  
  if (otp.length !== 6) {
    return res.status(400).json({
      success: false,
      message: 'OTP must be 6 digits'
    });
  }
  
  next();
};

const validateForgotPassword = (req, res, next) => {
  const { email } = req.body;
  
  if (!email) {
    return res.status(400).json({
      success: false,
      message: 'Please provide email address'
    });
  }
  
  next();
};

const validateResetPassword = (req, res, next) => {
  const { userId, otp, newPassword } = req.body;
  
  if (!userId || !otp || !newPassword) {
    return res.status(400).json({
      success: false,
      message: 'Please provide userId, OTP, and new password'
    });
  }
  
  if (otp.length !== 6) {
    return res.status(400).json({
      success: false,
      message: 'OTP must be 6 digits'
    });
  }
  
  if (newPassword.length < 6) {
    return res.status(400).json({
      success: false,
      message: 'New password must be at least 6 characters long'
    });
  }
  
  next();
};

// Auth routes
router.post('/signup', validateSignup, signup);
router.post('/login', validateLogin, login);
router.post('/verify-otp', validateOTP, verifyOTP);
router.post('/resend-otp', resendOTP);
router.post('/forgot-password', validateForgotPassword, forgotPassword);
router.post('/reset-password', validateResetPassword, resetPassword);

// Protected routes
router.get('/me', auth, getMe);

module.exports = router;
