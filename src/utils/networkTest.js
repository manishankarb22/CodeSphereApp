import api from '../api/config';
import { Alert } from 'react-native';

export const testApiConnection = async () => {
  try {
    console.log('Testing API connection...');
    const response = await api.get('/auth/test', { timeout: 5000 });
    console.log('API connection successful:', response.data);
    return { success: true, data: response.data };
  } catch (error) {
    console.error('API connection failed:', error);
    return { 
      success: false, 
      error: error.message || 'Connection failed',
      details: error.response?.data || error.code
    };
  }
};

export const testNetworkConnectivity = () => {
  Alert.alert(
    'Network Test',
    'This will test your connection to the server. Check the console for detailed results.',
    [
      {
        text: 'Test Connection',
        onPress: async () => {
          const result = await testApiConnection();
          const message = result.success 
            ? 'Connection successful!' 
            : `Connection failed: ${result.error}`;
          
          Alert.alert('Test Result', message);
        }
      },
      { text: 'Cancel', style: 'cancel' }
    ]
  );
};

export const debugImageUpload = (imageData) => {
  console.log('=== IMAGE UPLOAD DEBUG ===');
  console.log('Image URI:', imageData.uri);
  console.log('Image Type:', imageData.mimeType || imageData.type);
  console.log('Image Size:', imageData.fileSize);
  console.log('Image Name:', imageData.fileName || imageData.name);
  console.log('Image Width:', imageData.width);
  console.log('Image Height:', imageData.height);
  console.log('========================');
  
  // Validate image data
  const issues = [];
  if (!imageData.uri) issues.push('Missing URI');
  if (!imageData.mimeType && !imageData.type) issues.push('Missing MIME type');
  if (imageData.fileSize > 10 * 1024 * 1024) issues.push('File too large (>10MB)');
  
  if (issues.length > 0) {
    console.warn('Image validation issues:', issues);
    Alert.alert('Image Issues', issues.join(', '));
    return false;
  }
  
  return true;
};
