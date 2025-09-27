const mongoose = require('mongoose');
const mongoosePaginate = require('mongoose-paginate-v2');
const { v4: uuidv4 } = require('uuid');

const certificateSchema = new mongoose.Schema({
  certificateId: {
    type: String,
    required: true,
    unique: true,
    default: () => uuidv4()
  },
  
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  topicId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
  },
  
  quizAttemptId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'QuizAttempt',
    required: true
  },
  
  // Certificate details
  type: {
    type: String,
    enum: ['completion', 'achievement', 'mastery', 'participation'],
    default: 'completion'
  },
  
  title: {
    type: String,
    required: true
  },
  
  description: String,
  
  // Recipient information (snapshot at time of issue)
  recipient: {
    name: {
      type: String,
      required: true
    },
    email: {
      type: String,
      required: true
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  },
  
  // Course/Topic information (snapshot at time of issue)
  course: {
    title: {
      type: String,
      required: true
    },
    description: String,
    category: String,
    difficulty: String,
    duration: Number, // in minutes
    completedModules: Number,
    totalModules: Number
  },
  
  // Achievement metrics
  achievements: {
    finalScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100
    },
    passingScore: {
      type: Number,
      required: true
    },
    timeSpent: Number, // total time spent in seconds
    completionDate: {
      type: Date,
      required: true,
      default: Date.now
    },
    attempts: {
      type: Number,
      default: 1
    },
    rank: String, // e.g., 'Top 10%', 'Excellent', 'Good'
  },
  
  // Certificate metadata
  issuedAt: {
    type: Date,
    required: true,
    default: Date.now
  },
  
  expiresAt: Date, // Optional expiration date
  
  status: {
    type: String,
    enum: ['active', 'revoked', 'expired'],
    default: 'active'
  },
  
  // Verification
  verification: {
    verificationCode: {
      type: String,
      required: true,
      unique: true,
      default: () => Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
    },
    qrCode: String, // Base64 encoded QR code or URL
    publicUrl: String, // Public verification URL
    verifiedCount: {
      type: Number,
      default: 0
    },
    lastVerifiedAt: Date
  },
  
  // Digital signature/blockchain (future feature)
  signature: {
    hash: String,
    timestamp: Date,
    blockchainTx: String // Transaction ID if stored on blockchain
  },
  
  // PDF binary storage
  pdf: {
    data: {
      type: Buffer,
      required: false
    },
    contentType: {
      type: String,
      default: 'application/pdf'
    },
    filename: {
      type: String,
      default: function() {
        return `certificate_${this.certificateId}.pdf`;
      }
    },
    size: Number,
    generatedAt: Date,
    template: {
      type: String,
      default: 'default'
    },
    customizations: {
      backgroundColor: String,
      textColor: String,
      logoUrl: String,
      signatureUrl: String
    }
  },
  
  // Sharing and social media
  sharing: {
    isPublic: {
      type: Boolean,
      default: true
    },
    sharedOn: [{
      platform: {
        type: String,
        enum: ['linkedin', 'twitter', 'facebook', 'email', 'other']
      },
      sharedAt: {
        type: Date,
        default: Date.now
      },
      url: String
    }],
    views: {
      type: Number,
      default: 0
    }
  },
  
  // Revocation
  revocation: {
    revoked: {
      type: Boolean,
      default: false
    },
    revokedAt: Date,
    revokedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    reason: String
  },
  
  // Email delivery tracking
  emailDelivery: {
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: Date,
    delivered: Boolean,
    deliveredAt: Date,
    opened: Boolean,
    openedAt: Date,
    clicked: Boolean,
    clickedAt: Date,
    bounced: Boolean,
    bouncedAt: Date,
    bounceReason: String
  },
  
  // Additional metadata
  metadata: {
    issuer: {
      type: String,
      default: 'CodeSphere E-Learning Platform'
    },
    issuerUrl: String,
    certificateVersion: {
      type: String,
      default: '1.0'
    },
    skills: [String], // Skills acquired
    credits: Number, // Academic credits if applicable
    ceu: Number // Continuing Education Units
  }
}, {
  timestamps: true
});

// Indexes
certificateSchema.index({ certificateId: 1 }, { unique: true });
certificateSchema.index({ userId: 1 });
certificateSchema.index({ topicId: 1 });
certificateSchema.index({ 'verification.verificationCode': 1 }, { unique: true });
certificateSchema.index({ 'recipient.email': 1 });
certificateSchema.index({ issuedAt: -1 });
certificateSchema.index({ status: 1 });
certificateSchema.index({ 'sharing.isPublic': 1 });

