const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../server');
const User = require('../models/User');

let mongoServer;

beforeAll(async () => {
  // Create an in-memory MongoDB instance for testing
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  
  // Close any existing connections
  await mongoose.disconnect();
  
  // Connect to the in-memory database
  await mongoose.connect(mongoUri, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });
});

afterAll(async () => {
  // Cleanup
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  // Clear all test data before each test
  await User.deleteMany({});
});

describe('Authentication API', () => {
  describe('POST /api/auth/signup', () => {
    it('should create a new user successfully', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        phoneNumber: '1234567890'
      };

      const response = await request(app)
        .post('/api/auth/signup')
        .send(userData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('Registration successful');
      expect(response.body.data.email).toBe(userData.email);
      expect(response.body.data.userId).toBeDefined();
    });

    it('should not create user with existing email', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };

      // Create first user
      await request(app)
        .post('/api/auth/signup')
        .send(userData);

      // Try to create duplicate
      const response = await request(app)
        .post('/api/auth/signup')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already exists');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/signup')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('required fields');
    });

    it('should validate password length', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: '12345' // Too short
      };

      const response = await request(app)
        .post('/api/auth/signup')
        .send(userData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('at least 6 characters');
    });

    it('should validate email format', async () => {
      const userData = {
        name: 'Test User',
        email: 'invalid-email',
        password: 'password123'
      };

      const response = await request(app)
        .post('/api/auth/signup')
        .send(userData)
        .expect(500); // Will fail at model validation

      expect(response.body.success).toBe(false);
    });

    it('should validate phone number format if provided', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        phoneNumber: '123' // Invalid phone number
      };

      const response = await request(app)
        .post('/api/auth/signup')
        .send(userData)
        .expect(500); // Will fail at model validation

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      // Create a verified user for login tests
      const user = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        isVerified: true
      });
      await user.save();
    });

    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123'
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toBe('Login successful');
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.user.email).toBe('test@example.com');
    });

    it('should not login with invalid password', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'test@example.com',
          password: 'wrongpassword'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });

    it('should not login with non-existent email', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'nonexistent@example.com',
          password: 'password123'
        })
        .expect(401);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });

    it('should require email verification for unverified users', async () => {
      // Create an unverified user
      const unverifiedUser = new User({
        name: 'Unverified User',
        email: 'unverified@example.com',
        password: 'password123',
        isVerified: false
      });
      await unverifiedUser.save();

      const response = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'unverified@example.com',
          password: 'password123'
        })
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('verify');
      expect(response.body.data.requiresVerification).toBe(true);
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({})
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('email and password');
    });
  });

  describe('POST /api/auth/verify-otp', () => {
    let testUser;
    let testOTP;

    beforeEach(async () => {
      testUser = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        isVerified: false
      });
      testOTP = testUser.generateOTP();
      await testUser.save();
    });

    it('should verify user with valid OTP', async () => {
      const response = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          userId: testUser._id.toString(),
          otp: testOTP
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('verified successfully');
      expect(response.body.data.token).toBeDefined();

      // Check that user is now verified
      const updatedUser = await User.findById(testUser._id);
      expect(updatedUser.isVerified).toBe(true);
      expect(updatedUser.otp).toBeUndefined();
    });

    it('should not verify with invalid OTP', async () => {
      const response = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          userId: testUser._id.toString(),
          otp: '000000'
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid');
    });

    it('should not verify with expired OTP', async () => {
      // Manually set OTP to expired
      testUser.otp.expiresAt = new Date(Date.now() - 1000);
      await testUser.save();

      const response = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          userId: testUser._id.toString(),
          otp: testOTP
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Invalid or expired');
    });

    it('should validate OTP format', async () => {
      const response = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          userId: testUser._id.toString(),
          otp: '123' // Too short
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('6 digits');
    });

    it('should handle non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/verify-otp')
        .send({
          userId: '507f1f77bcf86cd799439011', // Valid but non-existent MongoDB ID
          otp: '123456'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not found');
    });
  });

  describe('POST /api/auth/resend-otp', () => {
    let testUser;

    beforeEach(async () => {
      testUser = new User({
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        isVerified: false
      });
      await testUser.save();
    });

    it('should resend OTP for unverified user', async () => {
      const response = await request(app)
        .post('/api/auth/resend-otp')
        .send({
          userId: testUser._id.toString()
        })
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('resent');

      // Check that new OTP was generated
      const updatedUser = await User.findById(testUser._id);
      expect(updatedUser.otp.code).toBeDefined();
      expect(updatedUser.otp.expiresAt).toBeDefined();
    });

    it('should not resend OTP for verified user', async () => {
      testUser.isVerified = true;
      await testUser.save();

      const response = await request(app)
        .post('/api/auth/resend-otp')
        .send({
          userId: testUser._id.toString()
        })
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('already verified');
    });

    it('should handle non-existent user', async () => {
      const response = await request(app)
        .post('/api/auth/resend-otp')
        .send({
          userId: '507f1f77bcf86cd799439011'
        })
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not found');
    });
  });
});
