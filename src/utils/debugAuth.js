import AsyncStorage from '@react-native-async-storage/async-storage';

export const debugAuthToken = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    const user = await AsyncStorage.getItem('userData');
    
    console.log('🔐 Debug Auth Token Info:');
    console.log('Token exists:', !!token);
    console.log('Token length:', token ? token.length : 0);
    console.log('Token preview:', token ? token.substring(0, 50) + '...' : 'null');
    console.log('User data exists:', !!user);
    
    if (user) {
      try {
        const userData = JSON.parse(user);
        console.log('User ID:', userData.id || userData._id);
        console.log('User email:', userData.email);
        console.log('User verified:', userData.isVerified);
      } catch (e) {
        console.log('Error parsing user data:', e.message);
      }
    }
    
    // Test token format
    if (token) {
      const parts = token.split('.');
      console.log('JWT parts count:', parts.length);
      console.log('Token is valid JWT format:', parts.length === 3);
      if (parts.length === 3) {
        console.log('Token header length:', parts[0].length);
        console.log('Token payload length:', parts[1].length);
        console.log('Token signature length:', parts[2].length);
      }
    }
    
    return { token, user };
  } catch (error) {
    console.error('Error debugging auth token:', error);
    return null;
  }
};

export const clearAuthData = async () => {
  try {
    await AsyncStorage.multiRemove(['authToken', 'userData']);
    console.log('✅ Auth data cleared');
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

export const testApiWithToken = async () => {
  try {
    const token = await AsyncStorage.getItem('authToken');
    if (!token) {
      console.log('❌ No token available for API test');
      return;
    }
    
    console.log('🧪 Testing API with current token...');
    
    const response = await fetch('http://172.7.37.0:5000/api/elearning/topics', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    const result = await response.json();
    console.log('API Test Result:', {
      status: response.status,
      success: result.success,
      message: result.message
    });
    
    if (!result.success) {
      console.log('❌ API call failed:', result.message);
    } else {
      console.log('✅ API call successful');
    }
    
  } catch (error) {
    console.error('❌ Error testing API:', error.message);
  }
};
