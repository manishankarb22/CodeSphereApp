// Email validation
export const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation
export const isValidPassword = (password) => {
  return password && password.length >= 6;
};

// Phone number validation (Indian format)
export const isValidPhoneNumber = (phoneNumber) => {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(phoneNumber);
};

// Name validation
export const isValidName = (name) => {
  return name && name.trim().length >= 2;
};

// OTP validation
export const isValidOTP = (otp) => {
  const otpRegex = /^[0-9]{6}$/;
  return otpRegex.test(otp);
};

// Form validation for signup
export const validateSignupForm = (formData) => {
  const errors = {};
  
  if (!isValidName(formData.name)) {
    errors.name = 'Name must be at least 2 characters long';
  }
  
  if (!isValidEmail(formData.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  if (!isValidPassword(formData.password)) {
    errors.password = 'Password must be at least 6 characters long';
  }
  
  if (formData.password !== formData.confirmPassword) {
    errors.confirmPassword = 'Passwords do not match';
  }
  
  if (formData.phoneNumber && !isValidPhoneNumber(formData.phoneNumber)) {
    errors.phoneNumber = 'Please enter a valid 10-digit phone number';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Form validation for login
export const validateLoginForm = (formData) => {
  const errors = {};
  
  if (!isValidEmail(formData.email)) {
    errors.email = 'Please enter a valid email address';
  }
  
  if (!isValidPassword(formData.password)) {
    errors.password = 'Password must be at least 6 characters long';
  }
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
};

// Sanitize input (remove extra spaces, convert to lowercase for email)
export const sanitizeInput = {
  email: (email) => email.trim().toLowerCase(),
  name: (name) => name.trim(),
  phoneNumber: (phone) => phone.replace(/[^0-9]/g, '').slice(0, 10)
};
