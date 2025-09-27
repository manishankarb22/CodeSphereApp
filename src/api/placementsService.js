import axios from 'axios';
import config from './config';

class PlacementsService {
  constructor() {
    this.baseURL = `${config.API_BASE_URL}/api/placements`;
    this.api = axios.create({
      baseURL: this.baseURL,
      timeout: 30000,
    });

    // Request interceptor for adding auth headers if needed
    this.api.interceptors.request.use(
      (config) => {
        // You can add auth token here if needed
        // const token = AsyncStorage.getItem('authToken');
        // if (token) {
        //   config.headers.Authorization = `Bearer ${token}`;
        // }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          // Handle unauthorized access
          console.warn('Unauthorized access - redirecting to login');
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Get all companies with optional filters and pagination
   */
  async getCompanies(filters = {}) {
    try {
      const {
        search,
        industry,
        verified,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 20
      } = filters;

      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (industry) params.append('industry', industry);
      if (verified !== undefined && verified !== null) params.append('verified', verified.toString());
      if (sortBy) params.append('sortBy', sortBy);
      if (sortOrder) params.append('sortOrder', sortOrder);
      if (page && page !== null) params.append('page', page.toString());
      if (limit && limit !== null) params.append('limit', limit.toString());

      const response = await this.api.get(`/companies?${params.toString()}`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get companies error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch companies',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Get company details by ID
   */
  async getCompanyById(companyId) {
    try {
      const response = await this.api.get(`/companies/${companyId}`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get company details error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch company details',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Get roles for a specific company
   */
  async getCompanyRoles(companyId, filters = {}) {
    try {
      const {
        search,
        location,
        minPackage,
        maxPackage,
        jobType,
        difficulty,
        sortBy = 'postedDate',
        sortOrder = 'desc',
        page = 1,
        limit = 20
      } = filters;

      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (location) params.append('location', location);
      if (minPackage && minPackage !== null) params.append('minPackage', minPackage.toString());
      if (maxPackage && maxPackage !== null) params.append('maxPackage', maxPackage.toString());
      if (jobType) params.append('jobType', jobType);
      if (difficulty) params.append('difficulty', difficulty);
      if (sortBy) params.append('sortBy', sortBy);
      if (sortOrder) params.append('sortOrder', sortOrder);
      if (page && page !== null) params.append('page', page.toString());
      if (limit && limit !== null) params.append('limit', limit.toString());

      const response = await this.api.get(`/companies/${companyId}/roles?${params.toString()}`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get company roles error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch company roles',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Get detailed role information
   */
  async getRoleDetails(roleId) {
    try {
      const response = await this.api.get(`/roles/${roleId}`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get role details error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch role details',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Get reviews for a specific role
   */
  async getRoleReviews(roleId, filters = {}) {
    try {
      const {
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 10,
        rating,
        difficulty,
        result
      } = filters;

      const params = new URLSearchParams();
      if (sortBy) params.append('sortBy', sortBy);
      if (sortOrder) params.append('sortOrder', sortOrder);
      if (page && page !== null) params.append('page', page.toString());
      if (limit && limit !== null) params.append('limit', limit.toString());
      if (rating && rating !== null) params.append('rating', rating.toString());
      if (difficulty) params.append('difficulty', difficulty);
      if (result) params.append('result', result);

      const response = await this.api.get(`/roles/${roleId}/reviews?${params.toString()}`);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get role reviews error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch role reviews',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Add a review for a role
   */
  async addRoleReview(roleId, reviewData) {
    try {
      const response = await this.api.post(`/roles/${roleId}/reviews`, reviewData);
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Add review error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to add review',
        errors: error.response?.data?.errors,
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Vote on a review
   */
  async voteOnReview(reviewId, userEmail, action = 'add') {
    try {
      const response = await this.api.post(`/reviews/${reviewId}/vote`, {
        userEmail,
        action
      });
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Vote on review error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to vote on review',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Report a review
   */
  async reportReview(reviewId, reportData) {
    try {
      const response = await this.api.post(`/reviews/${reviewId}/report`, reportData);
      return {
        success: true,
        message: response.data.message
      };
    } catch (error) {
      console.error('Report review error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to report review',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Search across all roles (future implementation)
   */
  async searchRoles(searchParams) {
    try {
      const response = await this.api.get('/search/roles', { params: searchParams });
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Search roles error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to search roles',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Get placement statistics (future implementation)
   */
  async getPlacementStatistics() {
    try {
      const response = await this.api.get('/statistics');
      return {
        success: true,
        data: response.data.data,
        message: response.data.message
      };
    } catch (error) {
      console.error('Get statistics error:', error);
      return {
        success: false,
        message: error.response?.data?.message || 'Failed to fetch statistics',
        error: error.response?.data?.error
      };
    }
  }

  /**
   * Utility functions
   */

  // Format package range for display
  formatPackageRange(packageData) {
    if (!packageData || !packageData.base) return 'Not disclosed';
    
    const { currency = 'INR', base } = packageData;
    const formatNumber = (num) => {
      if (num >= 10000000) return `${(num / 10000000).toFixed(1)}Cr`;
      if (num >= 100000) return `${(num / 100000).toFixed(1)}L`;
      if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
      return num.toString();
    };

    if (base.min === base.max) {
      return `${currency} ${formatNumber(base.min)}`;
    }
    return `${currency} ${formatNumber(base.min)} - ${formatNumber(base.max)}`;
  }

  // Format date for display
  formatDate(dateString, options = {}) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...options
    });
  }

  // Calculate time ago
  getTimeAgo(dateString) {
    const now = new Date();
    const date = new Date(dateString);
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return '1 day ago';
    if (diffDays <= 7) return `${diffDays} days ago`;
    if (diffDays <= 30) return `${Math.ceil(diffDays / 7)} weeks ago`;
    if (diffDays <= 365) return `${Math.ceil(diffDays / 30)} months ago`;
    return `${Math.ceil(diffDays / 365)} years ago`;
  }

  // Get difficulty color
  getDifficultyColor(difficulty) {
    const colors = {
      'Easy': '#10B981',
      'Medium': '#F59E0B',
      'Hard': '#EF4444',
      'Expert': '#8B5CF6'
    };
    return colors[difficulty] || '#6B7280';
  }

  // Get result color
  getResultColor(result) {
    const colors = {
      'Selected': '#10B981',
      'Rejected': '#EF4444',
      'Waiting': '#F59E0B',
      'Withdrawn': '#6B7280',
      'Not Disclosed': '#9CA3AF'
    };
    return colors[result] || '#6B7280';
  }

  // Generate star rating
  generateStarRating(rating) {
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 !== 0;
    const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0);

    return {
      fullStars,
      hasHalfStar,
      emptyStars,
      rating: Math.round(rating * 10) / 10
    };
  }
}

// Create and export a singleton instance
const placementsService = new PlacementsService();
export default placementsService;
