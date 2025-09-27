const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// Import User model
require('./models/User');

async function createTestUserAndAuth() {
  console.log('🔐 Creating test user and authentication token\n');
  
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_NIM_API_KEY || 'mongodb://localhost:27017/codesperhee', {});
    console.log('📊 Connected to MongoDB');

    const User = require('./models/User');

    // Test user data
    const testUser = {
      name: 'Test User',
      email: 'testuser@example.com',
      password: 'TestPass123!',
      phoneNumber: '1234567890'
    };

    // Check if user already exists
    let user = await User.findOne({ email: testUser.email });
    
    if (user) {
      console.log('✅ Test user already exists');
    } else {
      console.log('👤 Creating new test user...');
      
      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(testUser.password, salt);

      // Create user
      user = new User({
        name: testUser.name,
        email: testUser.email,
        password: hashedPassword,
        phoneNumber: testUser.phoneNumber,
        isVerified: true, // Skip email verification for testing
        skills: ['React Native', 'JavaScript', 'Mobile Development'],
        bio: 'Test user for quiz system testing'
      });

      await user.save();
      console.log('✅ Test user created successfully');
    }

    // Generate JWT token
    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';
    const token = jwt.sign(
      { 
        userId: user._id.toString(),
        email: user.email,
        role: user.role 
      },
      JWT_SECRET,
      { expiresIn: '30d' } // 30 days expiration
    );

    console.log('\n🎟️ Authentication Token Generated:');
    console.log('━'.repeat(80));
    console.log(`Bearer ${token}`);
    console.log('━'.repeat(80));
    
    console.log('\n📋 User Details:');
    console.log(`   👤 ID: ${user._id}`);
    console.log(`   📧 Email: ${user.email}`);
    console.log(`   🏷️  Role: ${user.role}`);
    console.log(`   ✅ Verified: ${user.isVerified}`);

    console.log('\n🔧 Usage Instructions:');
    console.log('1. Copy the Bearer token above');
    console.log('2. Use it in Authorization header: "Authorization: Bearer <token>"');
    console.log('3. Token is valid for 30 days');
    console.log('4. Use this for testing quiz APIs');

    // Test the token by decoding it
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      console.log('\n✅ Token verification successful:');
      console.log(`   User ID: ${decoded.userId}`);
      console.log(`   Email: ${decoded.email}`);
      console.log(`   Role: ${decoded.role}`);
      console.log(`   Expires: ${new Date(decoded.exp * 1000).toISOString()}`);
    } catch (tokenError) {
      console.error('❌ Token verification failed:', tokenError.message);
    }

    return {
      user: {
        id: user._id.toString(),
        email: user.email,
        role: user.role
      },
      token
    };

  } catch (error) {
    console.error('❌ Error creating test user:', error.message);
    console.error('Stack:', error.stack);
    throw error;
  } finally {
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
  }
}

// Export for use in other test files
module.exports = { createTestUserAndAuth };

// Run if called directly
if (require.main === module) {
  createTestUserAndAuth()
    .then((result) => {
      console.log('\n🎉 Test user and auth token ready!');
      console.log('\n🧪 Next steps:');
      console.log('   1. Use the token above to test quiz APIs');
      console.log('   2. Update your frontend to use proper authentication');
      console.log('   3. Ensure frontend stores and sends the JWT token correctly');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Failed to create test user:', error.message);
      process.exit(1);
    });
}
