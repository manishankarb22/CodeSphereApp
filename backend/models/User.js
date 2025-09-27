const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide your name'],
    trim: true
  },
  email: {
    type: String,
    required: [true, 'Please provide your email'],
    unique: true,
    lowercase: true,
    match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 6,
    select: false
  },
  phoneNumber: {
    type: String,
    required: false,
    match: [/^[0-9]{10}$/, 'Please provide a valid 10-digit phone number']
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  otp: {
    code: String,
    expiresAt: Date
  },
  passwordReset: {
    otp: String,
    expiresAt: Date,
    isUsed: Boolean
  },
  college: {
    type: String,
    required: false
  },
  branch: {
    type: String,
    required: false
  },
  year: {
    type: Number,
    required: false
  },
  skills: [{
    type: String
  }],
  profileCompleted: {
    type: Boolean,
    default: false
  },
  location: {
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  education: {
    degree: String,
    field: String,
    institution: String,
    graduationYear: Number,
    gpa: String
  },
  experience: {
    currentPosition: String,
    company: String,
    yearsOfExperience: Number,
    industry: String,
    workType: {
      type: String,
      enum: ['full-time', 'part-time', 'freelance', 'contract', 'internship', 'unemployed']
    }
  },
  profilePicture: {
    data: Buffer,
    contentType: String,
    filename: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  },
  bio: {
    type: String,
    required: false,
    maxlength: 1000
  },
  personalInfo: {
    dateOfBirth: Date,
    gender: {
      type: String,
      enum: ['male', 'female', 'other', 'prefer-not-to-say']
    },
    maritalStatus: {
      type: String,
      enum: ['single', 'married', 'divorced', 'widowed', 'prefer-not-to-say']
    },
    languages: [{
      language: String,
      proficiency: {
        type: String,
        enum: ['beginner', 'intermediate', 'advanced', 'native']
      }
    }]
  },
  contactInfo: {
    alternateEmail: String,
    emergencyContact: {
      name: String,
      phone: String,
      relationship: String
    },
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      zipCode: String
    }
  },
  socialLinks: {
    linkedin: String,
    github: String,
    twitter: String,
    instagram: String,
    facebook: String,
    portfolio: String,
    personalWebsite: String,
    youtube: String
  },
  professionalInfo: {
    resume: {
      data: Buffer,
      contentType: String,
      filename: String,
      uploadedAt: Date
    },
    portfolio: {
      projects: [{
        title: String,
        description: String,
        technologies: [String],
        link: String,
        github: String,
        completedAt: Date
      }],
      achievements: [{
        title: String,
        description: String,
        date: Date,
        organization: String
      }],
      certifications: [{
        name: String,
        issuer: String,
        issueDate: Date,
        expirationDate: Date,
        credentialId: String,
        credentialUrl: String
      }]
    }
  },
  preferences: {
    emailNotifications: {
      type: Boolean,
      default: true
    },
    pushNotifications: {
      type: Boolean,
      default: true
    },
    smsNotifications: {
      type: Boolean,
      default: false
    },
    marketingEmails: {
      type: Boolean,
      default: false
    },
    theme: {
      type: String,
      enum: ['light', 'dark', 'system'],
      default: 'system'
    },
    language: {
      type: String,
      default: 'en'
    },
    timezone: String,
    currency: {
      type: String,
      default: 'USD'
    },
    privacy: {
      profileVisibility: {
        type: String,
        enum: ['public', 'private', 'contacts-only'],
        default: 'public'
      },
      showEmail: {
        type: Boolean,
        default: false
      },
      showPhone: {
        type: Boolean,
        default: false
      },
      showLocation: {
        type: Boolean,
        default: true
      }
    }
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  lastLogin: {
    type: Date
  },
  // Learning streak and gamification features
  learningStreak: {
    type: Number,
    default: 0
  },
  longestStreak: {
    type: Number,
    default: 0
  },
  streakHistory: [{
    date: Date,
    streak: Number,
    activityType: String,
    timeSpent: Number,
    completedItems: Number
  }],
  streakFreeze: {
    type: Number,
    default: 0
  },
  lastActivity: {
    type: Date
  },
  streakTarget: {
    type: Number,
    default: 7
  },
  streakAchievements: [{
    milestone: Number,
    title: String,
    description: String,
    achievedAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Additional gamification features
  totalTimeSpent: {
    type: Number,
    default: 0 // in seconds
  },
  totalItemsCompleted: {
    type: Number,
    default: 0
  },
  skillLevel: {
    type: Number,
    default: 1
  },
  experiencePoints: {
    type: Number,
    default: 0
  },
  badges: [{
    id: String,
    name: String,
    description: String,
    earnedAt: Date,
    category: String
  }],
  learningGoals: [{
    title: String,
    description: String,
    target: Number,
    current: {
      type: Number,
      default: 0
    },
    unit: String, // 'hours', 'items', 'days', etc.
    targetDate: Date,
    status: {
      type: String,
      enum: ['active', 'completed', 'paused', 'cancelled'],
      default: 'active'
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],
  // Performance analytics
  weeklyStats: {
    currentWeek: {
      startDate: Date,
      totalTime: {
        type: Number,
        default: 0
      },
      itemsCompleted: {
        type: Number,
        default: 0
      },
      averageScore: {
        type: Number,
        default: 0
      },
      activeDays: {
        type: Number,
        default: 0
      }
    },
    history: [{
      weekStartDate: Date,
      totalTime: Number,
      itemsCompleted: Number,
      averageScore: Number,
      activeDays: Number
    }]
  },
  // Preferences for advanced features
  advancedPreferences: {
    enableStreakNotifications: {
      type: Boolean,
      default: true
    },
    enableMilestoneNotifications: {
      type: Boolean,
      default: true
    },
    enableWeeklyReports: {
      type: Boolean,
      default: true
    },
    preferredStudyTime: {
      start: String, // "09:00"
      end: String    // "17:00"
    },
    studyReminders: {
      enabled: {
        type: Boolean,
        default: false
      },
      frequency: {
        type: String,
        enum: ['daily', 'weekly', 'custom'],
        default: 'daily'
      },
      customDays: [String] // ['monday', 'wednesday', 'friday']
    }
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate OTP method
userSchema.methods.generateOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otp = {
    code: otp,
    expiresAt: new Date(Date.now() + parseInt(process.env.OTP_EXPIRY_MINUTES) * 60 * 1000)
  };
  return otp;
};

// Verify OTP method
userSchema.methods.verifyOTP = function(inputOTP) {
  if (!this.otp || !this.otp.code || !this.otp.expiresAt) {
    return false;
  }
  
  if (new Date() > this.otp.expiresAt) {
    return false;
  }
  
  return this.otp.code === inputOTP;
};

// Generate Password Reset OTP method
userSchema.methods.generatePasswordResetOTP = function() {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.passwordReset = {
    otp: otp,
    expiresAt: new Date(Date.now() + parseInt(process.env.OTP_EXPIRY_MINUTES) * 60 * 1000),
    isUsed: false
  };
  return otp;
};

// Verify Password Reset OTP method
userSchema.methods.verifyPasswordResetOTP = function(inputOTP) {
  if (!this.passwordReset || !this.passwordReset.otp || !this.passwordReset.expiresAt) {
    return false;
  }
  
  if (new Date() > this.passwordReset.expiresAt) {
    return false;
  }
  
  if (this.passwordReset.isUsed) {
    return false;
  }
  
  return this.passwordReset.otp === inputOTP;
};

// Virtual property for hasProfilePicture
userSchema.virtual('hasProfilePicture').get(function() {
  return !!(this.profilePicture && this.profilePicture.data && this.profilePicture.data.length > 0);
});

// Ensure virtual fields are serialized
userSchema.set('toJSON', {
  virtuals: true
});

const User = mongoose.model('User', userSchema);

module.exports = User;
