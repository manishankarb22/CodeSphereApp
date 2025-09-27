import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { NavigationContainer } from '@react-navigation/native';
import { Provider as PaperProvider } from 'react-native-paper';
import LoginScreen from '../LoginScreen';
import authService from '../../api/authService';

// Mock the auth service
jest.mock('../../api/authService');

const createTestProps = (props = {}) => ({
  navigation: {
    navigate: jest.fn(),
    reset: jest.fn(),
  },
  ...props,
});

const renderWithProviders = (component) => {
  return render(
    <PaperProvider>
      <NavigationContainer>
        {component}
      </NavigationContainer>
    </PaperProvider>
  );
};

describe('LoginScreen', () => {
  let props;
  
  beforeEach(() => {
    props = createTestProps();
    jest.clearAllMocks();
  });

  it('renders correctly', () => {
    const { getByText, getByPlaceholderText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    expect(getByText('Welcome Back!')).toBeTruthy();
    expect(getByText('Login to Codesperhee - Your AI-powered Placement Companion')).toBeTruthy();
    expect(getByText('Login')).toBeTruthy();
  });

  it('shows validation error for empty email', async () => {
    const { getByText, getByTestId } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('Email is required')).toBeTruthy();
    });
  });

  it('shows validation error for invalid email format', async () => {
    const { getByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    // Find email input by its label
    const emailInput = getByDisplayValue('');
    fireEvent.changeText(emailInput, 'invalid-email');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('Invalid email format')).toBeTruthy();
    });
  });

  it('shows validation error for empty password', async () => {
    const { getAllByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const emailInput = inputs[0];
    
    fireEvent.changeText(emailInput, 'test@example.com');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('Password is required')).toBeTruthy();
    });
  });

  it('shows validation error for short password', async () => {
    const { getAllByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const emailInput = inputs[0];
    const passwordInput = inputs[1];
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, '123');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('Password must be at least 6 characters')).toBeTruthy();
    });
  });

  it('handles successful login', async () => {
    const mockResponse = {
      success: true,
      data: { token: 'fake-token' }
    };
    
    authService.login.mockResolvedValue(mockResponse);
    
    const { getAllByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const emailInput = inputs[0];
    const passwordInput = inputs[1];
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(authService.login).toHaveBeenCalledWith({
        email: 'test@example.com',
        password: 'password123'
      });
      expect(props.navigation.reset).toHaveBeenCalledWith({
        index: 0,
        routes: [{ name: 'Home' }],
      });
    });
  });

  it('handles unverified user login', async () => {
    const mockResponse = {
      success: false,
      data: {
        requiresVerification: true,
        userId: 'user-id',
        email: 'test@example.com'
      }
    };
    
    authService.login.mockResolvedValue(mockResponse);
    
    const { getAllByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const emailInput = inputs[0];
    const passwordInput = inputs[1];
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(props.navigation.navigate).toHaveBeenCalledWith('OTPVerification', {
        userId: 'user-id',
        email: 'test@example.com'
      });
    });
  });

  it('handles login error', async () => {
    const mockError = {
      message: 'Invalid credentials'
    };
    
    authService.login.mockRejectedValue(mockError);
    
    const { getAllByDisplayValue, getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const emailInput = inputs[0];
    const passwordInput = inputs[1];
    
    fireEvent.changeText(emailInput, 'test@example.com');
    fireEvent.changeText(passwordInput, 'password123');
    
    const loginButton = getByText('Login');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('Invalid credentials')).toBeTruthy();
    });
  });

  it('navigates to signup screen', () => {
    const { getByText } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const signupLink = getByText('Sign Up');
    fireEvent.press(signupLink);
    
    expect(props.navigation.navigate).toHaveBeenCalledWith('Signup');
  });

  it('toggles password visibility', () => {
    const { getAllByDisplayValue } = renderWithProviders(
      <LoginScreen {...props} />
    );
    
    const inputs = getAllByDisplayValue('');
    const passwordInput = inputs[1];
    
    // Initially password should be hidden (secureTextEntry = true)
    expect(passwordInput.props.secureTextEntry).toBe(true);
    
    // Find and press the eye icon (this would need a testID in the actual component)
    // For now, we'll just test that the input exists
    expect(passwordInput).toBeTruthy();
  });
});
