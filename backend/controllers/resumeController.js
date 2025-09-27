const Resume = require('../models/Resume');
const User = require('../models/User');
const nvidiaService = require('../services/nvidiaService');
const emailService = require('../services/emailService');
const enhancedResumeAnalysisService = require('../services/enhancedResumeAnalysisService');
const atsOptimizationEngine = require('../services/atsOptimizationEngine');
const careerIntelligenceService = require('../services/careerIntelligenceService');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const fs = require('fs').promises;
const path = require('path');
const mongoose = require('mongoose');

class ResumeController {
  // Configure multer for file uploads
  static getMulterConfig() {
    const storage = multer.memoryStorage();
    const upload = multer({
      storage: storage,
      limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
      },
      fileFilter: (req, file, cb) => {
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
        
        if (allowedTypes.includes(file.mimetype)) {
          cb(null, true);
        } else {
          cb(new Error('Unsupported file type. Please upload PDF, DOC, DOCX, or image files only.'), false);
        }
      }
    });

    return upload.single('resume');
  }

  // Upload and analyze resume
  static async analyzeResume(req, res) {
    try {
      console.log('📋 Starting resume analysis process...');
      
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'No resume file uploaded. Please select a file to upload.'
        });
      }

      const { targetRole, targetIndustry } = req.body;
      const userId = req.user.id;
      const file = req.file;

      console.log(`📄 Processing file: ${file.originalname} (${file.mimetype}, ${file.size} bytes)`);

      // Extract text from the uploaded file
      let extractedText = '';
      let ocrResult = null;
      
      try {
        if (file.mimetype.startsWith('image/')) {
          // Handle image files with OCR
          console.log('🖼️ Processing image file with OCR...');
          const base64Image = file.buffer.toString('base64');
          ocrResult = await nvidiaService.extractTextFromImage(base64Image, true);
          extractedText = ocrResult.extractedText;
          
          if (!extractedText || extractedText.trim().length < 50) {
            throw new Error('Unable to extract sufficient text from image. Please ensure the image is clear and contains readable text.');
          }
        } else if (file.mimetype === 'application/pdf') {
          // Handle PDF files
          console.log('📄 Processing PDF file...');
          const pdfData = await pdfParse(file.buffer);
          extractedText = pdfData.text;
        } else {
          // Handle DOC/DOCX files (requires additional processing)
          console.log('📝 Processing document file...');
          // For now, we'll return an error for DOC/DOCX files
          // In production, you'd use a library like mammoth for DOCX processing
          return res.status(415).json({
            success: false,
            message: 'DOC/DOCX file processing not implemented yet. Please upload a PDF or image file.'
          });
        }
      } catch (textError) {
        console.error('Text extraction failed:', textError.message);
        
        // Provide specific error messages based on error type
        let errorMessage = 'Failed to extract text from file';
        let suggestions = [];
        
        if (textError.message.includes('NVIDIA Vision OCR failed')) {
          errorMessage = 'AI-powered text extraction failed';
          suggestions = [
            'Try uploading a clearer image with better lighting',
            'Ensure the resume text is clearly visible and not blurred',
            'Consider uploading a PDF version instead of an image'
          ];
        } else if (textError.message.includes('Tesseract fallback OCR failed')) {
          errorMessage = 'Alternative text extraction method also failed';
          suggestions = [
            'The image quality may be too poor for text recognition',
            'Try taking a new photo with better lighting and focus',
            'Upload a PDF or Word document instead of an image',
            'Ensure the text is dark on a light background'
          ];
        } else if (textError.message.includes('Both primary and fallback OCR methods failed')) {
          errorMessage = 'Unable to extract readable text from the uploaded file';
          suggestions = [
            'Upload a PDF document instead of an image for better results',
            'If using an image, ensure it\'s high quality with clear, readable text',
            'Check that the image is well-lit and the text is not blurred or distorted',
            'Try scanning the document at a higher resolution (300 DPI or higher)'
          ];
        } else if (textError.message.includes('Insufficient text extracted')) {
          errorMessage = 'Very little readable text was found in the uploaded file';
          suggestions = [
            'Ensure the uploaded file contains actual resume content',
            'Check that the image shows the complete resume',
            'Make sure the text is clearly visible and not cut off'
          ];
        }
        
        return res.status(422).json({
          success: false,
          message: errorMessage,
          details: textError.message,
          suggestions: suggestions,
          supportedFormats: ['PDF', 'JPEG', 'PNG', 'GIF', 'BMP', 'TIFF'],
          tips: [
            'PDF files provide the most accurate text extraction',
            'For images, use good lighting and ensure text is sharp',
            'Higher resolution images (300 DPI+) work best for OCR'
          ]
        });
      }

      if (!extractedText || extractedText.trim().length < 20) {
        return res.status(422).json({
          success: false,
          message: 'The uploaded file appears to be empty or contains insufficient readable content. Please try a different file.'
        });
      }

      console.log(`✅ Text extraction completed (${extractedText.length} characters)`);

      // Create resume record
      const resumeRecord = new Resume({
        userId,
        filename: `${Date.now()}_${file.originalname}`,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        fileData: file.buffer,
        extractedText,
        processingStatus: 'processing'
      });

      await resumeRecord.save();
      console.log('💾 Resume record saved to database');

      // Perform AI analysis using enhanced services
      const startTime = Date.now();
      let analysisResult;
      let atsAnalysis;

      try {
        console.log('🤖 Starting enhanced AI analysis...');
        
        // Use enhanced analysis services for comprehensive insights
        const userProfile = {
          targetRole: targetRole || 'General',
          industry: targetIndustry || 'Technology',
          experience: 'Mid-level' // Could be extracted or requested from user
        };

        // Run enhanced resume analysis and ATS optimization in parallel
        const [enhancedAnalysis, atsOptimization] = await Promise.all([
          enhancedResumeAnalysisService.analyzeResume(extractedText, userProfile),
          atsOptimizationEngine.optimizeForATS(extractedText, 'workday') // Default to Workday ATS
        ]);

        analysisResult = enhancedAnalysis;
        atsAnalysis = atsOptimization;

        console.log('✅ Enhanced AI analysis completed successfully');
      } catch (analysisError) {
        console.error('AI analysis failed:', analysisError.message);
        
        // Update resume record with error
        resumeRecord.processingStatus = 'failed';
        resumeRecord.processingError = analysisError.message;
        await resumeRecord.save();

        return res.status(500).json({
          success: false,
          message: 'Analysis failed. Please try again later or contact support if the problem persists.',
          error: analysisError.message
        });
      }

      const processingTime = Date.now() - startTime;

      // Update resume record with analysis results
      resumeRecord.analysis = analysisResult;
      resumeRecord.atsAnalysis = atsAnalysis;
      resumeRecord.processingStatus = 'completed';
      resumeRecord.processingTime = processingTime;
      resumeRecord.analysisDate = new Date();

      // Add OCR information if applicable
      if (ocrResult) {
        resumeRecord.ocrInfo = {
          confidence: ocrResult.confidence,
          imageQuality: ocrResult.imageQuality,
          issues: ocrResult.issues,
          suggestions: ocrResult.suggestions,
          processingMethod: ocrResult.processingMethod
        };
      }

      console.log('💾 Saving analysis results to database...');
      console.log('Analysis data to save:', {
        hasAnalysis: !!analysisResult,
        hasAtsAnalysis: !!atsAnalysis,
        analysisKeys: analysisResult ? Object.keys(analysisResult) : [],
        atsKeys: atsAnalysis ? Object.keys(atsAnalysis) : []
      });

      const savedRecord = await resumeRecord.save();
      console.log('✅ Analysis results saved successfully with ID:', savedRecord._id);
      
      // Verify the data was saved correctly
      const verifyRecord = await Resume.findById(savedRecord._id).select('analysis atsAnalysis processingStatus');
      console.log('🔍 Verification - Saved record contains:', {
        hasAnalysis: !!verifyRecord.analysis,
        hasAtsAnalysis: !!verifyRecord.atsAnalysis,
        status: verifyRecord.processingStatus
      });

      console.log(`🎉 Resume analysis completed in ${processingTime}ms`);

      // Send email notification to user
      try {
        console.log('📧 Sending analysis results email...');
        const user = await User.findById(userId).select('email name preferences.emailNotifications');
        
        if (user && user.email && user.preferences?.emailNotifications !== false) {
          const emailData = {
            overall: analysisResult.overall,
            sections: analysisResult.sections,
            recommendations: analysisResult.recommendations,
            strengths: analysisResult.strengths,
            weaknesses: analysisResult.weaknesses,
            atsAnalysis: atsAnalysis,
            filename: resumeRecord.originalName
          };

          const emailResult = await emailService.sendResumeAnalysisNotification(
            user.email,
            user.name || 'User',
            emailData
          );

          if (emailResult.success) {
            console.log('✅ Analysis results email sent successfully');
          } else {
            console.log('⚠️ Failed to send analysis results email:', emailResult.error);
          }
        } else {
          console.log('📧 Email notifications disabled or user email not found');
        }
      } catch (emailError) {
        console.error('❌ Error sending analysis results email:', emailError.message);
        // Don't fail the entire request if email fails
      }

      // Prepare response data (exclude file buffer)
      const responseData = {
        id: resumeRecord._id,
        filename: resumeRecord.originalName,
        overall: analysisResult.overall,
        sections: analysisResult.sections,
        recommendations: analysisResult.recommendations,
        strengths: analysisResult.strengths,
        weaknesses: analysisResult.weaknesses,
        technicalAnalysis: analysisResult.technicalAnalysis,
        atsAnalysis: atsAnalysis,
        processingTime,
        analysisDate: resumeRecord.analysisDate,
        ocrInfo: resumeRecord.ocrInfo
      };

      res.status(200).json({
        success: true,
        message: 'Resume analysis completed successfully',
        data: responseData
      });

    } catch (error) {
      console.error('❌ Resume analysis error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error occurred during analysis',
        error: error.message
      });
    }
  }

  // Get analysis history for user
  static async getAnalysisHistory(req, res) {
    try {
      const userId = req.user.id;
      const { limit = 10, offset = 0 } = req.query;

      console.log(`📚 Fetching analysis history for user ${userId}`);

      const resumes = await Resume.find({ userId })
        .select('-fileData -extractedText') // Exclude large fields
        .sort({ createdAt: -1 })
        .limit(parseInt(limit))
        .skip(parseInt(offset))
        .lean();

      const formattedHistory = resumes.map(resume => ({
        id: resume._id,
        filename: resume.originalName,
        grade: resume.analysis?.overall?.grade || 'N/A',
        score: resume.analysis?.overall?.score || 0,
        date: resume.analysisDate || resume.createdAt,
        status: resume.processingStatus,
        analysisStatus: resume.analysisStatus
      }));

      console.log(`✅ Found ${formattedHistory.length} resume analyses`);

      res.status(200).json({
        success: true,
        data: formattedHistory
      });

    } catch (error) {
      console.error('❌ Error fetching analysis history:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analysis history',
        error: error.message
      });
    }
  }

  // Get specific analysis by ID
  static async getAnalysisById(req, res) {
    try {
      const { analysisId } = req.params;
      const userId = req.user.id;

      console.log(`📋 Fetching analysis ${analysisId} for user ${userId}`);

      // Validate analysisId parameter
      if (!analysisId || analysisId === 'undefined' || analysisId === 'null') {
        return res.status(400).json({
          success: false,
          message: 'Invalid analysis ID provided'
        });
      }

      // Validate ObjectId format
      if (!mongoose.Types.ObjectId.isValid(analysisId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid analysis ID format'
        });
      }

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      }).select('-fileData').lean();

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume analysis not found'
        });
      }

      console.log('✅ Analysis found successfully');

      res.status(200).json({
        success: true,
        data: {
          id: resume._id,
          filename: resume.originalName,
          analysis: resume.analysis,
          atsAnalysis: resume.atsAnalysis,
          extractedText: resume.extractedText,
          processingTime: resume.processingTime,
          analysisDate: resume.analysisDate,
          ocrInfo: resume.ocrInfo
        }
      });

    } catch (error) {
      console.error('❌ Error fetching analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch analysis details',
        error: error.message
      });
    }
  }

  // Delete analysis
  static async deleteAnalysis(req, res) {
    try {
      const { analysisId } = req.params;
      const userId = req.user.id;

      console.log(`🗑️ Deleting analysis ${analysisId} for user ${userId}`);

      const result = await Resume.findOneAndDelete({
        _id: analysisId,
        userId
      });

      if (!result) {
        return res.status(404).json({
          success: false,
          message: 'Resume analysis not found'
        });
      }

      console.log('✅ Analysis deleted successfully');

      res.status(200).json({
        success: true,
        message: 'Analysis deleted successfully'
      });

    } catch (error) {
      console.error('❌ Error deleting analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to delete analysis',
        error: error.message
      });
    }
  }

  // Get user analytics
  static async getUserAnalytics(req, res) {
    try {
      const userId = req.user.id;

      console.log(`📊 Fetching analytics for user ${userId}`);

      const analytics = await Resume.getUserAnalytics(userId);
      
      const result = analytics.length > 0 ? analytics[0] : {
        totalResumes: 0,
        averageScore: 0,
        highestScore: 0,
        lowestScore: 0,
        lastAnalyzed: null
      };

      console.log('✅ Analytics fetched successfully');

      res.status(200).json({
        success: true,
        data: result
      });

    } catch (error) {
      console.error('❌ Error fetching analytics:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user analytics',
        error: error.message
      });
    }
  }

  // Re-analyze existing resume
  static async reanalyzeResume(req, res) {
    try {
      const { analysisId } = req.params;
      const userId = req.user.id;
      const { targetRole, targetIndustry } = req.body;

      console.log(`🔄 Re-analyzing resume ${analysisId} for user ${userId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      });

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found'
        });
      }

      if (!resume.extractedText) {
        return res.status(422).json({
          success: false,
          message: 'No extracted text available for re-analysis'
        });
      }

      // Update status
      resume.processingStatus = 'processing';
      await resume.save();

      const startTime = Date.now();

      try {
        // Perform new enhanced analysis
        const userProfile = {
          targetRole: targetRole || 'General',
          industry: targetIndustry || 'Technology',
          experience: 'Mid-level'
        };

        const [analysisResult, atsAnalysis] = await Promise.all([
          enhancedResumeAnalysisService.analyzeResume(resume.extractedText, userProfile),
          atsOptimizationEngine.optimizeForATS(resume.extractedText, 'workday')
        ]);

        const processingTime = Date.now() - startTime;

        // Update resume with new analysis
        resume.analysis = analysisResult;
        resume.atsAnalysis = atsAnalysis;
        resume.processingStatus = 'completed';
        resume.processingTime = processingTime;
        resume.analysisDate = new Date();

        await resume.save();

        console.log(`✅ Re-analysis completed in ${processingTime}ms`);

        // Send email notification to user
        try {
          console.log('📧 Sending re-analysis results email...');
          const user = await User.findById(userId).select('email name preferences.emailNotifications');
          
          if (user && user.email && user.preferences?.emailNotifications !== false) {
            const emailData = {
              overall: analysisResult.overall,
              sections: analysisResult.sections,
              recommendations: analysisResult.recommendations,
              strengths: analysisResult.strengths,
              weaknesses: analysisResult.weaknesses,
              atsAnalysis: atsAnalysis,
              filename: resume.originalName
            };

            const emailResult = await emailService.sendResumeAnalysisNotification(
              user.email,
              user.name || 'User',
              emailData
            );

            if (emailResult.success) {
              console.log('✅ Re-analysis results email sent successfully');
            } else {
              console.log('⚠️ Failed to send re-analysis results email:', emailResult.error);
            }
          } else {
            console.log('📧 Email notifications disabled or user email not found');
          }
        } catch (emailError) {
          console.error('❌ Error sending re-analysis results email:', emailError.message);
          // Don't fail the entire request if email fails
        }

        // Prepare response data
        const responseData = {
          id: resume._id,
          filename: resume.originalName,
          overall: analysisResult.overall,
          sections: analysisResult.sections,
          recommendations: analysisResult.recommendations,
          strengths: analysisResult.strengths,
          weaknesses: analysisResult.weaknesses,
          technicalAnalysis: analysisResult.technicalAnalysis,
          atsAnalysis: atsAnalysis,
          processingTime,
          analysisDate: resume.analysisDate
        };

        res.status(200).json({
          success: true,
          message: 'Resume re-analysis completed successfully',
          data: responseData
        });

      } catch (analysisError) {
        resume.processingStatus = 'failed';
        resume.processingError = analysisError.message;
        await resume.save();

        return res.status(500).json({
          success: false,
          message: 'Re-analysis failed',
          error: analysisError.message
        });
      }

    } catch (error) {
      console.error('❌ Error in re-analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to re-analyze resume',
        error: error.message
      });
    }
  }

  // Submit feedback for analysis
  static async submitFeedback(req, res) {
    try {
      const { analysisId } = req.params;
      const userId = req.user.id;
      const { helpful, rating, comments } = req.body;

      console.log(`💬 Submitting feedback for analysis ${analysisId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      });

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume analysis not found'
        });
      }

      // Update feedback
      resume.feedback = {
        helpful: Boolean(helpful),
        rating: Math.max(1, Math.min(5, parseInt(rating) || 3)),
        comments: comments || '',
        submittedAt: new Date()
      };

      await resume.save();

      console.log('✅ Feedback submitted successfully');

      res.status(200).json({
        success: true,
        message: 'Feedback submitted successfully'
      });

    } catch (error) {
      console.error('❌ Error submitting feedback:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to submit feedback',
        error: error.message
      });
    }
  }

  // Compare multiple resumes
  static async compareResumes(req, res) {
    try {
      const { resumeIds } = req.body;
      const userId = req.user.id;

      if (!Array.isArray(resumeIds) || resumeIds.length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Please provide at least 2 resume IDs for comparison'
        });
      }

      console.log(`📊 Comparing ${resumeIds.length} resumes for user ${userId}`);

      const resumes = await Resume.find({
        _id: { $in: resumeIds },
        userId,
        processingStatus: 'completed'
      }).select('-fileData -extractedText').lean();

      if (resumes.length !== resumeIds.length) {
        return res.status(404).json({
          success: false,
          message: 'One or more resumes not found or not fully analyzed'
        });
      }

      // Prepare comparison data
      const comparison = {
        resumes: resumes.map(resume => ({
          id: resume._id,
          filename: resume.originalName,
          overall: resume.analysis?.overall || {},
          sections: resume.analysis?.sections || {},
          atsScore: resume.atsAnalysis?.score || 0
        })),
        insights: this.generateComparisonInsights(resumes)
      };

      console.log('✅ Resume comparison completed');

      res.status(200).json({
        success: true,
        data: comparison
      });

    } catch (error) {
      console.error('❌ Error comparing resumes:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to compare resumes',
        error: error.message
      });
    }
  }

  // Helper method to generate comparison insights
  static generateComparisonInsights(resumes) {
    const insights = {
      highestOverall: null,
      lowestOverall: null,
      bestSection: {},
      averageScores: {},
      recommendations: []
    };

    let highestScore = 0;
    let lowestScore = 100;
    const sectionScores = {};

    resumes.forEach(resume => {
      const overallScore = resume.analysis?.overall?.score || 0;
      
      if (overallScore > highestScore) {
        highestScore = overallScore;
        insights.highestOverall = {
          filename: resume.originalName,
          score: overallScore
        };
      }
      
      if (overallScore < lowestScore) {
        lowestScore = overallScore;
        insights.lowestOverall = {
          filename: resume.originalName,
          score: overallScore
        };
      }

      // Collect section scores
      Object.entries(resume.analysis?.sections || {}).forEach(([section, data]) => {
        if (!sectionScores[section]) sectionScores[section] = [];
        sectionScores[section].push(data.score || 0);
      });
    });

    // Calculate average scores per section
    Object.entries(sectionScores).forEach(([section, scores]) => {
      const average = scores.reduce((a, b) => a + b, 0) / scores.length;
      insights.averageScores[section] = Math.round(average);
      
      const maxScore = Math.max(...scores);
      const maxIndex = scores.indexOf(maxScore);
      insights.bestSection[section] = {
        filename: resumes[maxIndex].originalName,
        score: maxScore
      };
    });

    // Generate recommendations
    if (resumes.length > 1) {
      insights.recommendations = [
        `Consider combining the strongest elements from ${insights.highestOverall?.filename || 'your best resume'}`,
        'Focus on improving sections where scores are consistently low across resumes',
        'Use the highest-scoring resume as a template for future applications'
      ];
    }

    return insights;
  }

  // Enhanced ATS Analysis with platform-specific optimization
  static async analyzeATSCompatibility(req, res) {
    try {
      const { analysisId } = req.params;
      const { platform = 'workday' } = req.query; // ATS platform (workday, greenhouse, lever, etc.)
      const userId = req.user.id;

      console.log(`🔍 Performing ATS compatibility analysis for resume ${analysisId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      }).select('extractedText originalName');

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found'
        });
      }

      if (!resume.extractedText) {
        return res.status(422).json({
          success: false,
          message: 'No extracted text available for ATS analysis'
        });
      }

      const atsAnalysis = await atsOptimizationEngine.optimizeForATS(
        resume.extractedText, 
        platform
      );

      console.log('✅ ATS compatibility analysis completed');

      res.status(200).json({
        success: true,
        data: {
          resumeId: analysisId,
          platform: platform,
          analysis: atsAnalysis,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error in ATS compatibility analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to analyze ATS compatibility',
        error: error.message
      });
    }
  }

  // Career Intelligence and Market Analysis
  static async getCareerIntelligence(req, res) {
    try {
      const { analysisId } = req.params;
      const { currentRole, targetRole, industry, experience } = req.query;
      const userId = req.user.id;

      console.log(`🧠 Generating career intelligence for resume ${analysisId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      }).select('extractedText originalName analysis');

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found'
        });
      }

      const careerProfile = {
        currentRole: currentRole || 'Professional',
        targetRole: targetRole || 'Senior Professional',
        industry: industry || 'Technology',
        experience: experience || 'Mid-level',
        resumeText: resume.extractedText,
        currentAnalysis: resume.analysis
      };

      const careerIntelligence = await careerIntelligenceService.analyzeCareerProgression(careerProfile);

      console.log('✅ Career intelligence analysis completed');

      res.status(200).json({
        success: true,
        data: {
          resumeId: analysisId,
          careerProfile: {
            currentRole,
            targetRole,
            industry,
            experience
          },
          intelligence: careerIntelligence,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error in career intelligence analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate career intelligence',
        error: error.message
      });
    }
  }

  // Market Insights and Salary Intelligence
  static async getMarketInsights(req, res) {
    try {
      const { targetRole, industry, location = 'United States', experience = 'Mid-level' } = req.query;
      const userId = req.user.id;

      if (!targetRole || !industry) {
        return res.status(400).json({
          success: false,
          message: 'Target role and industry are required for market insights'
        });
      }

      console.log(`📈 Generating market insights for ${targetRole} in ${industry}`);

      const marketProfile = {
        role: targetRole,
        industry,
        location,
        experience
      };

      const marketIntelligence = await careerIntelligenceService.generateMarketIntelligence(marketProfile);

      console.log('✅ Market insights analysis completed');

      res.status(200).json({
        success: true,
        data: {
          searchCriteria: marketProfile,
          insights: marketIntelligence,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error generating market insights:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate market insights',
        error: error.message
      });
    }
  }

  // Skills Gap Analysis
  static async analyzeSkillsGap(req, res) {
    try {
      const { analysisId } = req.params;
      const { targetRole, industry } = req.query;
      const userId = req.user.id;

      if (!targetRole || !industry) {
        return res.status(400).json({
          success: false,
          message: 'Target role and industry are required for skills gap analysis'
        });
      }

      console.log(`🎯 Analyzing skills gap for resume ${analysisId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      }).select('extractedText originalName analysis');

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found'
        });
      }

      const skillsProfile = {
        resumeText: resume.extractedText,
        currentSkills: resume.analysis?.technicalAnalysis?.skills || [],
        targetRole,
        industry
      };

      const skillsGapAnalysis = await careerIntelligenceService.analyzeSkillsGap(skillsProfile);

      console.log('✅ Skills gap analysis completed');

      res.status(200).json({
        success: true,
        data: {
          resumeId: analysisId,
          targetProfile: {
            role: targetRole,
            industry
          },
          analysis: skillsGapAnalysis,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error in skills gap analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to analyze skills gap',
        error: error.message
      });
    }
  }

  // Enhanced Resume Analysis with comprehensive insights
  static async getEnhancedAnalysis(req, res) {
    try {
      const { analysisId } = req.params;
      const { targetRole, industry, experience } = req.query;
      const userId = req.user.id;

      console.log(`🚀 Generating enhanced analysis for resume ${analysisId}`);

      const resume = await Resume.findOne({
        _id: analysisId,
        userId
      }).select('extractedText originalName');

      if (!resume) {
        return res.status(404).json({
          success: false,
          message: 'Resume not found'
        });
      }

      const userProfile = {
        targetRole: targetRole || 'Professional',
        industry: industry || 'Technology',
        experience: experience || 'Mid-level'
      };

      // Run comprehensive analysis with all enhanced services
      const [enhancedAnalysis, atsOptimization, careerIntelligence] = await Promise.all([
        enhancedResumeAnalysisService.analyzeResume(resume.extractedText, userProfile),
        atsOptimizationEngine.optimizeForATS(resume.extractedText, 'workday'),
        careerIntelligenceService.analyzeCareerProgression({
          ...userProfile,
          resumeText: resume.extractedText
        })
      ]);

      console.log('✅ Enhanced comprehensive analysis completed');

      res.status(200).json({
        success: true,
        data: {
          resumeId: analysisId,
          filename: resume.originalName,
          userProfile,
          enhancedAnalysis,
          atsOptimization,
          careerIntelligence,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error in enhanced analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate enhanced analysis',
        error: error.message
      });
    }
  }

  // Batch analysis for multiple resumes
  static async batchAnalyzeResumes(req, res) {
    try {
      const { resumeIds, targetRole, industry } = req.body;
      const userId = req.user.id;

      if (!Array.isArray(resumeIds) || resumeIds.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Please provide an array of resume IDs for batch analysis'
        });
      }

      console.log(`📊 Performing batch analysis on ${resumeIds.length} resumes`);

      const resumes = await Resume.find({
        _id: { $in: resumeIds },
        userId,
        processingStatus: 'completed'
      }).select('extractedText originalName analysis');

      if (resumes.length !== resumeIds.length) {
        return res.status(404).json({
          success: false,
          message: 'One or more resumes not found or not fully analyzed'
        });
      }

      const userProfile = {
        targetRole: targetRole || 'Professional',
        industry: industry || 'Technology',
        experience: 'Mid-level'
      };

      // Analyze all resumes in parallel
      const batchResults = await Promise.all(
        resumes.map(async (resume) => {
          try {
            const [enhancedAnalysis, atsOptimization] = await Promise.all([
              enhancedResumeAnalysisService.analyzeResume(resume.extractedText, userProfile),
              atsOptimizationEngine.optimizeForATS(resume.extractedText, 'workday')
            ]);

            return {
              resumeId: resume._id,
              filename: resume.originalName,
              analysis: enhancedAnalysis,
              atsOptimization,
              success: true
            };
          } catch (analysisError) {
            return {
              resumeId: resume._id,
              filename: resume.originalName,
              error: analysisError.message,
              success: false
            };
          }
        })
      );

      const successfulAnalyses = batchResults.filter(result => result.success);
      const failedAnalyses = batchResults.filter(result => !result.success);

      console.log(`✅ Batch analysis completed: ${successfulAnalyses.length} successful, ${failedAnalyses.length} failed`);

      res.status(200).json({
        success: true,
        data: {
          totalResumes: resumeIds.length,
          successfulAnalyses: successfulAnalyses.length,
          failedAnalyses: failedAnalyses.length,
          results: batchResults,
          userProfile,
          generatedAt: new Date()
        }
      });

    } catch (error) {
      console.error('❌ Error in batch analysis:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to perform batch analysis',
        error: error.message
      });
    }
  }
}

module.exports = ResumeController;
