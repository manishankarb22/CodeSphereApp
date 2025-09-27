// App Information
export const APP_NAME = 'Codesperhee';
export const APP_TAGLINE = 'Your AI-powered Placement Companion';
export const APP_DESCRIPTION = 'Prepare, Learn, Predict, and Succeed';

// API Configuration
export const API_CONFIG = {
  BASE_URL: 'http://172.7.37.0:5000/api',
  TIMEOUT: 10000,
};

// Storage Keys
export const STORAGE_KEYS = {
  AUTH_TOKEN: 'authToken',
  USER_DATA: 'userData',
  THEME_PREFERENCE: 'themePreference',
  LANGUAGE_PREFERENCE: 'languagePreference',
};

// Authentication
export const AUTH_CONFIG = {
  OTP_LENGTH: 6,
  OTP_EXPIRY_MINUTES: 10,
  PASSWORD_MIN_LENGTH: 6,
  PHONE_NUMBER_LENGTH: 10,
  TOKEN_REFRESH_THRESHOLD: 5 * 60 * 1000, // 5 minutes in milliseconds
};

// Validation Messages
export const VALIDATION_MESSAGES = {
  EMAIL_REQUIRED: 'Email is required',
  EMAIL_INVALID: 'Please enter a valid email address',
  PASSWORD_REQUIRED: 'Password is required',
  PASSWORD_MIN_LENGTH: 'Password must be at least 6 characters long',
  NAME_REQUIRED: 'Name is required',
  NAME_MIN_LENGTH: 'Name must be at least 2 characters long',
  PHONE_INVALID: 'Please enter a valid 10-digit phone number',
  OTP_INVALID: 'Please enter a valid 6-digit OTP',
  PASSWORDS_DONT_MATCH: 'Passwords do not match',
  TERMS_REQUIRED: 'You must agree to the terms and conditions',
};

// Colors
export const COLORS = {
  PRIMARY: '#6200ee',
  PRIMARY_DARK: '#3700b3',
  SECONDARY: '#03dac4',
  BACKGROUND: '#f5f5f5',
  SURFACE: '#ffffff',
  ERROR: '#f44336',
  SUCCESS: '#4caf50',
  WARNING: '#ff9800',
  INFO: '#2196f3',
  TEXT_PRIMARY: '#333333',
  TEXT_SECONDARY: '#666666',
  TEXT_DISABLED: '#999999',
  BORDER: '#dddddd',
  DIVIDER: '#eeeeee',
};

// Dimensions
export const DIMENSIONS = {
  SCREEN_PADDING: 20,
  CARD_PADDING: 16,
  BORDER_RADIUS: 8,
  BUTTON_HEIGHT: 48,
  INPUT_HEIGHT: 56,
  HEADER_HEIGHT: 64,
  TAB_HEIGHT: 56,
};

// Animation Durations
export const ANIMATIONS = {
  FAST: 200,
  NORMAL: 300,
  SLOW: 500,
  VERY_SLOW: 1000,
};

// Screen Names
export const SCREEN_NAMES = {
  // Auth Screens
  LOGIN: 'Login',
  SIGNUP: 'Signup',
  OTP_VERIFICATION: 'OTPVerification',
  FORGOT_PASSWORD: 'ForgotPassword',
  
  // Main Screens
  HOME: 'Home',
  PROFILE: 'Profile',
  SETTINGS: 'Settings',
  
  // Feature Screens
  AI_INTERVIEW: 'AIInterview',
  RESUME_ANALYZER: 'ResumeAnalyzer',
  LEARNING_ASSISTANT: 'LearningAssistant',
  PLACEMENT_PREDICTION: 'PlacementPrediction',
};

// Module Information
export const MODULES = [
  {
    id: 1,
    title: 'AI Interview Assistant',
    description: 'Practice interviews with AI feedback',
    icon: 'microphone',
    color: COLORS.SUCCESS,
    route: SCREEN_NAMES.AI_INTERVIEW,
    isAvailable: true,
  },
  {
    id: 2,
    title: 'Resume Analyzer',
    description: 'Optimize your resume for ATS',
    icon: 'file-document',
    color: COLORS.INFO,
    route: SCREEN_NAMES.RESUME_ANALYZER,
    isAvailable: true,
  },
  {
    id: 3,
    title: 'AI Learning Assistant',
    description: 'Your personalized study buddy',
    icon: 'school',
    color: COLORS.WARNING,
    route: SCREEN_NAMES.LEARNING_ASSISTANT,
    isAvailable: true,
  },
  {
    id: 4,
    title: 'Placement Prediction',
    description: 'Predict your placement chances',
    icon: 'chart-line',
    color: '#9C27B0',
    route: SCREEN_NAMES.PLACEMENT_PREDICTION,
    isAvailable: true,
  },
];

// HTTP Status Codes
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Network error. Please check your connection.',
  SERVER_ERROR: 'Server error. Please try again later.',
  UNKNOWN_ERROR: 'An unexpected error occurred.',
  SESSION_EXPIRED: 'Your session has expired. Please login again.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  USER_NOT_VERIFIED: 'Please verify your email address.',
  OTP_EXPIRED: 'OTP has expired. Please request a new one.',
  OTP_INVALID: 'Invalid OTP. Please check and try again.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Login successful!',
  SIGNUP_SUCCESS: 'Registration successful! Please check your email.',
  OTP_VERIFIED: 'Email verified successfully!',
  OTP_SENT: 'OTP has been sent to your email.',
  PASSWORD_RESET: 'Password reset email sent successfully.',
  PROFILE_UPDATED: 'Profile updated successfully.',
  LOGOUT_SUCCESS: 'Logged out successfully.',
};

// Development Configuration
export const DEV_CONFIG = {
  ENABLE_LOGGING: __DEV__,
  ENABLE_REDUX_LOGGER: __DEV__,
  ENABLE_FLIPPER: __DEV__,
};
