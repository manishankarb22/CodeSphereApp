const interviewService = require('../services/interviewService');
const Interview = require('../models/Interview');
const User = require('../models/User');

class InterviewController {
  // Create a new interview session
  async createInterview(req, res) {
    try {
      const userId = req.user.id;
      const preferences = req.body;
      
      console.log('Creating interview for user:', userId, 'with preferences:', preferences);
      
      const interview = await interviewService.createInterview(userId, preferences);
      
      res.status(201).json({
        success: true,
        message: 'Interview created successfully',
        data: interview
      });
      
    } catch (error) {
      console.error('Error in createInterview:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to create interview'
      });
    }
  }

  // Start an interview session
  async startInterview(req, res) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      // Verify the interview belongs to the user
      const interview = await Interview.findOne({ 
        session_id: sessionId,
        user_id: userId 
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found or access denied'
        });
      }
      
      const interviewData = await interviewService.startInterview(sessionId);
      
      res.json({
        success: true,
        message: 'Interview started successfully',
        data: interviewData
      });
      
    } catch (error) {
      console.error('Error in startInterview:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to start interview'
      });
    }
  }

  // Get interview details
  async getInterview(req, res) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const responseData = {
        sessionId: interview.session_id,
        status: interview.status,
        stage: interview.interview_flow_stage,
        topics: interview.topics,
        difficulty: interview.difficulty,
        mode: interview.mode,
        timeLimit: interview.time_limit_minutes,
        totalQuestions: interview.questions.length,
        answeredQuestions: interview.answers.length,
        remainingTime: interview.getRemainingTime(),
        overallScore: interview.overall_score,
        createdAt: interview.createdAt,
        timeStarted: interview.time_started,
        timeCompleted: interview.time_completed
      };
      
      res.json({
        success: true,
        data: responseData
      });
      
    } catch (error) {
      console.error('Error in getInterview:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to get interview details'
      });
    }
  }

  // Proceed to next stage in interview flow
  async proceedToNextStage(req, res) {
    try {
      const { sessionId } = req.params;
      const { currentStage } = req.body;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const stageData = await interviewService.proceedToNextStage(sessionId, currentStage);
      
      res.json({
        success: true,
        message: 'Proceeded to next stage',
        data: stageData
      });
      
    } catch (error) {
      console.error('Error in proceedToNextStage:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to proceed to next stage'
      });
    }
  }

  // Get a specific question
  async getQuestion(req, res) {
    try {
      const { sessionId, questionId } = req.params;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const questionData = await interviewService.getQuestion(
        sessionId,
        parseInt(questionId)
      );
      
      res.json({
        success: true,
        data: questionData
      });
      
    } catch (error) {
      console.error('Error in getQuestion:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to get question'
      });
    }
  }

  // Submit answer for a question
  async submitAnswer(req, res) {
    try {
      const { sessionId, questionId } = req.params;
      const { answer, timeSpent } = req.body;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      if (!answer || typeof answer !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Answer is required and must be a string'
        });
      }
      
      const result = await interviewService.submitAnswer(
        sessionId,
        parseInt(questionId),
        answer,
        timeSpent || 0
      );
      
      res.json({
        success: true,
        message: 'Answer submitted successfully',
        data: result
      });
      
    } catch (error) {
      console.error('Error in submitAnswer:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to submit answer'
      });
    }
  }

  // Complete interview
  async completeInterview(req, res) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const results = await interviewService.completeInterview(sessionId);
      
      res.json({
        success: true,
        message: 'Interview completed successfully',
        data: results
      });
      
    } catch (error) {
      console.error('Error in completeInterview:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to complete interview'
      });
    }
  }

  // Get interview results
  async getResults(req, res) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const results = await interviewService.getInterviewResults(sessionId);
      
      res.json({
        success: true,
        data: results
      });
      
    } catch (error) {
      console.error('Error in getResults:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to get interview results'
      });
    }
  }

  // Get user's interview history with enhanced status tracking
  async getUserInterviews(req, res) {
    try {
      const userId = req.user?.id;
      
      if (!userId) {
        return res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
      }
      
      const { page = 1, limit = 10, status, includeAbandoned = 'true' } = req.query;
      
      // Validate pagination parameters
      const pageNum = Math.max(1, parseInt(page) || 1);
      const limitNum = Math.min(50, Math.max(1, parseInt(limit) || 10)); // Max 50 items per page
      
      const options = {
        page: pageNum,
        limit: limitNum,
        status: status || null,
        includeAbandoned: includeAbandoned === 'true'
      };
      
      console.log(`Getting interview history for user ${userId} with options:`, options);
      
      const result = await interviewService.getUserInterviewHistory(userId, options);
      
      // Ensure result has expected structure
      const safeResult = {
        interviews: result?.interviews || [],
        pagination: result?.pagination || {
          current: pageNum,
          pages: 1,
          total: 0,
          hasNext: false,
          hasPrev: false
        },
        summary: result?.summary || {
          total: 0,
          completed: 0,
          abandoned: 0,
          inProgress: 0
        }
      };
      
      res.json({
        success: true,
        data: safeResult
      });
      
    } catch (error) {
      console.error('Error in getUserInterviews:', error.message);
      console.error('Error stack:', error.stack);
      
      // Return a safe fallback response instead of just an error
      res.status(500).json({
        success: false,
        message: 'Failed to get user interviews',
        data: {
          interviews: [],
          pagination: {
            current: 1,
            pages: 1,
            total: 0,
            hasNext: false,
            hasPrev: false
          },
          summary: {
            total: 0,
            completed: 0,
            abandoned: 0,
            inProgress: 0
          }
        }
      });
    }
  }

  // Abandon/quit interview
  async abandonInterview(req, res) {
    try {
      const { sessionId } = req.params;
      const { reason = 'user_quit' } = req.body;
      const userId = req.user.id;
      
      // Verify ownership
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      const result = await interviewService.abandonInterview(sessionId, reason);
      
      res.json({
        success: true,
        message: 'Interview abandoned successfully',
        data: result
      });
      
    } catch (error) {
      console.error('Error in abandonInterview:', error.message);
      res.status(400).json({
        success: false,
        message: error.message || 'Failed to abandon interview'
      });
    }
  }

  // Delete an interview (only if not started)
  async deleteInterview(req, res) {
    try {
      const { sessionId } = req.params;
      const userId = req.user.id;
      
      const interview = await Interview.findOne({
        session_id: sessionId,
        user_id: userId
      });
      
      if (!interview) {
        return res.status(404).json({
          success: false,
          message: 'Interview not found'
        });
      }
      
      if (interview.status !== 'created') {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete an interview that has been started'
        });
      }
      
      await Interview.deleteOne({ _id: interview._id });
      
      res.json({
        success: true,
        message: 'Interview deleted successfully'
      });
      
    } catch (error) {
      console.error('Error in deleteInterview:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to delete interview'
      });
    }
  }

  // Get available topics (predefined list)
  async getAvailableTopics(req, res) {
    try {
      const topics = [
        // Programming Languages
        'JavaScript',
        'TypeScript',
        'Python',
        'Java',
        'C++',
        'C#',
        'PHP',
        'Go',
        'Rust',
        'Swift',
        'Kotlin',
        'Ruby',
        'Scala',
        
        // Frontend Frameworks
        'React',
        'React Native',
        'Angular',
        'Vue.js',
        'Next.js',
        'Nuxt.js',
        'Svelte',
        'Flutter',
        
        // Backend Frameworks
        'Node.js',
        'Express.js',
        'Django',
        'Flask',
        'Spring Boot',
        'FastAPI',
        'Laravel',
        'ASP.NET Core',
        
        // Databases
        'MongoDB',
        'MySQL',
        'PostgreSQL',
        'Redis',
        'Elasticsearch',
        'Oracle Database',
        'SQLite',
        'Cassandra',
        
        // Cloud & DevOps
        'AWS',
        'Azure',
        'Google Cloud Platform',
        'Docker',
        'Kubernetes',
        'Jenkins',
        'GitHub Actions',
        'Terraform',
        'Ansible',
        'DevOps',
        
        // Enterprise & Business Tools
        'Pega',
        'ServiceNow',
        'Salesforce',
        'SAP',
        'Workday',
        'Oracle ERP',
        'Microsoft Dynamics',
        'Tableau',
        'Power BI',
        
        // Data Science & Analytics
        'Data Analytics',
        'Data Science',
        'Machine Learning',
        'Deep Learning',
        'Artificial Intelligence',
        'Big Data',
        'Apache Spark',
        'Hadoop',
        'Pandas',
        'NumPy',
        'TensorFlow',
        'PyTorch',
        'R Programming',
        'Statistics',
        
        // Web Technologies
        'HTML',
        'CSS',
        'Sass/SCSS',
        'Bootstrap',
        'Tailwind CSS',
        'Material UI',
        'REST APIs',
        'GraphQL',
        'WebSockets',
        
        // Testing & Quality Assurance
        'Unit Testing',
        'Integration Testing',
        'Test Automation',
        'Selenium',
        'Cypress',
        'Jest',
        'Postman',
        
        // Security & Compliance
        'Cybersecurity',
        'Network Security',
        'Application Security',
        'OWASP',
        'Penetration Testing',
        'GDPR',
        'SOX Compliance',
        
        // Project Management & Methodologies
        'Agile',
        'Scrum',
        'Kanban',
        'Jira',
        'Confluence',
        'Project Management',
        
        // Core Computer Science
        'Data Structures',
        'Algorithms',
        'System Design',
        'Operating Systems',
        'Computer Networks',
        'Database Design',
        'Software Architecture',
        
        // Version Control & Collaboration
        'Git',
        'GitHub',
        'GitLab',
        'Bitbucket',
        'Code Review',
        
        // Mobile Development
        'iOS Development',
        'Android Development',
        'Cross-platform Development',
        'Xamarin',
        'Ionic',
        
        // Emerging Technologies
        'Blockchain',
        'Web3',
        'IoT',
        'AR/VR',
        'Microservices',
        'Serverless',
        'Edge Computing'
      ];
      
      res.json({
        success: true,
        data: {
          topics: topics.sort()
        }
      });
      
    } catch (error) {
      console.error('Error in getAvailableTopics:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to get available topics'
      });
    }
  }

  // Get interview statistics
  async getInterviewStats(req, res) {
    try {
      const userId = req.user.id;
      
      const stats = await Interview.aggregate([
        { $match: { user_id: userId } },
        {
          $group: {
            _id: null,
            totalInterviews: { $sum: 1 },
            completedInterviews: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
            },
            averageScore: { $avg: '$overall_score' },
            totalTimeSpent: { $sum: '$total_time_taken' }
          }
        }
      ]);
      
      const topicStats = await Interview.aggregate([
        { $match: { user_id: userId, status: 'completed' } },
        { $unwind: '$topics' },
        {
          $group: {
            _id: '$topics',
            count: { $sum: 1 },
            averageScore: { $avg: '$overall_score' }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]);
      
      const difficultyStats = await Interview.aggregate([
        { $match: { user_id: userId, status: 'completed' } },
        {
          $group: {
            _id: '$difficulty',
            count: { $sum: 1 },
            averageScore: { $avg: '$overall_score' }
          }
        }
      ]);
      
      const result = {
        overall: stats[0] || {
          totalInterviews: 0,
          completedInterviews: 0,
          averageScore: 0,
          totalTimeSpent: 0
        },
        topicPerformance: topicStats,
        difficultyPerformance: difficultyStats
      };
      
      res.json({
        success: true,
        data: result
      });
      
    } catch (error) {
      console.error('Error in getInterviewStats:', error.message);
      res.status(500).json({
        success: false,
        message: 'Failed to get interview statistics'
      });
    }
  }
}

module.exports = new InterviewController();
