import authService from './authService';
import config from './config';

class ResumeAnalysisService {
  constructor() {
    this.baseURL = config.API_BASE_URL;
  }

  async analyzeResume(file, options = {}) {
    try {
      console.log('📋 Starting resume analysis...', {
        fileName: file.name,
        fileType: file.type,
        fileSize: file.size
      });

      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      // Create FormData for file upload
      const formData = new FormData();
      
      // Append file data
      formData.append('resume', {
        uri: file.uri,
        type: file.mimeType || 'application/octet-stream',
        name: file.name,
      });

      // Append analysis options
      if (options.targetRole) {
        formData.append('targetRole', options.targetRole);
      }
      if (options.targetIndustry) {
        formData.append('targetIndustry', options.targetIndustry);
      }

      console.log('🚀 Uploading resume for analysis...');
      
      const response = await fetch(`${this.baseURL}/api/resume/analyze`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          // Don't set Content-Type for FormData - let fetch handle it
        },
        body: formData,
      });

      console.log('📡 Resume analysis response status:', response.status);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Analysis failed');
      }

      console.log('✅ Resume analysis completed successfully');
      console.log('📊 Analysis result structure:', {
        hasOverall: !!result.data?.overall,
        hasSections: !!result.data?.sections,
        hasAtsAnalysis: !!result.data?.atsAnalysis,
        hasTechnicalAnalysis: !!result.data?.technicalAnalysis,
        keys: Object.keys(result.data || {})
      });
      
      // Transform the enhanced backend response to match frontend expectations
      return this.transformAnalysisData(result.data);
      
    } catch (error) {
      console.error('❌ Resume analysis error:', error.message);
      throw this.handleError(error);
    }
  }

  async getAnalysisHistory(limit = 10, offset = 0) {
    try {
      console.log('📚 Fetching resume analysis history...');
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/history?limit=${limit}&offset=${offset}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch history');
      }

      console.log('✅ Analysis history loaded successfully');
      return result.data || [];
      
    } catch (error) {
      console.error('❌ Error fetching analysis history:', error.message);
      // Return empty array on error to prevent UI breaks
      return [];
    }
  }

  async getAnalysisById(analysisId) {
    try {
      console.log('📋 Fetching analysis details:', analysisId);
      
      // Validate analysisId before making request
      if (!analysisId || analysisId === 'undefined' || analysisId === 'null') {
        throw new Error('Invalid analysis ID provided');
      }
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/analysis/${analysisId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch analysis');
      }

      console.log('✅ Analysis details loaded successfully');
      return result.data;
      
    } catch (error) {
      console.error('❌ Error fetching analysis details:', error.message);
      throw this.handleError(error);
    }
  }

  async deleteAnalysis(analysisId) {
    try {
      console.log('🗑️ Deleting analysis:', analysisId);
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/analysis/${analysisId}`,
        {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to delete analysis');
      }

      console.log('✅ Analysis deleted successfully');
      return result;
      
    } catch (error) {
      console.error('❌ Error deleting analysis:', error.message);
      throw this.handleError(error);
    }
  }

  async getUserAnalytics() {
    try {
      console.log('📊 Fetching user analytics...');
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/analytics`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch analytics');
      }

      console.log('✅ User analytics loaded successfully');
      return result.data;
      
    } catch (error) {
      console.error('❌ Error fetching user analytics:', error.message);
      // Return default analytics on error
      return {
        totalResumes: 0,
        averageScore: 0,
        highestScore: 0,
        lowestScore: 0,
        lastAnalyzed: null
      };
    }
  }

  async reanalyzeResume(analysisId, options = {}) {
    try {
      console.log('🔄 Re-analyzing resume:', analysisId);
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/reanalyze/${analysisId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(options),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Re-analysis failed');
      }

      console.log('✅ Resume re-analysis completed successfully');
      return result.data;
      
    } catch (error) {
      console.error('❌ Resume re-analysis error:', error.message);
      throw this.handleError(error);
    }
  }

  async submitFeedback(analysisId, feedback) {
    try {
      console.log('💬 Submitting feedback for analysis:', analysisId);
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/feedback/${analysisId}`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            helpful: feedback.helpful,
            rating: feedback.rating,
            comments: feedback.comments
          }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to submit feedback');
      }

      console.log('✅ Feedback submitted successfully');
      return result;
      
    } catch (error) {
      console.error('❌ Error submitting feedback:', error.message);
      throw this.handleError(error);
    }
  }

  async compareResumes(resumeIds) {
    try {
      console.log('📊 Comparing resumes:', resumeIds);
      
      const token = await authService.getToken();
      if (!token) {
        throw new Error('Authentication token not found. Please log in again.');
      }

      const response = await fetch(
        `${this.baseURL}/api/resume/compare`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ resumeIds }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        throw new Error(result.message || 'Failed to compare resumes');
      }

      console.log('✅ Resume comparison completed successfully');
      return result.data;
      
    } catch (error) {
      console.error('❌ Error comparing resumes:', error.message);
      throw this.handleError(error);
    }
  }

  // Utility method to handle and format errors
  handleError(error) {
    if (error.message.includes('Network request failed')) {
      return new Error('Network connection failed. Please check your internet connection and try again.');
    }
    
    if (error.message.includes('401') || error.message.includes('Unauthorized')) {
      return new Error('Your session has expired. Please log in again.');
    }
    
    if (error.message.includes('413') || error.message.includes('Payload Too Large')) {
      return new Error('File too large. Please select a resume file smaller than 10MB.');
    }
    
    if (error.message.includes('415') || error.message.includes('Unsupported Media Type')) {
      return new Error('Unsupported file format. Please upload PDF, DOC, DOCX, or image files only.');
    }
    
    if (error.message.includes('429') || error.message.includes('Too Many Requests')) {
      return new Error('Too many requests. Please wait a moment and try again.');
    }
    
    if (error.message.includes('500') || error.message.includes('Internal Server Error')) {
      return new Error('Server error occurred. Please try again later or contact support.');
    }
    
    return error;
  }

  // Helper method to validate file before upload
  validateFile(file) {
    const errors = [];
    
    // Check file size (10MB limit)
    const maxSize = 10 * 1024 * 1024; // 10MB in bytes
    if (file.size && file.size > maxSize) {
      errors.push('File size exceeds 10MB limit');
    }
    
    // Check file type
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/gif',
      'image/bmp',
      'image/tiff'
    ];
    
    if (file.mimeType && !allowedTypes.includes(file.mimeType.toLowerCase())) {
      errors.push('Unsupported file format. Please use PDF, DOC, DOCX, or image files');
    }
    
    // Check file name
    if (!file.name || file.name.trim().length === 0) {
      errors.push('File name is required');
    }
    
    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Transform enhanced backend response to match frontend expectations
  transformAnalysisData(data) {
    if (!data) {
      console.warn('⚠️ No analysis data received from backend');
      return this.getDefaultAnalysisStructure();
    }

    console.log('🔄 Transforming backend analysis data:', {
      hasOverall: !!data.overall,
      hasSections: !!data.sections,
      hasAtsAnalysis: !!data.atsAnalysis,
      hasTechnicalAnalysis: !!data.technicalAnalysis,
      hasStrengths: !!data.strengths,
      hasWeaknesses: !!data.weaknesses,
      hasRecommendations: !!data.recommendations
    });

    return {
      id: data.id,
      filename: data.filename,
      
      // Overall analysis scores
      overall: {
        score: data.overall?.score || 0,
        grade: data.overall?.grade || 'N/A',
        summary: data.overall?.summary || 'Analysis completed successfully'
      },
      
      // Section-wise breakdown
      sections: data.sections || {},
      
      // Recommendations
      recommendations: {
        immediate: data.recommendations?.immediate || [],
        longTerm: data.recommendations?.longTerm || []
      },
      
      // Strengths and weaknesses
      strengths: data.strengths || [],
      weaknesses: data.weaknesses || [],
      
      // Enhanced technical analysis from new backend
      technicalAnalysis: data.technicalAnalysis || {
        skills: [],
        tools: [],
        experience: 'N/A',
        certifications: [],
        education: []
      },
      
      // Competitive analysis
      competitiveAnalysis: data.competitiveAnalysis || {
        marketPosition: 'Unknown',
        salary: { min: 0, max: 0, currency: 'USD' },
        competitorProfile: []
      },
      
      // Industry specific insights
      industrySpecific: data.industrySpecific || {
        trends: [],
        requirements: [],
        opportunities: []
      },
      
      // Improvement plan
      improvementPlan: data.improvementPlan || {
        shortTerm: [],
        longTerm: [],
        priority: 'medium'
      },
      
      // Enhanced ATS analysis
      atsAnalysis: {
        score: data.atsAnalysis?.score || 0,
        compatibility: data.atsAnalysis?.compatibility || 'unknown',
        issues: data.atsAnalysis?.issues || [],
        improvements: data.atsAnalysis?.improvements || [],
        keywords: {
          found: data.atsAnalysis?.keywords?.found || [],
          missing: data.atsAnalysis?.keywords?.missing || [],
          density: data.atsAnalysis?.keywords?.density || 0
        },
        formatting: {
          score: data.atsAnalysis?.formatting?.score || 0,
          issues: data.atsAnalysis?.formatting?.issues || []
        },
        platform: data.atsAnalysis?.platform || 'workday'
      },
      
      // Metadata
      processingTime: data.processingTime,
      analysisDate: data.analysisDate,
      ocrInfo: data.ocrInfo
    };
  }

  // Provide a default structure when no data is available
  getDefaultAnalysisStructure() {
    return {
      id: null,
      filename: 'Unknown',
      overall: {
        score: 0,
        grade: 'N/A',
        summary: 'Analysis data not available'
      },
      sections: {},
      recommendations: {
        immediate: ['Analysis not available'],
        longTerm: []
      },
      strengths: ['Analysis not available'],
      weaknesses: ['Analysis not available'],
      technicalAnalysis: {
        skills: [],
        tools: [],
        experience: 'N/A',
        certifications: [],
        education: []
      },
      competitiveAnalysis: {
        marketPosition: 'Unknown',
        salary: { min: 0, max: 0, currency: 'USD' },
        competitorProfile: []
      },
      industrySpecific: {
        trends: [],
        requirements: [],
        opportunities: []
      },
      improvementPlan: {
        shortTerm: [],
        longTerm: [],
        priority: 'medium'
      },
      atsAnalysis: {
        score: 0,
        compatibility: 'unknown',
        issues: ['ATS analysis not available'],
        improvements: [],
        keywords: {
          found: [],
          missing: [],
          density: 0
        },
        formatting: {
          score: 0,
          issues: []
        },
        platform: 'workday'
      },
      processingTime: 0,
      analysisDate: new Date().toISOString(),
      ocrInfo: null
    };
  }

  // Helper method to format analysis data for display
  formatAnalysisForDisplay(analysisData) {
    if (!analysisData) return null;

    return {
      ...analysisData,
      formattedDate: analysisData.analysisDate 
        ? new Date(analysisData.analysisDate).toLocaleDateString()
        : 'Unknown',
      formattedGrade: analysisData.overall?.grade || 'N/A',
      formattedScore: analysisData.overall?.score || 0,
      sectionsArray: Object.entries(analysisData.sections || {}).map(([key, value]) => ({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        score: value.score || 0,
        found: value.found || false,
        feedback: value.feedback || '',
        suggestions: value.suggestions || []
      }))
    };
  }
}

export default new ResumeAnalysisService();
