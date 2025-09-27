import { Platform } from 'react-native';

/**
 * Network Configuration for React Native Development
 * 
 * This utility helps determine the correct API base URL for different development scenarios:
 * - Physical device on same network: Use computer's IP address
 * - Android emulator: Use 10.0.2.2
 * - iOS simulator: Use localhost
 */

const getLocalIpAddress = () => {
  // This would typically require a native module or be set manually
  // For now, we'll use a manually configured IP address
  return '172.7.37.0'; // Updated to current network IP address
};

export const getApiBaseUrl = () => {
  if (__DEV__) {
    // Development environment
    if (Platform.OS === 'android') {
      // Check if running on emulator vs physical device
      // For emulator: use 10.0.2.2
      // For physical device: use computer's IP
      return `http://${getLocalIpAddress()}:5000`;
    } else if (Platform.OS === 'ios') {
      // iOS simulator can use localhost
      return 'http://localhost:5000';
    }
  }
  
  // Production or web environment
  return 'https://your-production-api.com';
};

export const testApiConnection = async (baseUrl = getApiBaseUrl()) => {
  try {
    console.log(`Testing connection to: ${baseUrl}`);
    
    const response = await fetch(`${baseUrl}/health`, {
      method: 'GET',
      timeout: 5000,
    });
    
    const result = await response.json();
    console.log('API Connection Test:', result.success ? 'SUCCESS' : 'FAILED');
    return result.success;
  } catch (error) {
    console.error('API Connection Test FAILED:', error.message);
    return false;
  }
};

export const getNetworkDebugInfo = () => {
  return {
    platform: Platform.OS,
    isDev: __DEV__,
    recommendedUrl: getApiBaseUrl(),
    alternatives: [
      'http://localhost:5000 (iOS Simulator)',
      'http://10.0.2.2:5000 (Android Emulator)',
      `http://${getLocalIpAddress()}:5000 (Physical Device)`,
    ]
  };
};

export default {
  getApiBaseUrl,
  testApiConnection,
  getNetworkDebugInfo,
};
