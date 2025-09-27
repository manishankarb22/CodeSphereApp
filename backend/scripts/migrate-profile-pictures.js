const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config({ path: '../.env' });

const migrateProfilePictures = async () => {
  try {
    // Connect to MongoDB
    console.log('🔌 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    
    console.log('✅ Connected to MongoDB');
    
    // Find users with profile pictures but no uploadedAt field
    console.log('🔍 Finding users with profile pictures missing uploadedAt field...');
    
    const usersWithProfilePictures = await User.find({
      'profilePicture.data': { $exists: true, $ne: null },
      'profilePicture.uploadedAt': { $exists: false }
    });
    
    console.log(`📊 Found ${usersWithProfilePictures.length} users with profile pictures to migrate`);
    
    if (usersWithProfilePictures.length === 0) {
      console.log('🎉 No migration needed - all profile pictures already have uploadedAt field');
      return;
    }
    
    // Update each user to add uploadedAt field
    let updatedCount = 0;
    
    for (const user of usersWithProfilePictures) {
      try {
        await User.findByIdAndUpdate(
          user._id,
          {
            $set: {
              'profilePicture.uploadedAt': user.createdAt || new Date()
            }
          }
        );
        
        updatedCount++;
        console.log(`✅ Updated user ${user.email} (${updatedCount}/${usersWithProfilePictures.length})`);
      } catch (updateError) {
        console.error(`❌ Failed to update user ${user.email}:`, updateError.message);
      }
    }
    
    console.log(`🎉 Migration completed! Updated ${updatedCount} users`);
    
    // Verify the migration
    console.log('🔍 Verifying migration...');
    const remainingUsers = await User.find({
      'profilePicture.data': { $exists: true, $ne: null },
      'profilePicture.uploadedAt': { $exists: false }
    });
    
    if (remainingUsers.length === 0) {
      console.log('✅ Migration verification successful - all profile pictures now have uploadedAt field');
    } else {
      console.warn(`⚠️ Migration incomplete - ${remainingUsers.length} users still missing uploadedAt field`);
    }
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
  } finally {
    // Close the database connection
    console.log('🔌 Closing MongoDB connection...');
    await mongoose.connection.close();
    console.log('✅ MongoDB connection closed');
  }
};

// Run the migration if this script is executed directly
if (require.main === module) {
  console.log('🚀 Starting profile picture migration...');
  migrateProfilePictures()
    .then(() => {
      console.log('✨ Migration process completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration process failed:', error);
      process.exit(1);
    });
}

module.exports = migrateProfilePictures;
