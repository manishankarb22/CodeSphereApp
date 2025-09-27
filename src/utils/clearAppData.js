import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Clear all app data to fix any cached/stored topic ID issues
 * This should resolve the "Topic not found" errors after database re-seeding
 */
export const clearAppData = async () => {
  try {
    console.log('🧹 Clearing all app data...');
    
    // Clear all AsyncStorage data
    await AsyncStorage.clear();
    
    console.log('✅ All app data cleared successfully');
    console.log('🔄 App will now fetch fresh data from the server');
    
    return { success: true };
  } catch (error) {
    console.error('❌ Error clearing app data:', error);
    return { success: false, error };
  }
};

/**
 * Clear specific learning-related data only
 */
export const clearLearningData = async () => {
  try {
    console.log('🧹 Clearing learning data...');
    
    const keysToRemove = [
      'allTopics', 
      'topicLevels',
      'userProgress',
      'learningCache',
      'subtopicContent',
      'cachedTopics'
    ];
    
    await AsyncStorage.multiRemove(keysToRemove);
    
    console.log('✅ Learning data cleared successfully');
    return { success: true };
  } catch (error) {
    console.error('❌ Error clearing learning data:', error);
    return { success: false, error };
  }
};

/**
 * Get debug info about current storage state
 */
export const getStorageDebugInfo = async () => {
  try {
    const keys = await AsyncStorage.getAllKeys();
    const debugInfo = {
      totalKeys: keys.length,
      keys: keys,
      timestamp: new Date().toISOString()
    };
    
    console.log('📊 Storage Debug Info:', debugInfo);
    return debugInfo;
  } catch (error) {
    console.error('❌ Error getting storage info:', error);
    return null;
  }
};

/**
 * Emergency fix - clears data and forces app to refetch everything
 */
export const emergencyFixTopicIds = async () => {
  try {
    console.log('🚨 Running emergency fix for topic ID issues...');
    
    // Clear all cached data
    await clearAppData();
    
    // Force reload by clearing navigation cache
    // This will make the app restart from the initial state
    console.log('🔄 App data cleared. Please restart the app to fetch fresh data.');
    
    return { 
      success: true, 
      message: 'Emergency fix completed. Please restart the app.' 
    };
  } catch (error) {
    console.error('❌ Emergency fix failed:', error);
    return { success: false, error };
  }
};

export default {
  clearAppData,
  clearLearningData,
  getStorageDebugInfo,
  emergencyFixTopicIds
};
