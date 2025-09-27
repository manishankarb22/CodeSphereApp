import authService from '../authService';
import api from '../config';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Mock the API module
jest.mock('../config');
jest.mock('@react-native-async-storage/async-storage');

describe('AuthService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    AsyncStorage.clear();
  });

  describe('signup', () => {
    it('should make a POST request to signup endpoint', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };
      
      const mockResponse = {
        data: {
          success: true,
          message: 'Registration successful',
          data: { userId: '123', email: 'test@example.com' }
        }
      };
      
      api.post.mockResolvedValue(mockResponse);
      
      const result = await authService.signup(userData);
      
      expect(api.post).toHaveBeenCalledWith('/auth/signup', userData);
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle signup errors', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123'
      };
      
      const mockError = {
        response: {
          data: {
            success: false,
            message: 'User already exists'
          }
        }
      };
      
      api.post.mockRejectedValue(mockError);
      
      await expect(authService.signup(userData)).rejects.toEqual(mockError.response.data);
    });
  });

  describe('login', () => {
    it('should make a POST request to login endpoint and save token', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123'
      };
      
      const mockResponse = {
        data: {
          success: true,
          data: {
            token: 'fake-jwt-token',
            user: {
              id: '123',
              name: 'Test User',
              email: 'test@example.com'
            }
          }
        }
      };
      
      api.post.mockResolvedValue(mockResponse);
      AsyncStorage.setItem.mockResolvedValue(true);
      
      const result = await authService.login(credentials);
      
      expect(api.post).toHaveBeenCalledWith('/auth/login', credentials);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('authToken', 'fake-jwt-token');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('userData', JSON.stringify(mockResponse.data.data.user));
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle login without saving token if unsuccessful', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };
      
      const mockResponse = {
        data: {
          success: false,
          message: 'Invalid credentials'
        }
      };
      
      api.post.mockResolvedValue(mockResponse);
      
      const result = await authService.login(credentials);
      
      expect(api.post).toHaveBeenCalledWith('/auth/login', credentials);
      expect(AsyncStorage.setItem).not.toHaveBeenCalled();
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle login errors', async () => {
      const credentials = {
        email: 'test@example.com',
        password: 'password123'
      };
      
      const mockError = {
        response: {
          data: {
            success: false,
            message: 'Server error'
          }
        }
      };
      
      api.post.mockRejectedValue(mockError);
      
      await expect(authService.login(credentials)).rejects.toEqual(mockError.response.data);
    });
  });

  describe('verifyOTP', () => {
    it('should verify OTP and save token on success', async () => {
      const userId = '123';
      const otp = '123456';
      
      const mockResponse = {
        data: {
          success: true,
          data: {
            token: 'fake-jwt-token',
            user: {
              id: '123',
              name: 'Test User',
              email: 'test@example.com'
            }
          }
        }
      };
      
      api.post.mockResolvedValue(mockResponse);
      AsyncStorage.setItem.mockResolvedValue(true);
      
      const result = await authService.verifyOTP(userId, otp);
      
      expect(api.post).toHaveBeenCalledWith('/auth/verify-otp', { userId, otp });
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('authToken', 'fake-jwt-token');
      expect(AsyncStorage.setItem).toHaveBeenCalledWith('userData', JSON.stringify(mockResponse.data.data.user));
      expect(result).toEqual(mockResponse.data);
    });

    it('should handle invalid OTP', async () => {
      const userId = '123';
      const otp = '000000';
      
      const mockError = {
        response: {
          data: {
            success: false,
            message: 'Invalid OTP'
          }
        }
      };
      
      api.post.mockRejectedValue(mockError);
      
      await expect(authService.verifyOTP(userId, otp)).rejects.toEqual(mockError.response.data);
    });
  });

  describe('resendOTP', () => {
    it('should resend OTP successfully', async () => {
      const userId = '123';
      
      const mockResponse = {
        data: {
          success: true,
          message: 'OTP has been resent'
        }
      };
      
      api.post.mockResolvedValue(mockResponse);
      
      const result = await authService.resendOTP(userId);
      
      expect(api.post).toHaveBeenCalledWith('/auth/resend-otp', { userId });
      expect(result).toEqual(mockResponse.data);
    });
  });

  describe('logout', () => {
    it('should clear stored data', async () => {
      AsyncStorage.removeItem.mockResolvedValue(true);
      
      const result = await authService.logout();
      
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('authToken');
      expect(AsyncStorage.removeItem).toHaveBeenCalledWith('userData');
      expect(result).toBe(true);
    });

    it('should return false on error', async () => {
      AsyncStorage.removeItem.mockRejectedValue(new Error('Storage error'));
      
      const result = await authService.logout();
      
      expect(result).toBe(false);
    });
  });

  describe('getCurrentUser', () => {
    it('should return parsed user data', async () => {
      const userData = {
        id: '123',
        name: 'Test User',
        email: 'test@example.com'
      };
      
      AsyncStorage.getItem.mockResolvedValue(JSON.stringify(userData));
      
      const result = await authService.getCurrentUser();
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('userData');
      expect(result).toEqual(userData);
    });

    it('should return null if no user data', async () => {
      AsyncStorage.getItem.mockResolvedValue(null);
      
      const result = await authService.getCurrentUser();
      
      expect(result).toBe(null);
    });

    it('should return null on error', async () => {
      AsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
      
      const result = await authService.getCurrentUser();
      
      expect(result).toBe(null);
    });
  });

  describe('isLoggedIn', () => {
    it('should return true if token exists', async () => {
      AsyncStorage.getItem.mockResolvedValue('fake-token');
      
      const result = await authService.isLoggedIn();
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('authToken');
      expect(result).toBe(true);
    });

    it('should return false if no token', async () => {
      AsyncStorage.getItem.mockResolvedValue(null);
      
      const result = await authService.isLoggedIn();
      
      expect(result).toBe(false);
    });

    it('should return false on error', async () => {
      AsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
      
      const result = await authService.isLoggedIn();
      
      expect(result).toBe(false);
    });
  });
});
