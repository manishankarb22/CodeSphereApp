const crypto = require('crypto');
require('dotenv').config();

class SecureConfig {
  constructor() {
    this.requiredEnvVars = [
      'MONGODB_URI',
      'JWT_SECRET',
      'EMAIL_USER',
      'EMAIL_PASS',
      'NVIDIA_NIM_API_KEY',
      'NVIDIA_NIM_BASE_URL'
    ];
    this.config = {};
    this.isValidated = false;
    this.initializeConfig();
  }

  initializeConfig() {
    try {
      // Validate all required environment variables
      this.validateEnvironmentVariables();
      
      // Set up secure configuration
      this.config = {
        server: {
          port: this.getSecureEnvVar('PORT', '5000'),
          nodeEnv: this.getSecureEnvVar('NODE_ENV', 'development'),
          isProduction: this.getSecureEnvVar('NODE_ENV') === 'production'
        },
        database: {
          uri: this.getSecureEnvVar('MONGODB_URI'),
          options: {
            useNewUrlParser: true,
            useUnifiedTopology: true,
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
          }
        },
        jwt: {
          secret: this.getSecureEnvVar('JWT_SECRET'),
          expiresIn: '24h',
          issuer: 'codesperhee',
          algorithm: 'HS256'
        },
        email: {
          user: this.getSecureEnvVar('EMAIL_USER'),
          pass: this.getSecureEnvVar('EMAIL_PASS'),
          service: 'gmail',
          otpExpiryMinutes: parseInt(this.getSecureEnvVar('OTP_EXPIRY_MINUTES', '10'))
        },
        nvidia: {
          apiKey: this.getSecureEnvVar('NVIDIA_NIM_API_KEY'),
          baseUrl: this.getSecureEnvVar('NVIDIA_NIM_BASE_URL'),
          defaultModel: this.getSecureEnvVar('NVIDIA_NIM_DEFAULT_MODEL', 'nvidia/llama-3.1-nemotron-70b-instruct'),
          timeout: 60000,
          maxRetries: 3
        },
        security: {
          rateLimitMax: parseInt(this.getSecureEnvVar('API_RATE_LIMIT', '500')),
          rateLimitWindowMs: parseInt(this.getSecureEnvVar('API_WINDOW_MINUTES', '15')) * 60 * 1000,
          allowedOrigins: this.getSecureEnvVar('ALLOWED_ORIGINS', 'http://localhost:3000').split(','),
          bcryptRounds: 12,
          maxLoginAttempts: 5,
          lockoutDuration: 15 * 60 * 1000 // 15 minutes
        }
      };

      this.isValidated = true;
      this.logConfigurationStatus();
    } catch (error) {
      console.error('🚨 Configuration initialization failed:', error.message);
      process.exit(1);
    }
  }

  validateEnvironmentVariables() {
    const missing = [];
    const weak = [];

    this.requiredEnvVars.forEach(varName => {
      const value = process.env[varName];
      
      if (!value) {
        missing.push(varName);
      } else {
        // Check for weak or default values
        if (this.isWeakValue(varName, value)) {
          weak.push(varName);
        }
      }
    });

    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }

    if (weak.length > 0 && process.env.NODE_ENV === 'production') {
      throw new Error(`Weak or default values detected in production: ${weak.join(', ')}`);
    }

    if (weak.length > 0) {
      console.warn('⚠️  Warning: Weak or default values detected:', weak.join(', '));
      console.warn('⚠️  Please update these values before deploying to production!');
    }

    // Validate JWT secret strength
    this.validateJWTSecret();
  }

  isWeakValue(varName, value) {
    // Skip validation for NVIDIA API keys as they have specific format
    if (varName === 'NVIDIA_NIM_API_KEY' && value.startsWith('nvapi-')) {
      return false;
    }
    
    const weakPatterns = [
      'your_',
      'change_this',
      'default_',
      'example_',
      'test_',
      '123',
      'password',
      'secret'
    ];

    const lowerValue = value.toLowerCase();
    return weakPatterns.some(pattern => lowerValue.includes(pattern)) || 
           (varName === 'JWT_SECRET' && value.length < 32);
  }

  validateJWTSecret() {
    const jwtSecret = process.env.JWT_SECRET;
    
    if (jwtSecret.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters long for security');
    }

    // Check for common weak patterns
    if (this.isWeakValue('JWT_SECRET', jwtSecret)) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('JWT_SECRET appears to be a default or weak value in production');
      } else {
        console.warn('⚠️  JWT_SECRET appears to be weak. Generate a strong secret for production!');
      }
    }
  }

  getSecureEnvVar(name, defaultValue = null) {
    const value = process.env[name] || defaultValue;
    
    if (!value) {
      throw new Error(`Environment variable ${name} is required but not set`);
    }

    return value;
  }

  // Generate a secure JWT secret
  generateSecureJWTSecret() {
    return crypto.randomBytes(64).toString('hex');
  }

  // Sanitize configuration for logging (remove sensitive data)
  getSanitizedConfig() {
    const sanitized = JSON.parse(JSON.stringify(this.config));
    
    // Remove sensitive data
    if (sanitized.jwt) sanitized.jwt.secret = '[HIDDEN]';
    if (sanitized.email) sanitized.email.pass = '[HIDDEN]';
    if (sanitized.nvidia) sanitized.nvidia.apiKey = '[HIDDEN]';
    if (sanitized.database) sanitized.database.uri = this.sanitizeConnectionString(sanitized.database.uri);

    return sanitized;
  }

  sanitizeConnectionString(connectionString) {
    // Hide passwords in connection strings
    return connectionString.replace(/(:\/\/[^:]+:)[^@]+(@)/, '$1[HIDDEN]$2');
  }

  logConfigurationStatus() {
    console.log('✅ Secure configuration initialized successfully');
    console.log('🔧 Environment:', this.config.server.nodeEnv);
    console.log('🔐 Security features enabled');
    
    if (process.env.NODE_ENV === 'development') {
      console.log('📋 Configuration (sanitized):');
      console.log(JSON.stringify(this.getSanitizedConfig(), null, 2));
    }
  }

  // Get configuration values
  get(path) {
    if (!this.isValidated) {
      throw new Error('Configuration not validated. Cannot access config values.');
    }

    const pathArray = path.split('.');
    let current = this.config;

    for (const key of pathArray) {
      if (current[key] === undefined) {
        return null;
      }
      current = current[key];
    }

    return current;
  }

  // Check if running in production
  isProduction() {
    return this.get('server.isProduction');
  }

  // Validate API key format
  validateAPIKey(apiKey, keyName) {
    if (!apiKey || typeof apiKey !== 'string') {
      throw new Error(`${keyName} must be a non-empty string`);
    }

    if (apiKey.length < 20) {
      throw new Error(`${keyName} appears to be too short to be valid`);
    }

    if (this.isWeakValue(keyName, apiKey)) {
      throw new Error(`${keyName} appears to be a default or example value`);
    }

    return true;
  }

  // Get secure headers for API requests
  getSecureHeaders(includeAuth = false, authToken = null) {
    const headers = {
      'Content-Type': 'application/json',
      'User-Agent': 'Codesperhee/1.0',
      'X-Requested-With': 'XMLHttpRequest'
    };

    if (includeAuth && authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    return headers;
  }
}

// Create singleton instance
const secureConfig = new SecureConfig();

module.exports = secureConfig;
