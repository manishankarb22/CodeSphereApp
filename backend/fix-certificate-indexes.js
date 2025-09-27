const mongoose = require('mongoose');
const Certificate = require('./models/Certificate');

async function fixCertificateIndexes() {
  try {
    console.log('🔧 Connecting to MongoDB...');
    await mongoose.connect('mongodb://localhost:27017/codesperhee');
    console.log('✅ Connected to MongoDB');

    const db = mongoose.connection.db;
    const collection = db.collection('certificates');

    console.log('\n📋 Current indexes:');
    const indexes = await collection.indexes();
    indexes.forEach((index, i) => {
      console.log(`${i + 1}. ${JSON.stringify(index.key)} - ${index.name}`);
    });

    // Check for problematic certificateNumber index
    const certificateNumberIndex = indexes.find(index => 
      index.key && index.key.certificateNumber !== undefined
    );

    if (certificateNumberIndex) {
      console.log('\n❌ Found problematic certificateNumber index:', certificateNumberIndex.name);
      console.log('🗑️ Dropping certificateNumber index...');
      
      try {
        await collection.dropIndex(certificateNumberIndex.name);
        console.log('✅ Successfully dropped certificateNumber index');
      } catch (dropError) {
        console.log('⚠️ Could not drop index:', dropError.message);
      }
    } else {
      console.log('\n✅ No problematic certificateNumber index found');
    }

    // Check if there are any certificates with null certificateNumber
    console.log('\n🔍 Checking for certificates with null certificateNumber...');
    const certsWithNullNumber = await collection.find({ certificateNumber: null }).toArray();
    console.log(`Found ${certsWithNullNumber.length} certificates with null certificateNumber`);

    // Remove any certificateNumber fields from existing documents
    if (certsWithNullNumber.length > 0) {
      console.log('🧹 Removing certificateNumber field from existing documents...');
      const updateResult = await collection.updateMany(
        { certificateNumber: { $exists: true } },
        { $unset: { certificateNumber: "" } }
      );
      console.log(`✅ Updated ${updateResult.modifiedCount} documents`);
    }

    // Ensure correct indexes are in place
    console.log('\n🏗️ Ensuring correct indexes are in place...');
    
    // Drop and recreate indexes to ensure they match the schema
    try {
      await Certificate.collection.dropIndexes();
      console.log('✅ Dropped all existing indexes');
    } catch (error) {
      console.log('⚠️ Could not drop all indexes:', error.message);
    }

    // Create the indexes defined in the schema
    await Certificate.ensureIndexes();
    console.log('✅ Created new indexes according to schema');

    console.log('\n📋 New indexes:');
    const newIndexes = await collection.indexes();
    newIndexes.forEach((index, i) => {
      console.log(`${i + 1}. ${JSON.stringify(index.key)} - ${index.name}`);
    });

    console.log('\n🎯 Database fix complete!');
    console.log('✅ The certificate generation error should now be resolved.');

  } catch (error) {
    console.error('❌ Error fixing certificate indexes:', error);
  } finally {
    await mongoose.disconnect();
    console.log('📦 Disconnected from MongoDB');
  }
}

fixCertificateIndexes();
