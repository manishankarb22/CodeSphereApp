const mongoose = require('mongoose');

const companySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    maxlength: [100, 'Company name cannot exceed 100 characters']
  },
  logoUrl: {
    type: String,
    trim: true,
    default: null
  },
  industry: {
    type: String,
    required: [true, 'Industry is required'],
    trim: true,
    maxlength: [50, 'Industry cannot exceed 50 characters']
  },
  website: {
    type: String,
    trim: true,
    validate: {
      validator: function(v) {
        return !v || /^https?:\/\/.+/.test(v);
      },
      message: 'Website must be a valid URL'
    }
  },
  description: {
    type: String,
    trim: true,
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  headquarters: {
    type: String,
    trim: true,
    maxlength: [100, 'Headquarters cannot exceed 100 characters']
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'],
    default: null
  },
  founded: {
    type: Number,
    min: [1800, 'Founded year must be after 1800'],
    max: [new Date().getFullYear(), 'Founded year cannot be in the future']
  },
  isActive: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  placementStats: {
    totalHired: {
      type: Number,
      default: 0,
      min: [0, 'Total hired cannot be negative']
    },
    averagePackage: {
      type: Number,
      default: 0,
      min: [0, 'Average package cannot be negative']
    },
    successRate: {
      type: Number,
      default: 0,
      min: [0, 'Success rate cannot be negative'],
      max: [100, 'Success rate cannot exceed 100']
    }
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for roles count
companySchema.virtual('rolesCount', {
  ref: 'Role',
  localField: '_id',
  foreignField: 'companyId',
  count: true
});

// Virtual for average rating
companySchema.virtual('averageRating').get(function() {
  return this.placementStats.successRate / 20; // Convert to 5-star scale
});

// Index for search functionality
companySchema.index({ name: 'text', industry: 'text', description: 'text' });
companySchema.index({ industry: 1 });
companySchema.index({ isActive: 1 });
companySchema.index({ createdAt: -1 });

// Pre-save middleware
companySchema.pre('save', function(next) {
  if (this.name) {
    this.name = this.name.trim();
  }
  next();
});

module.exports = mongoose.model('Company', companySchema);
