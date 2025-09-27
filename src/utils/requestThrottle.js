/**
 * Request throttling utility to prevent API rate limiting
 */
class RequestThrottle {
  constructor() {
    this.requestTimes = new Map(); // Track request times per endpoint
    this.pendingRequests = new Map(); // Track pending requests to avoid duplicates
    this.minInterval = 3000; // Minimum 3 seconds between requests to same endpoint
    this.rateLimitDelay = 10000; // 10 second delay when rate limited
  }

  /**
   * Check if we can make a request to a specific endpoint
   * @param {string} endpoint 
   * @returns {boolean}
   */
  canMakeRequest(endpoint) {
    const now = Date.now();
    const lastRequestTime = this.requestTimes.get(endpoint);
    
    if (!lastRequestTime) {
      return true;
    }
    
    return (now - lastRequestTime) >= this.minInterval;
  }

  /**
   * Record that a request was made to an endpoint
   * @param {string} endpoint 
   */
  recordRequest(endpoint) {
    this.requestTimes.set(endpoint, Date.now());
  }

  /**
   * Check if there's already a pending request for this endpoint
   * @param {string} endpoint 
   * @returns {Promise|null}
   */
  getPendingRequest(endpoint) {
    return this.pendingRequests.get(endpoint);
  }

  /**
   * Set a pending request for tracking
   * @param {string} endpoint 
   * @param {Promise} promise 
   */
  setPendingRequest(endpoint, promise) {
    this.pendingRequests.set(endpoint, promise);
    
    // Clean up when promise resolves
    promise.finally(() => {
      this.pendingRequests.delete(endpoint);
    });
  }

  /**
   * Wait for rate limit to clear
   * @param {number} customDelay - Custom delay in ms
   * @returns {Promise}
   */
  async waitForRateLimit(customDelay = null) {
    const delay = customDelay || this.rateLimitDelay;
    console.log(`⏳ Rate limited, waiting ${delay/1000}s before retry...`);
    
    return new Promise(resolve => {
      setTimeout(resolve, delay);
    });
  }

  /**
   * Calculate delay with exponential backoff
   * @param {number} retryCount - Current retry attempt
   * @param {number} baseDelay - Base delay in ms
   * @returns {number} - Delay in ms
   */
  calculateBackoffDelay(retryCount, baseDelay = 1000) {
    return Math.min(baseDelay * Math.pow(2, retryCount), 30000); // Cap at 30s
  }

  /**
   * Throttled request wrapper with exponential backoff
   * @param {string} endpoint - API endpoint
   * @param {Function} requestFunction - Function that makes the actual request
   * @param {number} maxRetries - Maximum number of retry attempts
   * @param {boolean} useExponentialBackoff - Whether to use exponential backoff
   * @returns {Promise} - Resolves with the request result
   */
  async throttledRequest(endpoint, requestFunction, maxRetries = 2, useExponentialBackoff = false) {
    // Check for existing pending request
    const pendingRequest = this.getPendingRequest(endpoint);
    if (pendingRequest) {
      console.log(`🔄 Using existing pending request for: ${endpoint}`);
      return pendingRequest;
    }

    // Create a new promise for this request
    const makeRequest = async () => {
      let retryCount = 0;
      
      while (retryCount <= maxRetries) {
        try {
          // Check if we can make the request
          if (!this.canMakeRequest(endpoint)) {
            const lastRequestTime = this.requestTimes.get(endpoint) || 0;
            const timeSinceLastRequest = Date.now() - lastRequestTime;
            const timeToWait = this.minInterval - timeSinceLastRequest;
            
            if (timeToWait > 0) {
              console.log(`⏳ Throttling request to ${endpoint}. Waiting ${timeToWait}ms...`);
              await new Promise(resolve => setTimeout(resolve, timeToWait));
            }
          }
          
          this.recordRequest(endpoint);
          console.log(`🚀 Making throttled request to: ${endpoint}`);
          
          // Ensure requestFunction is called with the correct context and arguments
          const result = await (typeof requestFunction === 'function' 
            ? requestFunction() 
            : Promise.reject(new Error('Invalid request function')));
            
          return result;
        } catch (error) {
          console.error(`❌ Request to ${endpoint} failed (attempt ${retryCount + 1}/${maxRetries + 1}):`, error);
          
          if (retryCount >= maxRetries) {
            // Clean up the pending request before throwing
            this.pendingRequests.delete(endpoint);
            throw error; // Rethrow if we've exhausted retries
          }
          
          // Calculate delay with optional exponential backoff
          const delay = useExponentialBackoff 
            ? this.calculateBackoffDelay(retryCount) 
            : this.minInterval;
            
          console.log(`⏳ Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          retryCount++;
        }
      }
    };

    const requestPromise = makeRequest();
    this.setPendingRequest(endpoint, requestPromise);
    
    return requestPromise;
  }

  /**
   * Clear all throttling data (useful for testing)
   */
  clear() {
    this.requestTimes.clear();
    this.pendingRequests.clear();
  }
}

// Export singleton instance
export default new RequestThrottle();
