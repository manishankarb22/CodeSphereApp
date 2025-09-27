const mongoose = require('mongoose');
const connectDB = require('../config/database');
const Topic = require('../models/Topic');
const Module = require('../models/Module');
const User = require('../models/User');
const { coursesData } = require('./coursesData');

async function seedCourses() {
  try {
    // Connect to database
    await connectDB();
    console.log('Connected to database for seeding');

    // Find or create an admin user for course ownership
    let adminUser = await User.findOne({ role: 'admin' });
    if (!adminUser) {
      // Create a default admin user if none exists
      adminUser = new User({
        name: 'System Admin',
        email: 'admin@codesperhee.com',
        password: 'hashedPassword123', // This would be properly hashed
        role: 'admin',
        isVerified: true
      });
      await adminUser.save();
      console.log('Created default admin user for course ownership');
    }

    // Clear existing topics and modules (optional - remove this in production)
    console.log('Clearing existing courses...');
    await Module.deleteMany({});
    await Topic.deleteMany({});

    // Create topics and modules
    for (const courseData of coursesData) {
      const { modules, ...topicData } = courseData;
      
      // Update createdBy to actual admin user ID
      topicData.createdBy = adminUser._id;
      
      // Create topic
      console.log(`Creating topic: ${topicData.title}`);
      const topic = new Topic(topicData);
      await topic.save();

      // Create modules for this topic if they exist
      if (modules && modules.length > 0) {
        console.log(`Creating ${modules.length} modules for ${topicData.title}`);
        
        for (const moduleData of modules) {
          const module = new Module({
            ...moduleData,
            topicId: topic._id,
            status: 'published' // Ensure modules are published
          });
          await module.save();
        }
      }

      // Calculate and update total modules count
      const moduleCount = await Module.countDocuments({ 
        topicId: topic._id, 
        status: 'published' 
      });
      
      await Topic.findByIdAndUpdate(topic._id, {
        $inc: { 'stats.totalEnrollments': 0 } // This ensures stats exist
      });

      console.log(`✅ Created topic "${topicData.title}" with ${moduleCount} modules`);
    }

    console.log('\n🎉 Database seeding completed successfully!');
    console.log(`📚 Total topics created: ${coursesData.length}`);
    
    // Log summary
    const topicCount = await Topic.countDocuments();
    const moduleCount = await Module.countDocuments();
    console.log(`📊 Database contains: ${topicCount} topics and ${moduleCount} modules`);

    // Close connection
    await mongoose.connection.close();
    console.log('Database connection closed');

  } catch (error) {
    console.error('❌ Error seeding database:', error);
    process.exit(1);
  }
}

// Run the seed script if called directly
if (require.main === module) {
  seedCourses();
}

module.exports = seedCourses;
