import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Utility to migrate from old token key ('token') to new key ('authToken')
 * This ensures backward compatibility for users who might have tokens stored with the old key
 */
class TokenMigration {
  
  /**
   * Check and migrate token from old key to new key if needed
   */
  static async migrateTokenIfNeeded() {
    try {
      console.log('🔄 Checking for token migration...');
      
      // Check if we already have authToken
      const authToken = await AsyncStorage.getItem('authToken');
      if (authToken) {
        console.log('✅ authToken already exists, no migration needed');
        return true;
      }
      
      // Check if we have old token key
      const oldToken = await AsyncStorage.getItem('token');
      if (oldToken) {
        console.log('🔄 Found old token, migrating to new key...');
        
        // Copy old token to new key
        await AsyncStorage.setItem('authToken', oldToken);
        
        // Remove old key
        await AsyncStorage.removeItem('token');
        
        console.log('✅ Token migration completed successfully');
        return true;
      }
      
      console.log('ℹ️ No token found to migrate');
      return false;
      
    } catch (error) {
      console.error('❌ Error during token migration:', error);
      return false;
    }
  }
  
  /**
   * Clear all authentication related storage (useful for debugging)
   */
  static async clearAllAuthStorage() {
    try {
      console.log('🧹 Clearing all auth storage...');
      
      await AsyncStorage.multiRemove([
        'authToken',
        'token', // old key
        'userData'
      ]);
      
      console.log('✅ All auth storage cleared');
      
    } catch (error) {
      console.error('❌ Error clearing auth storage:', error);
    }
  }
  
  /**
   * Debug function to show all storage keys and values
   */
  static async debugStorage() {
    try {
      console.log('🔍 === STORAGE DEBUG ===');
      
      const keys = ['authToken', 'token', 'userData'];
      const values = await AsyncStorage.multiGet(keys);
      
      values.forEach(([key, value]) => {
        console.log(`${key}:`, value ? 'EXISTS' : 'NULL');
      });
      
      console.log('🔍 === END DEBUG ===');
      
    } catch (error) {
      console.error('❌ Storage debug error:', error);
    }
  }
}

export default TokenMigration;