// Virtual for public verification URL
certificateSchema.virtual('publicVerificationUrl').get(function() {
  const baseUrl = process.env.BASE_URL || 'https://yourapp.com';
  return `${baseUrl}/verify-certificate/${this.verification.verificationCode}`;
});

// Virtual for certificate age
certificateSchema.virtual('age').get(function() {
  return Math.floor((Date.now() - this.issuedAt) / (1000 * 60 * 60 * 24)); // in days
});

// Virtual for validity status
certificateSchema.virtual('isValid').get(function() {
  if (this.status === 'revoked') return false;
  if (this.status === 'expired') return false;
  if (this.expiresAt && new Date() > this.expiresAt) return false;
  return true;
});

// Methods
certificateSchema.methods.generateQRCode = async function(skipSave = false) {
  const QRCode = require('qrcode');
  try {
    const qrCodeData = JSON.stringify({
      certificateId: this.certificateId,
      verificationCode: this.verification.verificationCode,
      recipient: this.recipient.name,
      course: this.course.title,
      issuedAt: this.issuedAt,
      verifyUrl: this.publicVerificationUrl
    });
    
    const qrCodeImage = await QRCode.toDataURL(qrCodeData, {
      width: 200,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });
    
    this.verification.qrCode = qrCodeImage;
    
    // Only save if not skipping (to avoid circular save issues)
    if (!skipSave) {
      return await this.save();
    }
    
    return this;
  } catch (error) {
    throw new Error('Failed to generate QR code: ' + error.message);
  }
};

certificateSchema.methods.revoke = function(revokedBy, reason) {
  this.status = 'revoked';
  this.revocation = {
    revoked: true,
    revokedAt: new Date(),
    revokedBy,
    reason
  };
  return this.save();
};

certificateSchema.methods.recordVerification = function() {
  this.verification.verifiedCount += 1;
  this.verification.lastVerifiedAt = new Date();
  return this.save();
};

certificateSchema.methods.recordView = function() {
  this.sharing.views += 1;
  return this.save();
};

certificateSchema.methods.recordShare = function(platform, url) {
  this.sharing.sharedOn.push({
    platform,
    sharedAt: new Date(),
    url
  });
  return this.save();
};

certificateSchema.methods.markEmailSent = function() {
  this.emailDelivery.sent = true;
  this.emailDelivery.sentAt = new Date();
  return this.save();
};

certificateSchema.methods.markEmailDelivered = function() {
  this.emailDelivery.delivered = true;
  this.emailDelivery.deliveredAt = new Date();
  return this.save();
};

certificateSchema.methods.markEmailOpened = function() {
  this.emailDelivery.opened = true;
  this.emailDelivery.openedAt = new Date();
  return this.save();
};

certificateSchema.methods.markEmailClicked = function() {
  this.emailDelivery.clicked = true;
  this.emailDelivery.clickedAt = new Date();
  return this.save();
};

// Static methods
certificateSchema.statics.findByVerificationCode = function(verificationCode) {
  return this.findOne({ 'verification.verificationCode': verificationCode });
};

certificateSchema.statics.findByCertificateId = function(certificateId) {
  return this.findOne({ certificateId });
};

certificateSchema.statics.getUserCertificates = function(userId, options = {}) {
  const query = this.find({ userId, status: 'active' });
  
  if (options.populate) {
    query.populate('topicId', 'title category difficulty');
  }
  
  if (options.sort) {
    query.sort(options.sort);
  } else {
    query.sort({ issuedAt: -1 });
  }
  
  if (options.limit) {
    query.limit(options.limit);
  }
  
  return query;
};

certificateSchema.statics.getTopicCertificates = function(topicId, options = {}) {
  const query = this.find({ topicId, status: 'active' });
  
  if (options.populate) {
    query.populate('userId', 'name email');
  }
  
  return query.sort({ issuedAt: -1 });
};

// Pre-save middleware
certificateSchema.pre('save', async function(next) {
  if (this.isNew) {
    // Generate QR code for new certificates (skip save to avoid circular issue)
    try {
      await this.generateQRCode(true); // skipSave = true
    } catch (error) {
      console.error('Failed to generate QR code:', error);
    }
    
    // Set public URL
    this.verification.publicUrl = this.publicVerificationUrl;
  }
  
  next();
});

// Add pagination plugin
certificateSchema.plugin(mongoosePaginate);

module.exports = mongoose.model('Certificate', certificateSchema);
