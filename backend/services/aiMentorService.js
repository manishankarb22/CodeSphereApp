const AIMentor = require('../models/AIMentor');
const Topic = require('../models/Topic');
const Module = require('../models/Module');
const User = require('../models/User');
const nvidiaService = require('./nvidiaService');
const { selectBestModel, getModelById } = require('../config/aiModels');

class AIMentorService {
  constructor() {
    this.contextWindow = 8000; // Max context window for conversations
    this.maxConversationHistory = 20; // Keep last 20 exchanges for context
    this.maxRetries = 3; // Maximum retry attempts for MongoDB operations
    this.retryDelay = 1000; // Initial retry delay in milliseconds
    this.aiTimeout = 900000; // 15 minutes timeout for AI operations
  }

  /**
   * Initialize or get existing AI mentor for user-topic-module combination
   */
  async initializeMentor(userId, topicId, moduleId = null) {
    try {
      // Get or create mentor instance
      const mentor = await AIMentor.findOrCreateMentor(userId, topicId, moduleId);
      
      // Load context if not already loaded
      if (!mentor.context.currentTopic || !mentor.context.currentModule) {
        await this.loadLearningContext(mentor, topicId, moduleId);
      }

      // Start new session if needed
      if (!mentor.activeSessionId) {
        mentor.startNewSession();
        await mentor.save();
      }

      return mentor;
    } catch (error) {
      throw new Error(`Failed to initialize AI mentor: ${error.message}`);
    }
  }

  /**
   * Load learning context from topic and module data
   */
  async loadLearningContext(mentor, topicId, moduleId) {
    try {
      // Load topic information
      const topic = await Topic.findById(topicId);
      if (topic) {
        mentor.context.currentTopic = topic.title;
        mentor.context.learningObjectives = topic.learningObjectives || [];
        mentor.context.keyTerms = topic.keyTerms || [];
      }

      // Load module information if provided
      if (moduleId) {
        const module = await Module.findById(moduleId);
        if (module) {
          mentor.context.currentModule = module.title;
          mentor.context.recentConcepts = module.content?.keyPoints || [];
        }
      }

      await mentor.save();
    } catch (error) {
      console.error('Error loading learning context:', error);
    }
  }

  /**
   * Process user question and generate AI response
   */
  async processQuestion(mentorId, userQuestion, options = {}) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      // Add user message to conversation
      mentor.addMessage('user', userQuestion);

      // Analyze question intent and context
      const intent = await this.analyzeQuestionIntent(userQuestion);
      const context = await this.buildConversationContext(mentor);

      // Select appropriate AI model based on intent
      const model = this.selectModelForIntent(intent, options);

      // Generate personalized prompt
      const systemPrompt = mentor.getPersonalizedPrompt(userQuestion, context);
      
      // Get AI response
      const aiResponse = await this.generateAIResponse(
        systemPrompt,
        userQuestion,
        context,
        model,
        mentor
      );

      // Add mentor response to conversation
      const mentorMessage = mentor.addMessage('mentor', aiResponse.content, aiResponse.type, aiResponse.metadata);

      // Update learning analytics
      await this.updateLearningAnalytics(mentor, userQuestion, aiResponse);

      // Save mentor with new messages using retry logic
      await this.saveMentorWithRetry(mentor);

      return {
        success: true,
        response: mentorMessage,
        suggestions: aiResponse.suggestions || [],
        intent: intent,
        context: context.summary
      };
    } catch (error) {
      throw new Error(`Failed to process question: ${error.message}`);
    }
  }

  /**
   * Analyze user question to determine intent and appropriate response type
   */
  async analyzeQuestionIntent(question) {
    const intentKeywords = {
      'concept-explanation': ['explain', 'what is', 'define', 'understand', 'meaning'],
      'code-help': ['code', 'program', 'syntax', 'error', 'debug', 'implement'],
      'quiz-generation': ['quiz', 'test', 'practice', 'questions', 'assess'],
      'study-plan': ['study plan', 'learn', 'schedule', 'roadmap', 'path'],
      'doubt-resolution': ['confused', 'doubt', 'clarify', 'help', 'stuck'],
      'progress-analysis': ['progress', 'improvement', 'performance', 'analytics'],
      'resource-recommendation': ['resources', 'books', 'materials', 'references'],
      'motivation': ['motivation', 'encourage', 'support', 'confidence']
    };

    const questionLower = question.toLowerCase();
    const detectedIntents = [];

    for (const [intent, keywords] of Object.entries(intentKeywords)) {
      const score = keywords.reduce((acc, keyword) => {
        return acc + (questionLower.includes(keyword) ? 1 : 0);
      }, 0) / keywords.length;

      if (score > 0) {
        detectedIntents.push({ intent, confidence: score });
      }
    }

    // Sort by confidence and return top intent
    detectedIntents.sort((a, b) => b.confidence - a.confidence);
    
    return detectedIntents.length > 0 
      ? detectedIntents[0].intent 
      : 'general-help';
  }

  /**
   * Build conversation context for AI model
   */
  async buildConversationContext(mentor) {
    const recentMessages = mentor.recentConversations.slice(0, this.maxConversationHistory);
    
    return {
      topic: mentor.context.currentTopic,
      module: mentor.context.currentModule,
      learningObjectives: mentor.context.learningObjectives,
      keyTerms: mentor.context.keyTerms,
      recentConcepts: mentor.context.recentConcepts,
      conversationHistory: recentMessages,
      userProfile: {
        learningStyle: mentor.learningAnalytics?.learningStyle || 'visual',
        difficulty: mentor.learningAnalytics?.preferredDifficulty || 'intermediate',
        strugglingWith: mentor.learningAnalytics?.conceptsStruggling || [],
        strengths: mentor.learningAnalytics?.conceptsMastered || []
      },
      preferences: mentor.personality,
      summary: `Learning ${mentor.context.currentTopic}${mentor.context.currentModule ? ` - ${mentor.context.currentModule}` : ''}`
    };
  }

  /**
   * Select best AI model based on question intent - Using Qwen 3 Coder 480B for all operations
   */
  selectModelForIntent(intent, options) {
    // Always return the Qwen 3 Coder 480B model for consistency and best performance
    const qwenModel = getModelById('qwen/qwen3-coder-480b-a35b-instruct');
    
    if (qwenModel) {
      console.log(`🧠 Using Qwen 3 Coder 480B for ${intent} intent`);
      return qwenModel;
    }
    
    // Fallback if Qwen model not found (should not happen)
    console.warn('⚠️ Qwen 3 Coder 480B not found, using model selector fallback');
    const modelMap = {
      'concept-explanation': { type: 'reasoning', complexity: 'medium' },
      'code-help': { type: 'code', complexity: 'medium' },
      'quiz-generation': { type: 'reasoning', complexity: 'simple' },
      'study-plan': { type: 'reasoning', complexity: 'complex' },
      'doubt-resolution': { type: 'reasoning', complexity: 'medium' },
      'progress-analysis': { type: 'reasoning', complexity: 'complex' },
      'resource-recommendation': { type: 'general', complexity: 'simple' },
      'motivation': { type: 'general', complexity: 'simple', prefersFast: true }
    };

    const contextPrefs = modelMap[intent] || { type: 'general', complexity: 'medium' };
    return selectBestModel({ ...contextPrefs, ...options });
  }

  /**
   * Generate AI response using NVIDIA NIM API with enhanced error handling and fallback
   */
  async generateAIResponse(systemPrompt, userQuestion, context, model, mentor) {
    try {
      console.log(`🧠 Generating AI response with model: ${model?.id || 'default'}`);
      
      // Build conversation history for context
      const messages = [
        {
          role: 'system',
          content: systemPrompt
        }
      ];

      // Add recent conversation history
      const recentHistory = context.conversationHistory.slice(-10); // Last 10 messages
      recentHistory.forEach(msg => {
        messages.push({
          role: msg.role === 'mentor' ? 'assistant' : 'user',
          content: msg.content
        });
      });

      // Add current user question
      messages.push({
        role: 'user',
        content: userQuestion
      });

      // Generate response using NVIDIA service with enhanced options
      const response = await nvidiaService.generateResponse(messages, {
        model: model?.id,
        maxTokens: 1500, // Increased for more detailed responses
        temperature: 0.7,
        stream: false,
        useCache: true // Enable caching for faster responses
      });

      // Handle both success and fallback responses
      let responseData;
      if (response.success) {
        responseData = response.data;
      } else if (response.fallbackResponse) {
        console.log('⚠️ Using fallback response due to API issues');
        responseData = response.fallbackResponse.data;
      } else {
        throw new Error(response.error || 'Failed to generate AI response');
      }

      // Process and enhance the response
      const processedResponse = await this.processAIResponse(
        responseData,
        userQuestion,
        context,
        mentor
      );

      // Validate response type matches intent (prevent unwanted quiz generation)
      const intent = this.analyzeQuestionIntent(userQuestion);
      if (intent !== 'quiz-generation' && processedResponse.type === 'quiz') {
        console.log('⚠️ Correcting response type: AI tried to generate quiz for non-quiz intent');
        processedResponse.type = 'text';
        processedResponse.metadata.correctedType = true;
        processedResponse.metadata.originalType = 'quiz';
      }

      return processedResponse;
    } catch (error) {
      console.error('❌ Error generating AI response:', error);
      
      // Enhanced fallback response based on question type
      const questionType = this.detectQuestionType(userQuestion);
      const fallbackContent = this.generateFallbackContent(questionType, userQuestion);
      
      return {
        content: fallbackContent,
        type: 'text',
        metadata: {
          confidence: 0.3,
          error: true,
          fallback: true,
          model: 'fallback-system',
          questionType
        },
        suggestions: this.generateFallbackSuggestions(questionType)
      };
    }
  }

  /**
   * Process and enhance AI response with metadata and suggestions
   */
  async processAIResponse(rawResponse, userQuestion, context, mentor) {
    const content = rawResponse.content || rawResponse;
    
    // Determine message type based on content - be more strict about quiz detection
    let messageType = 'text';
    
    // Only classify as quiz if the content looks like structured quiz JSON
    if (this.looksLikeQuizJSON(content)) {
      messageType = 'quiz';
    } else if (content.includes('```') || content.toLowerCase().includes('code')) {
      messageType = 'code';
    } else if (content.toLowerCase().includes('summary')) {
      messageType = 'summary';
    }

    // Extract concepts mentioned in the response
    const concepts = this.extractConcepts(content, context.keyTerms);
    
    // Generate follow-up suggestions
    const suggestions = await this.generateFollowUpSuggestions(
      userQuestion,
      content,
      context,
      mentor
    );

    return {
      content,
      type: messageType,
      metadata: {
        confidence: rawResponse.confidence || 0.8,
        concepts,
        difficulty: mentor.learningAnalytics?.preferredDifficulty || 'intermediate',
        estimatedReadTime: Math.ceil(content.length / 200), // ~200 words per minute
        relatedModules: context.module ? [context.module] : [],
        model: rawResponse.model || 'unknown'
      },
      suggestions
    };
  }

  /**
   * Extract key concepts from response content
   */
  extractConcepts(content, keyTerms) {
    if (!keyTerms || !keyTerms.length) return [];
    
    const contentLower = content.toLowerCase();
    return keyTerms.filter(term => 
      contentLower.includes(term.toLowerCase())
    );
  }

  /**
   * Generate intelligent follow-up suggestions
   */
  async generateFollowUpSuggestions(userQuestion, response, context, mentor) {
    const suggestions = [];
    const personality = mentor.personality;

    // Intent-based suggestions
    const questionLower = userQuestion.toLowerCase();
    
    if (questionLower.includes('explain') || questionLower.includes('what is')) {
      suggestions.push(
        "Can you give me a practical example?",
        "How does this relate to other concepts?",
        "What are the key applications?"
      );
    } else if (questionLower.includes('code') || questionLower.includes('program')) {
      suggestions.push(
        "Can you explain this code step by step?",
        "What would happen if I changed this part?",
        "Show me similar examples"
      );
    } else if (questionLower.includes('quiz') || questionLower.includes('test')) {
      suggestions.push(
        "Generate more practice questions",
        "Create a quiz for this topic",
        "Explain the answers in detail"
      );
    }

    // Personality-based suggestions
    if (personality?.style === 'encouraging') {
      suggestions.push("What should I focus on next?");
    } else if (personality?.style === 'analytical') {
      suggestions.push("Break this down further");
    }

    // Context-based suggestions
    if (context.module) {
      suggestions.push(`Tell me more about ${context.module}`);
    }

    // Learning analytics based suggestions
    if (mentor.learningAnalytics?.conceptsStruggling?.length > 0) {
      const strugglingConcept = mentor.learningAnalytics.conceptsStruggling[0];
      suggestions.push(`Help me understand ${strugglingConcept} better`);
    }

    // Return unique suggestions (max 4)
    return [...new Set(suggestions)].slice(0, 4);
  }

  /**
   * Update learning analytics based on interaction
   */
  async updateLearningAnalytics(mentor, question, response) {
    try {
      // Ensure analytics object exists
      if (!mentor.learningAnalytics) {
        mentor.learningAnalytics = {
          questionsAsked: 0,
          conceptsExplored: 0,
          learningStreak: 0,
          weeklyProgress: { questionsAsked: 0 }
        };
      }
      
      const analytics = mentor.learningAnalytics;
      
      // Update question count
      analytics.questionsAsked = (analytics.questionsAsked || 0) + 1;
      
      // Update concepts explored
      if (response.metadata?.concepts?.length > 0) {
        analytics.conceptsExplored = (analytics.conceptsExplored || 0) + response.metadata.concepts.length;
        
        // Add to recent concepts
        if (!mentor.context) mentor.context = {};
        mentor.context.recentConcepts = [
          ...response.metadata.concepts,
          ...(mentor.context.recentConcepts || []).slice(0, 10)
        ].slice(0, 15);
      }

      // Update weekly progress
      if (analytics.weeklyProgress) {
        analytics.weeklyProgress.questionsAsked = (analytics.weeklyProgress.questionsAsked || 0) + 1;
      } else {
        analytics.weeklyProgress = { questionsAsked: 1, conceptsLearned: 0, quizzesCompleted: 0 };
      }
      
      // Update learning streak
      const today = new Date();
      const lastActive = analytics.lastActiveDate;
      
      if (!lastActive || this.daysBetween(lastActive, today) === 1) {
        analytics.learningStreak = (analytics.learningStreak || 0) + 1;
      } else if (this.daysBetween(lastActive, today) > 1) {
        analytics.learningStreak = 1;
      }
      
      analytics.lastActiveDate = today;

      // Update metrics
      if (mentor.metrics) {
        mentor.metrics.totalQuestions = (mentor.metrics.totalQuestions || 0) + 1;
        if (response.metadata?.confidence > 0.7) {
          mentor.metrics.resolvedQuestions = (mentor.metrics.resolvedQuestions || 0) + 1;
        }
      }
    } catch (error) {
      console.error('Error updating learning analytics:', error);
    }
  }

  /**
   * Generate personalized study plan with structured JSON format
   */
  async generateStudyPlan(mentorId, preferences = {}) {
    try {
      const mentor = await AIMentor.findById(mentorId)
        .populate('topicId')
        .populate('moduleId');
      
      if (!mentor) throw new Error('Mentor not found');

      const {
        duration = '2 weeks',
        difficulty = mentor.learningAnalytics?.preferredDifficulty || 'intermediate',
        focusAreas = ['concepts', 'practice'],
        dailyTimeCommitment = '30-45 minutes'
      } = preferences;

      const context = await this.buildConversationContext(mentor);
      // Use Qwen 400B specifically for study plan generation
      const model = selectBestModel({ type: 'reasoning', complexity: 'complex' }) || 
                   getModelById('qwen/qwen3-coder-480b-a35b-instruct') || 
                   selectBestModel({ type: 'reasoning', complexity: 'medium' });

      const prompt = `
        Create a comprehensive personalized study plan for the user based on their learning profile:
        
        Topic: ${context.topic}
        Module: ${context.module || 'General Learning'}
        Learning Style: ${context.userProfile.learningStyle}
        Difficulty Preference: ${difficulty}
        Struggling With: ${context.userProfile.strugglingWith.join(', ') || 'None specified'}
        Strengths: ${context.userProfile.strengths.join(', ') || 'None specified'}
        Duration: ${duration}
        Daily Time Commitment: ${dailyTimeCommitment}
        Focus Areas: ${focusAreas.join(', ')}
        
        Generate a structured study plan with daily goals, milestones, and progress tracking.
        
        Return ONLY valid JSON in this exact format:
        {
          "studyPlanId": "plan_" + Date.now(),
          "title": "Personalized Study Plan: [Topic Name]",
          "description": "A comprehensive learning plan tailored to your needs",
          "topic": "${context.topic}",
          "module": "${context.module || 'General'}",
          "difficulty": "${difficulty}",
          "estimatedDuration": "${duration}",
          "dailyTimeCommitment": "${dailyTimeCommitment}",
          "totalSteps": 0,
          "learningObjectives": [
            "Objective 1: [Clear learning goal]",
            "Objective 2: [Clear learning goal]",
            "Objective 3: [Clear learning goal]"
          ],
          "prerequisites": [
            "Basic understanding of [concept]",
            "Familiarity with [tool/concept]"
          ],
          "steps": [
            {
              "id": 1,
              "title": "Step Title",
              "description": "Detailed description of what to do",
              "type": "study|practice|review|assessment|milestone",
              "duration": "30 minutes",
              "difficulty": "easy|intermediate|hard",
              "day": 1,
              "week": 1,
              "resources": [
                "Resource 1: [description]",
                "Resource 2: [description]"
              ],
              "activities": [
                "Activity 1: [what to do]",
                "Activity 2: [what to do]"
              ],
              "learningOutcomes": [
                "You will understand [concept]",
                "You will be able to [skill]"
              ],
              "assessmentCriteria": "How to know you've mastered this step",
              "nextStepPrereq": true
            }
          ],
          "milestones": [
            {
              "id": 1,
              "title": "Milestone Title",
              "description": "What you should have accomplished",
              "targetWeek": 1,
              "assessmentMethod": "Quiz, Project, or Self-assessment",
              "successCriteria": "How to measure success"
            }
          ],
          "weeklyGoals": [
            {
              "week": 1,
              "theme": "Week theme",
              "goals": ["Goal 1", "Goal 2"],
              "focusConcepts": ["Concept 1", "Concept 2"],
              "practiceActivities": ["Activity 1", "Activity 2"],
              "expectedOutcomes": ["Outcome 1", "Outcome 2"]
            }
          ],
          "reviewSchedule": {
            "daily": "Quick review of previous day's concepts (5 mins)",
            "weekly": "Comprehensive review of week's learning (30 mins)",
            "biweekly": "Major review and practice assessment (60 mins)"
          },
          "resources": {
            "textbooks": ["Recommended books"],
            "onlineResources": ["Websites, tutorials"],
            "practiceTools": ["Online platforms, software"],
            "communities": ["Forums, study groups"]
          },
          "tips": [
            "Study tip 1",
            "Study tip 2",
            "Study tip 3"
          ],
          "adaptations": {
            "learningStyle": "Specific adaptations for ${context.userProfile.learningStyle} learners",
            "difficulty": "How to adjust if too easy/hard",
            "timeConstraints": "How to adapt for different time availabilities"
          },
          "createdAt": "${new Date().toISOString()}",
          "estimatedCompletionDate": "${new Date(Date.now() + (14 * 24 * 60 * 60 * 1000)).toISOString()}"
        }
        
        Make sure to:
        1. Create at least 8-12 detailed steps
        2. Distribute steps across the specified duration
        3. Include a mix of step types (study, practice, review, assessment)
        4. Tailor content specifically to the topic and user's profile
        5. Set totalSteps to the actual number of steps created
        6. Include realistic time estimates
        7. Provide actionable, specific guidance
      `;

      const response = await nvidiaService.generateResponse([
        { role: 'system', content: 'You are an expert learning strategist and curriculum designer who creates comprehensive, personalized study plans.' },
        { role: 'user', content: prompt }
      ], { model: model.id });

      if (response.success) {
        // Parse and validate JSON response
        let parsedStudyPlan;
        try {
          // Try to parse the AI response as JSON
          const responseText = response.data.content || response.data;
          parsedStudyPlan = this.parseStudyPlanJSON(responseText);
          
          // Validate study plan structure
          if (!this.validateStudyPlanStructure(parsedStudyPlan)) {
            throw new Error('Invalid study plan structure received from AI');
          }
          
          // Enhance study plan with additional metadata
          parsedStudyPlan.generatedAt = new Date();
          parsedStudyPlan.mentorId = mentorId;
          parsedStudyPlan.userPreferences = preferences;
          parsedStudyPlan.totalSteps = parsedStudyPlan.steps?.length || 0;
          
        } catch (parseError) {
          console.error('Failed to parse study plan JSON:', parseError);
          // Fallback: create a structured plan from text response
          parsedStudyPlan = this.createFallbackStudyPlan(context, preferences, response.data);
        }
        
        // Save study plan to conversation
        mentor.addMessage('mentor', JSON.stringify(parsedStudyPlan), 'study-plan', {
          studyPlanId: parsedStudyPlan.studyPlanId,
          difficulty: parsedStudyPlan.difficulty,
          totalSteps: parsedStudyPlan.totalSteps,
          estimatedDuration: parsedStudyPlan.estimatedDuration
        });
        
        if (mentor.learningAnalytics) {
          mentor.learningAnalytics.studyPlansCreated = (mentor.learningAnalytics.studyPlansCreated || 0) + 1;
        }
        if (mentor.metrics) {
          mentor.metrics.createdStudyPlans = (mentor.metrics.createdStudyPlans || 0) + 1;
        }
        await this.saveMentorWithRetry(mentor);

        return {
          success: true,
          studyPlan: parsedStudyPlan,
          metadata: {
            difficulty,
            duration,
            totalSteps: parsedStudyPlan.totalSteps,
            createdAt: new Date()
          }
        };
      } else {
        throw new Error('Failed to generate study plan');
      }
    } catch (error) {
      throw new Error(`Failed to generate study plan: ${error.message}`);
    }
  }

  /**
   * Generate practice quiz
   */
  async generatePracticeQuiz(mentorId, options = {}) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      const {
        difficulty = mentor.learningAnalytics?.preferredDifficulty || 'intermediate',
        questionCount = 5,
        concepts = (mentor.context?.recentConcepts || []).slice(0, 3)
      } = options;

      const context = await this.buildConversationContext(mentor);
      // Use Qwen 400B specifically for quiz generation
      const model = selectBestModel({ type: 'quiz-generation', complexity: 'complex' }) || 
                   getModelById('qwen/qwen3-coder-480b-a35b-instruct') || 
                   selectBestModel({ type: 'reasoning', complexity: 'medium' });

      const prompt = `
        Generate a practice quiz based on:
        
        Topic: ${context.topic}
        Module: ${context.module}
        Concepts: ${concepts.join(', ')}
        Difficulty: ${difficulty}
        Questions: ${questionCount}
        
        Create ${questionCount} multiple choice questions with:
        1. Clear question stem
        2. 4 answer options (A, B, C, D)
        3. Correct answer marked
        4. Brief explanation for the correct answer
        
        Return ONLY valid JSON in this exact format:
        {
          "quizId": "quiz_" + Date.now(),
          "title": "Practice Quiz",
          "difficulty": "${difficulty}",
          "questions": [
            {
              "id": 1,
              "question": "Question text here?",
              "options": [
                {"id": "A", "text": "Option A text"},
                {"id": "B", "text": "Option B text"},
                {"id": "C", "text": "Option C text"},
                {"id": "D", "text": "Option D text"}
              ],
              "correctAnswer": "A",
              "explanation": "Explanation for why this answer is correct",
              "concept": "Main concept being tested"
            }
          ],
          "totalQuestions": ${questionCount},
          "estimatedTime": ${questionCount * 2}
        }
      `;

      const response = await nvidiaService.generateResponse([
        { role: 'system', content: 'You are an expert quiz generator.' },
        { role: 'user', content: prompt }
      ], { model: model.id });

      if (response.success) {
        // Parse and validate JSON response
        let parsedQuiz;
        try {
          // Try to parse the AI response as JSON
          const responseText = response.data.content || response.data;
          parsedQuiz = this.parseQuizJSON(responseText);
          
          // Validate quiz structure
          if (!this.validateQuizStructure(parsedQuiz)) {
            throw new Error('Invalid quiz structure received from AI');
          }
          
          // Enhance quiz with additional metadata
          parsedQuiz.generatedAt = new Date();
          parsedQuiz.mentorId = mentorId;
          parsedQuiz.concepts = concepts;
          
        } catch (parseError) {
          console.error('Failed to parse quiz JSON:', parseError);
          // Fallback: create a simple quiz structure
          parsedQuiz = this.createFallbackQuiz(difficulty, questionCount, concepts, response.data);
        }
        
        // Ensure we always have a valid quiz object
        if (!parsedQuiz || !parsedQuiz.questions || parsedQuiz.questions.length === 0) {
          console.log('⚠️ No valid quiz parsed, creating comprehensive fallback quiz');
          parsedQuiz = this.createFallbackQuiz(difficulty, questionCount, concepts, response.data || 'No response data');
        }
        
        // Save quiz to conversation
        mentor.addMessage('mentor', JSON.stringify(parsedQuiz), 'quiz', {
          quizId: parsedQuiz.quizId,
          difficulty: parsedQuiz.difficulty,
          totalQuestions: parsedQuiz.totalQuestions
        });
        
        if (mentor.learningAnalytics) {
          mentor.learningAnalytics.quizzesGenerated = (mentor.learningAnalytics.quizzesGenerated || 0) + 1;
        }
        if (mentor.metrics) {
          mentor.metrics.generatedQuizzes = (mentor.metrics.generatedQuizzes || 0) + 1;
        }
        await this.saveMentorWithRetry(mentor);

        return {
          success: true,
          quiz: parsedQuiz,
          metadata: {
            difficulty,
            questionCount,
            concepts,
            createdAt: new Date()
          }
        };
      } else {
        throw new Error('Failed to generate quiz');
      }
    } catch (error) {
      throw new Error(`Failed to generate practice quiz: ${error.message}`);
    }
  }

  /**
   * Analyze learning progress and provide insights
   */
  async analyzeProgress(mentorId) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      const analytics = mentor.learningAnalytics;
      const progress = mentor.progressTracking;

      const insights = {
        overallProgress: mentor.overallProgress,
        learningStreak: analytics.learningStreak,
        questionsAsked: analytics.questionsAsked,
        conceptsExplored: analytics.conceptsExplored,
        strengths: progress.strongAreas,
        improvements: progress.weakAreas,
        recommendations: progress.recommendedActions,
        nextMilestones: progress.nextMilestones,
        weeklyGoals: {
          current: analytics.weeklyProgress,
          target: analytics.weeklyGoals,
          completion: {
            questions: Math.round((analytics.weeklyProgress.questionsAsked / analytics.weeklyGoals.questionsToAsk) * 100),
            concepts: Math.round((analytics.weeklyProgress.conceptsLearned / analytics.weeklyGoals.conceptsToLearn) * 100),
            quizzes: Math.round((analytics.weeklyProgress.quizzesCompleted / analytics.weeklyGoals.practiceQuizzes) * 100)
          }
        }
      };

      return { success: true, insights };
    } catch (error) {
      throw new Error(`Failed to analyze progress: ${error.message}`);
    }
  }

  /**
   * Get smart suggestions based on learning context
   */
  async getSmartSuggestions(mentorId, count = 6) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      if (!mentor.smartSuggestions.enabled) {
        return { success: true, suggestions: [] };
      }

      const context = await this.buildConversationContext(mentor);
      const suggestions = [];

      // Context-based suggestions
      if (context.module) {
        suggestions.push({
          type: 'concept-review',
          title: `Review key concepts in ${context.module}`,
          action: 'review-concepts',
          priority: 'high'
        });
      }

      // Progress-based suggestions
      if (mentor.learningAnalytics?.conceptsStruggling?.length > 0) {
        const concept = mentor.learningAnalytics.conceptsStruggling[0];
        suggestions.push({
          type: 'doubt-resolution',
          title: `Get help with ${concept}`,
          action: 'explain-concept',
          priority: 'high',
          concept
        });
      }

      // Practice suggestions
      if ((mentor.learningAnalytics?.quizzesGenerated || 0) === 0) {
        suggestions.push({
          type: 'practice-questions',
          title: 'Generate your first practice quiz',
          action: 'create-quiz',
          priority: 'medium'
        });
      }

      // Study plan suggestions
      if ((mentor.learningAnalytics?.studyPlansCreated || 0) === 0) {
        suggestions.push({
          type: 'study-tips',
          title: 'Create a personalized study plan',
          action: 'create-study-plan',
          priority: 'medium'
        });
      }

      // Motivational suggestions
      if ((mentor.learningAnalytics?.learningStreak || 0) > 3) {
        suggestions.push({
          type: 'motivation',
          title: `Great job! You're on a ${mentor.learningAnalytics.learningStreak}-day streak!`,
          action: 'view-progress',
          priority: 'low'
        });
      }

      // Generic helpful suggestions
      suggestions.push(
        {
          type: 'related-topics',
          title: 'Explore related topics',
          action: 'show-related',
          priority: 'low'
        },
        {
          type: 'progress-analysis',
          title: 'View your learning analytics',
          action: 'analyze-progress',
          priority: 'low'
        }
      );

      return {
        success: true,
        suggestions: suggestions.slice(0, count)
      };
    } catch (error) {
      throw new Error(`Failed to get smart suggestions: ${error.message}`);
    }
  }

  /**
   * Update mentor settings
   */
  async updateMentorSettings(mentorId, settings) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      // Update personality settings
      if (settings.personality) {
        Object.assign(mentor.personality, settings.personality);
      }

      // Update learning preferences
      if (settings.learningPreferences) {
        Object.assign(mentor.learningAnalytics, settings.learningPreferences);
      }

      // Update notifications
      if (settings.notifications) {
        Object.assign(mentor.settings.notifications, settings.notifications);
      }

      // Update AI model preferences
      if (settings.aiModel) {
        Object.assign(mentor.settings.aiModel, settings.aiModel);
      }

      // Update smart suggestions
      if (settings.smartSuggestions) {
        Object.assign(mentor.smartSuggestions, settings.smartSuggestions);
      }

      await mentor.save();

      return { success: true, message: 'Settings updated successfully' };
    } catch (error) {
      throw new Error(`Failed to update mentor settings: ${error.message}`);
    }
  }

  /**
   * End mentor session
   */
  async endSession(mentorId) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');

      mentor.endSession();
      await mentor.save();

      return { success: true, message: 'Session ended successfully' };
    } catch (error) {
      throw new Error(`Failed to end session: ${error.message}`);
    }
  }

  /**
   * Save mentor with retry logic for MongoDB version conflicts
   */
  async saveMentorWithRetry(mentor, attempt = 1) {
    try {
      console.log(`💾 Saving AI Mentor (attempt ${attempt}/${this.maxRetries})`);
      await mentor.save();
      console.log('✅ AI Mentor saved successfully');
    } catch (error) {
      console.error(`❌ Save attempt ${attempt} failed:`, error.message);
      
      // Check if it's a version conflict error
      const isVersionConflict = error.message.includes('No matching document found') ||
                               error.message.includes('VersionError') ||
                               error.code === 16755 ||
                               error.name === 'VersionError';
      
      if (isVersionConflict && attempt < this.maxRetries) {
        console.log(`🔄 Version conflict detected, retrying in ${this.retryDelay * attempt}ms...`);
        
        // Wait before retry with exponential backoff
        await new Promise(resolve => setTimeout(resolve, this.retryDelay * attempt));
        
        // Refresh the document from database to get latest version
        const freshMentor = await AIMentor.findById(mentor._id);
        if (freshMentor) {
          // Copy over the changes from the conflicted document
          this.mergeChanges(freshMentor, mentor);
          return this.saveMentorWithRetry(freshMentor, attempt + 1);
        } else {
          throw new Error('AI Mentor document not found during retry');
        }
      } else if (attempt >= this.maxRetries) {
        console.error(`❌ Failed to save AI Mentor after ${this.maxRetries} attempts`);
        throw new Error(`Failed to save AI Mentor after ${this.maxRetries} retry attempts: ${error.message}`);
      } else {
        // Non-version conflict error, rethrow immediately
        throw error;
      }
    }
  }
  
  /**
   * Merge changes from conflicted document to fresh document
   */
  mergeChanges(freshDoc, conflictedDoc) {
    try {
      // Merge conversation history (append new messages)
      if (conflictedDoc.recentConversations && conflictedDoc.recentConversations.length > 0) {
        const freshMessageIds = new Set((freshDoc.recentConversations || []).map(m => m.id));
        const newMessages = conflictedDoc.recentConversations.filter(m => !freshMessageIds.has(m.id));
        freshDoc.recentConversations = [...(freshDoc.recentConversations || []), ...newMessages];
      }
      
      // Merge learning analytics (use latest values)
      if (conflictedDoc.learningAnalytics) {
        if (!freshDoc.learningAnalytics) {
          freshDoc.learningAnalytics = {};
        }
        Object.assign(freshDoc.learningAnalytics, conflictedDoc.learningAnalytics);
      }
      
      // Merge context updates
      if (conflictedDoc.context) {
        if (!freshDoc.context) {
          freshDoc.context = {};
        }
        Object.assign(freshDoc.context, conflictedDoc.context);
      }
      
      // Merge metrics
      if (conflictedDoc.metrics) {
        if (!freshDoc.metrics) {
          freshDoc.metrics = {};
        }
        Object.assign(freshDoc.metrics, conflictedDoc.metrics);
      }
      
      // Update session information
      if (conflictedDoc.activeSessionId) {
        freshDoc.activeSessionId = conflictedDoc.activeSessionId;
      }
      
      // Update last activity
      if (conflictedDoc.lastActivity) {
        freshDoc.lastActivity = conflictedDoc.lastActivity;
      }
      
      console.log('✅ Successfully merged conflicted changes');
    } catch (error) {
      console.error('❌ Error merging changes:', error.message);
      throw new Error(`Failed to merge document changes: ${error.message}`);
    }
  }
  
  /**
   * Parse quiz JSON from AI response with enhanced error recovery
   */
  parseQuizJSON(responseText) {
    try {
      console.log('📝 Attempting to parse quiz JSON...');
      
      if (!responseText || typeof responseText !== 'string') {
        console.log('Invalid response text provided');
        return null;
      }
      
      // Clean up the response text
      let cleanText = responseText.trim();
      
      // Remove markdown code blocks if present
      cleanText = cleanText.replace(/```json\s*/gi, '').replace(/```\s*/g, '').replace(/`/g, '');
      
      // Remove any leading/trailing text that's not JSON
      const jsonStart = cleanText.indexOf('{');
      const jsonEnd = cleanText.lastIndexOf('}');
      
      if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd >= jsonStart) {
        let jsonStr = cleanText.substring(jsonStart, jsonEnd + 1);
        
        // Try multiple parsing strategies
        const parsedQuiz = this.attemptJSONParsing(jsonStr);
        if (parsedQuiz) {
          console.log('✅ Successfully parsed quiz JSON');
          return parsedQuiz;
        }
      }
      
      // If no JSON brackets found, try parsing the entire text
      const fallbackResult = this.attemptJSONParsing(cleanText);
      if (fallbackResult) {
        console.log('✅ Successfully parsed quiz JSON (fallback)');
        return fallbackResult;
      }
      
      // Last resort: try to extract quiz data using pattern matching
      const extractedQuiz = this.extractQuizFromMalformedJSON(cleanText);
      if (extractedQuiz && extractedQuiz.questions && extractedQuiz.questions.length > 0) {
        console.log('✅ Successfully extracted quiz from malformed JSON');
        return extractedQuiz;
      }
      
      console.log('❌ No valid JSON or extractable quiz data found');
      return null;
    } catch (error) {
      console.error('❌ Failed to parse quiz JSON:', error.message);
      console.log('Raw response preview:', responseText.substring(0, 500));
      return null;
    }
  }

  /**
   * Attempt JSON parsing with multiple strategies and error recovery
   */
  attemptJSONParsing(jsonStr) {
    const strategies = [
      // Strategy 1: Direct parsing
      () => JSON.parse(jsonStr),
      
      // Strategy 2: Fix common JSON issues
      () => {
        let fixed = jsonStr
          // Fix unescaped quotes in strings
          .replace(/(["'])([^"']*?)([^\\])(["'])/g, (match, quote1, content, lastChar, quote2) => {
            if (quote1 === quote2) {
              // Escape internal quotes
              const escapedContent = content.replace(/"/g, '\\"').replace(/'/g, "\\'")
              return quote1 + escapedContent + lastChar + quote2;
            }
            return match;
          })
          // Fix trailing commas
          .replace(/,\s*([}\]])/g, '$1')
          // Fix missing commas between array/object elements
          .replace(/}\s*{/g, '},{')
          .replace(/]\s*\[/g, '],[')
          // Fix unquoted keys
          .replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":')
          // Remove any non-JSON content after the closing brace
          .replace(/}[^}]*$/, '}');
        
        return JSON.parse(fixed);
      },
      
      // Strategy 3: Extract and rebuild JSON structure
      () => {
        return this.extractQuizFromMalformedJSON(jsonStr);
      },
      
      // Strategy 4: Parse as JavaScript object (more permissive)
      () => {
        // This is more dangerous but can handle some JS object syntax
        const sanitized = jsonStr
          .replace(/\\n/g, '\n')
          .replace(/\\t/g, '\t')
          .replace(/\\r/g, '\r');
        
        // Only try this if it looks safe (no function calls or dangerous patterns)
        if (!/\b(eval|function|require|import|export|class)\b/i.test(sanitized)) {
          return Function('"use strict"; return (' + sanitized + ')')();
        }
        throw new Error('Unsafe JavaScript syntax detected');
      }
    ];
    
    for (let i = 0; i < strategies.length; i++) {
      try {
        console.log(`Trying parsing strategy ${i + 1}...`);
        const result = strategies[i]();
        if (result && typeof result === 'object') {
          console.log(`✅ Strategy ${i + 1} succeeded`);
          return result;
        }
      } catch (error) {
        console.log(`❌ Strategy ${i + 1} failed:`, error.message.substring(0, 100));
        continue;
      }
    }
    
    return null;
  }

  /**
   * Extract quiz structure from malformed JSON by pattern matching
   */
  extractQuizFromMalformedJSON(jsonStr) {
    console.log('🔧 Attempting to extract quiz from malformed JSON...');
    
    try {
      const quiz = {
        quizId: `quiz_${Date.now()}_extracted`,
        title: 'Practice Quiz',
        difficulty: 'medium',
        questions: [],
        totalQuestions: 0,
        estimatedTime: 10
      };
      
      // Extract basic quiz properties
      const titleMatch = jsonStr.match(/["']title["']\s*:\s*["']([^"']+)["']/i);
      if (titleMatch) quiz.title = titleMatch[1];
      
      const difficultyMatch = jsonStr.match(/["']difficulty["']\s*:\s*["']([^"']+)["']/i);
      if (difficultyMatch) quiz.difficulty = difficultyMatch[1];
      
      // Extract questions using improved regex patterns that handle nested structures
      const questionMatches = this.extractQuestionBlocks(jsonStr);
      
      let questionId = 1;
      for (const questionBlock of questionMatches) {
        
        try {
          // Try to extract question components
          const questionText = this.extractValue(questionBlock, 'question');
          const correctAnswer = this.extractValue(questionBlock, 'correctAnswer');
          const explanation = this.extractValue(questionBlock, 'explanation');
          const concept = this.extractValue(questionBlock, 'concept');
          
          // Extract options array
          const options = this.extractOptions(questionBlock);
          
          if (questionText && options.length >= 2) {
            quiz.questions.push({
              id: questionId++,
              question: questionText,
              options: options,
              correctAnswer: correctAnswer || options[0]?.id || 'A',
              explanation: explanation || 'No explanation provided',
              concept: concept || 'General'
            });
          }
        } catch (error) {
          console.log('Failed to extract question:', error.message);
          continue;
        }
      }
      
      quiz.totalQuestions = quiz.questions.length;
      quiz.estimatedTime = quiz.questions.length * 2;
      
      if (quiz.questions.length > 0) {
        console.log(`✅ Extracted ${quiz.questions.length} questions from malformed JSON`);
        return quiz;
      }
    } catch (error) {
      console.error('Failed to extract quiz from malformed JSON:', error);
    }
    
    return null;
  }

  /**
   * Extract question blocks from malformed JSON using improved patterns
   */
  extractQuestionBlocks(jsonStr) {
    const questionBlocks = [];
    
    // Strategy 1: Try to find complete question objects with balanced braces
    let position = 0;
    while (position < jsonStr.length) {
      const questionStart = jsonStr.indexOf('"question"', position);
      if (questionStart === -1) break;
      
      // Find the opening brace before 'question'
      let braceStart = questionStart;
      while (braceStart > 0 && jsonStr[braceStart] !== '{') {
        braceStart--;
      }
      
      if (braceStart === 0) {
        position = questionStart + 1;
        continue;
      }
      
      // Find the matching closing brace
      let braceCount = 1;
      let braceEnd = braceStart + 1;
      
      while (braceEnd < jsonStr.length && braceCount > 0) {
        if (jsonStr[braceEnd] === '{') {
          braceCount++;
        } else if (jsonStr[braceEnd] === '}') {
          braceCount--;
        }
        braceEnd++;
      }
      
      if (braceCount === 0) {
        const questionBlock = jsonStr.substring(braceStart, braceEnd);
        // Verify this block actually contains question components
        if (questionBlock.includes('"question"') && 
            (questionBlock.includes('"options"') || questionBlock.includes('"correctAnswer"'))) {
          questionBlocks.push(questionBlock);
        }
      }
      
      position = braceEnd || questionStart + 1;
    }
    
    // Strategy 2: Fallback to simpler regex if no complete blocks found
    if (questionBlocks.length === 0) {
      const simpleMatches = [...jsonStr.matchAll(/\{[^{}]*["']question["'][^{}]*\}/gi)];
      return simpleMatches.map(match => match[0]);
    }
    
    return questionBlocks;
  }

  /**
   * Extract a string value from JSON block
   */
  extractValue(block, key) {
    // Try different quote patterns and handle escaped characters
    const patterns = [
      new RegExp(`["']${key}["']\\s*:\\s*["']([^"']+)["']`, 'i'),
      new RegExp(`["']${key}["']\\s*:\\s*["']([^"'\\\\]*(\\\\.[^"'\\\\]*)*)["']`, 'i'),
      new RegExp(`${key}\\s*:\\s*["']([^"']+)["']`, 'i')
    ];
    
    for (const pattern of patterns) {
      const match = block.match(pattern);
      if (match && match[1]) {
        return match[1].trim().replace(/\\'/g, "'").replace(/\\"/g, '"');
      }
    }
    
    return null;
  }

  /**
   * Extract options array from question block
   */
  extractOptions(block) {
    const options = [];
    
    // Try to find options array
    const optionsMatch = block.match(/["']options["']\s*:\s*\[([^\]]+)\]/i);
    if (optionsMatch) {
      const optionsStr = optionsMatch[1];
      
      // Extract individual options
      const optionMatches = [...optionsStr.matchAll(/\{[^{}]*\}/g)];
      
      let optionId = 'A';
      for (const optionMatch of optionMatches) {
        const optionBlock = optionMatch[0];
        const text = this.extractValue(optionBlock, 'text');
        const id = this.extractValue(optionBlock, 'id') || optionId;
        
        if (text) {
          options.push({ id, text });
          optionId = String.fromCharCode(optionId.charCodeAt(0) + 1);
        }
      }
    }
    
    // If no options found, create default ones
    if (options.length === 0) {
      options.push(
        { id: 'A', text: 'Option A' },
        { id: 'B', text: 'Option B' },
        { id: 'C', text: 'Option C' },
        { id: 'D', text: 'Option D' }
      );
    }
    
    return options;
  }
  
  /**
   * Validate quiz structure
   */
  validateQuizStructure(quiz) {
    if (!quiz || typeof quiz !== 'object') return false;
    if (!quiz.questions || !Array.isArray(quiz.questions)) return false;
    if (quiz.questions.length === 0) return false;
    
    // Validate each question
    for (const question of quiz.questions) {
      if (!question.question || !question.options || !Array.isArray(question.options)) {
        return false;
      }
      if (question.options.length !== 4) return false;
      if (!question.correctAnswer) return false;
      
      // Validate options format
      const expectedIds = ['A', 'B', 'C', 'D'];
      for (let i = 0; i < question.options.length; i++) {
        const option = question.options[i];
        if (!option.id || !option.text) return false;
        if (!expectedIds.includes(option.id)) return false;
      }
    }
    
    return true;
  }
  
  /**
   * Create fallback quiz structure when AI response parsing fails
   */
  createFallbackQuiz(difficulty, questionCount, concepts, rawResponse) {
    const fallbackQuestions = [];
    
    for (let i = 1; i <= questionCount; i++) {
      fallbackQuestions.push({
        id: i,
        question: `Question ${i}: This is a practice question about ${concepts[0] || 'the topic'}.`,
        options: [
          { id: 'A', text: 'Option A' },
          { id: 'B', text: 'Option B' },
          { id: 'C', text: 'Option C' },
          { id: 'D', text: 'Option D' }
        ],
        correctAnswer: 'A',
        explanation: 'This is a fallback explanation. The AI response could not be parsed properly.',
        concept: concepts[0] || 'General'
      });
    }
    
    return {
      quizId: `quiz_${Date.now()}_fallback`,
      title: 'Practice Quiz',
      difficulty: difficulty,
      questions: fallbackQuestions,
      totalQuestions: questionCount,
      estimatedTime: questionCount * 2,
      fallback: true,
      originalResponse: rawResponse
    };
  }
  
  /**
   * Get user's chat history across all mentors
   */
  async getUserChatHistory(userId, options = {}) {
    try {
      const {
        limit = 50,
        offset = 0,
        includeMessages = false,
        sortBy = 'lastActivity',
        sortOrder = 'desc'
      } = options;

      // Find all mentors for the user
      const mentors = await AIMentor.find({ userId })
        .populate('topicId', 'title')
        .populate('moduleId', 'title')
        .sort({ lastActivity: -1 })
        .limit(limit)
        .skip(offset);

      const conversations = [];
      
      for (const mentor of mentors) {
        if (mentor.recentConversations && mentor.recentConversations.length > 0) {
          const lastMessage = mentor.recentConversations[mentor.recentConversations.length - 1];
          
          // Calculate stats for this conversation
          const messageCount = mentor.recentConversations.length;
          const hasQuiz = mentor.recentConversations.some(msg => msg.messageType === 'quiz');
          const hasStudyPlan = mentor.recentConversations.some(msg => msg.messageType === 'study-plan');
          
          // Calculate quiz score from quiz results
          let quizScore = null;
          const quizResults = mentor.recentConversations.filter(msg => 
            msg.metadata && msg.metadata.isQuizResult
          );
          if (quizResults.length > 0) {
            const scores = quizResults.map(result => 
              result.metadata.quizResults ? result.metadata.quizResults.score : 0
            ).filter(score => score > 0);
            if (scores.length > 0) {
              quizScore = Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
            }
          }
          
          // Estimate duration based on conversation length and timestamps
          let duration = 15; // default 15 minutes
          if (mentor.recentConversations.length >= 2) {
            const firstMsg = mentor.recentConversations[0];
            const lastMsg = mentor.recentConversations[mentor.recentConversations.length - 1];
            if (firstMsg.timestamp && lastMsg.timestamp) {
              duration = Math.max(15, Math.round(
                (new Date(lastMsg.timestamp) - new Date(firstMsg.timestamp)) / (1000 * 60)
              ));
            }
          }
          
          const conversationData = {
            id: mentor._id.toString(),
            mentorId: mentor._id,
            topicId: mentor.topicId?._id,
            moduleId: mentor.moduleId?._id,
            topicTitle: mentor.topicId?.title || mentor.context?.currentTopic || 'Unknown Topic',
            moduleTitle: mentor.moduleId?.title || mentor.context?.currentModule || 'General Discussion',
            lastMessage: lastMessage.content || 'No messages yet',
            lastActivity: mentor.lastActivity || mentor.updatedAt,
            messageCount,
            hasQuiz,
            hasStudyPlan,
            quizScore,
            duration,
            type: this.getConversationType(hasQuiz, hasStudyPlan, messageCount),
            messages: includeMessages ? mentor.recentConversations : undefined
          };
          
          conversations.push(conversationData);
        }
      }
      
      // Sort conversations
      conversations.sort((a, b) => {
        if (sortBy === 'lastActivity') {
          return sortOrder === 'desc' 
            ? new Date(b.lastActivity) - new Date(a.lastActivity)
            : new Date(a.lastActivity) - new Date(b.lastActivity);
        } else if (sortBy === 'messageCount') {
          return sortOrder === 'desc' 
            ? b.messageCount - a.messageCount
            : a.messageCount - b.messageCount;
        }
        return 0;
      });
      
      return {
        success: true,
        data: {
          conversations,
          total: conversations.length,
          hasMore: mentors.length === limit
        }
      };
    } catch (error) {
      console.error('Error getting user chat history:', error);
      return {
        success: false,
        error: `Failed to get chat history: ${error.message}`
      };
    }
  }
  
  /**
   * Determine conversation type based on content
   */
  getConversationType(hasQuiz, hasStudyPlan, messageCount) {
    if (hasQuiz && hasStudyPlan) {
      return 'comprehensive';
    } else if (hasQuiz) {
      return 'practice';
    } else if (hasStudyPlan) {
      return 'learning';
    } else {
      return messageCount > 10 ? 'learning' : 'general';
    }
  }
  
  /**
   * Enhanced method to save quiz results with full context
   */
  async saveQuizResults(mentorId, quizResults) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');
      
      // Add detailed quiz results message
      const resultsMessage = {
        id: Date.now().toString(),
        role: 'mentor',
        content: `🎉 Quiz completed! Score: ${quizResults.score}% (${quizResults.correctAnswers}/${quizResults.totalQuestions})`,
        timestamp: new Date(),
        messageType: 'quiz-result',
        metadata: {
          isQuizResult: true,
          quizResults: {
            ...quizResults,
            completedAt: new Date(),
            quizId: quizResults.quizId || `quiz_${Date.now()}`
          }
        }
      };
      
      mentor.recentConversations.push(resultsMessage);
      
      // Update analytics
      if (mentor.learningAnalytics) {
        mentor.learningAnalytics.quizzesCompleted = (mentor.learningAnalytics.quizzesCompleted || 0) + 1;
        mentor.learningAnalytics.weeklyProgress = mentor.learningAnalytics.weeklyProgress || {};
        mentor.learningAnalytics.weeklyProgress.quizzesCompleted = 
          (mentor.learningAnalytics.weeklyProgress.quizzesCompleted || 0) + 1;
        
        // Track quiz performance
        if (!mentor.learningAnalytics.quizPerformance) {
          mentor.learningAnalytics.quizPerformance = [];
        }
        mentor.learningAnalytics.quizPerformance.push({
          score: quizResults.score,
          completedAt: new Date(),
          quizId: quizResults.quizId
        });
        
        // Keep only last 10 quiz performances
        if (mentor.learningAnalytics.quizPerformance.length > 10) {
          mentor.learningAnalytics.quizPerformance = 
            mentor.learningAnalytics.quizPerformance.slice(-10);
        }
      }
      
      await this.saveMentorWithRetry(mentor);
      
      return {
        success: true,
        message: 'Quiz results saved successfully'
      };
    } catch (error) {
      console.error('Error saving quiz results:', error);
      return {
        success: false,
        error: `Failed to save quiz results: ${error.message}`
      };
    }
  }
  
  /**
   * Enhanced method to save study plan completion
   */
  async saveStudyPlanProgress(mentorId, progressData) {
    try {
      const mentor = await AIMentor.findById(mentorId);
      if (!mentor) throw new Error('Mentor not found');
      
      // Add study plan progress message
      const progressMessage = {
        id: Date.now().toString(),
        role: 'mentor',
        content: `📚 Study plan progress: ${progressData.completedSteps}/${progressData.totalSteps} steps completed (${progressData.completionPercentage}%)`,
        timestamp: new Date(),
        messageType: 'study-plan-progress',
        metadata: {
          isStudyPlanProgress: true,
          studyPlanProgress: {
            ...progressData,
            updatedAt: new Date()
          }
        }
      };
      
      mentor.recentConversations.push(progressMessage);
      
      // Update analytics
      if (mentor.learningAnalytics) {
        if (progressData.completionPercentage === 100) {
          mentor.learningAnalytics.studyPlansCompleted = 
            (mentor.learningAnalytics.studyPlansCompleted || 0) + 1;
        }
        
        // Track study plan progress
        if (!mentor.learningAnalytics.studyPlanProgress) {
          mentor.learningAnalytics.studyPlanProgress = [];
        }
        
        // Update or add progress entry
        const existingIndex = mentor.learningAnalytics.studyPlanProgress.findIndex(
          p => p.planId === progressData.planId
        );
        
        if (existingIndex >= 0) {
          mentor.learningAnalytics.studyPlanProgress[existingIndex] = {
            ...mentor.learningAnalytics.studyPlanProgress[existingIndex],
            ...progressData,
            updatedAt: new Date()
          };
        } else {
          mentor.learningAnalytics.studyPlanProgress.push({
            ...progressData,
            updatedAt: new Date()
          });
        }
      }
      
      await this.saveMentorWithRetry(mentor);
      
      return {
        success: true,
        message: 'Study plan progress saved successfully'
      };
    } catch (error) {
      console.error('Error saving study plan progress:', error);
      return {
        success: false,
        error: `Failed to save study plan progress: ${error.message}`
      };
    }
  }
  
  /**
   * Detect question type for fallback responses
   */
  detectQuestionType(question) {
    const questionLower = question.toLowerCase();
    
    if (questionLower.includes('quiz') || questionLower.includes('test') || questionLower.includes('questions')) {
      return 'quiz';
    }
    if (questionLower.includes('explain') || questionLower.includes('what is') || questionLower.includes('define')) {
      return 'explanation';
    }
    if (questionLower.includes('code') || questionLower.includes('program') || questionLower.includes('syntax')) {
      return 'code';
    }
    if (questionLower.includes('study plan') || questionLower.includes('learn') || questionLower.includes('schedule')) {
      return 'study-plan';
    }
    if (questionLower.includes('help') || questionLower.includes('stuck') || questionLower.includes('confused')) {
      return 'help';
    }
    
    return 'general';
  }

  /**
   * Generate fallback content based on question type
   */
  generateFallbackContent(questionType, userQuestion) {
    const fallbackResponses = {
      quiz: "I'd love to create a quiz for you! However, I'm having some technical difficulties right now. Please try clicking the Quiz button below the input field, or try asking again in a moment.",
      explanation: "I understand you're looking for an explanation. While I'm experiencing some connectivity issues, I encourage you to break down your question into smaller parts. What specific aspect would you like me to focus on?",
      code: "I see you need help with code! Even though I'm having some technical difficulties, I can suggest breaking down your code problem: What specific error or concept are you struggling with?",
      'study-plan': "Creating a personalized study plan is one of my favorite tasks! I'm currently having some technical issues, but I'd suggest starting with identifying your main learning goals. What specific topics do you want to master?",
      help: "I'm here to help! Although I'm experiencing some technical difficulties right now, don't worry - we can work through this together. Could you be more specific about what you're struggling with?",
      general: "I apologize, but I'm experiencing some technical difficulties right now. Please try rephrasing your question or try again in a moment. I'm here to help with your learning journey!"
    };

    return fallbackResponses[questionType] || fallbackResponses.general;
  }

  /**
   * Generate fallback suggestions based on question type
   */
  generateFallbackSuggestions(questionType) {
    const fallbackSuggestions = {
      quiz: [
        "Try clicking the Quiz button below",
        "Ask for specific topic explanations",
        "Request practice questions",
        "Check your internet connection"
      ],
      explanation: [
        "Break your question into smaller parts",
        "Ask about specific concepts",
        "Request examples or analogies",
        "Try rephrasing your question"
      ],
      code: [
        "Share the specific error message",
        "Ask about particular syntax",
        "Break down the code step by step",
        "Try asking about concepts first"
      ],
      'study-plan': [
        "List your learning goals",
        "Specify your time availability",
        "Mention your current skill level",
        "Try again in a few moments"
      ],
      help: [
        "Be more specific about the problem",
        "Ask about one concept at a time",
        "Try using simpler terms",
        "Check if your question is clear"
      ],
      general: [
        "Try rephrasing your question",
        "Be more specific",
        "Check your internet connection",
        "Try again in a moment"
      ]
    };

    return fallbackSuggestions[questionType] || fallbackSuggestions.general;
  }

  /**
   * Parse study plan JSON from AI response
   */
  parseStudyPlanJSON(responseText) {
    try {
      // Clean up the response text
      let cleanText = responseText.trim();
      
      // Remove markdown code blocks if present
      cleanText = cleanText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
      
      // Try to find JSON object in the text
      const jsonStart = cleanText.indexOf('{');
      const jsonEnd = cleanText.lastIndexOf('}');
      
      if (jsonStart !== -1 && jsonEnd !== -1) {
        const jsonStr = cleanText.substring(jsonStart, jsonEnd + 1);
        return JSON.parse(jsonStr);
      }
      
      // If no JSON brackets found, try parsing the entire text
      return JSON.parse(cleanText);
    } catch (error) {
      throw new Error(`Failed to parse study plan JSON: ${error.message}`);
    }
  }
  
  /**
   * Validate study plan structure
   */
  validateStudyPlanStructure(studyPlan) {
    if (!studyPlan || typeof studyPlan !== 'object') return false;
    
    // Required fields
    if (!studyPlan.title || !studyPlan.description) return false;
    if (!studyPlan.steps || !Array.isArray(studyPlan.steps)) return false;
    if (studyPlan.steps.length === 0) return false;
    
    // Validate each step
    for (const step of studyPlan.steps) {
      if (!step.title || !step.description || !step.type || !step.duration) {
        return false;
      }
      if (!step.id || typeof step.id !== 'number') return false;
      
      // Validate step type
      const validTypes = ['study', 'practice', 'review', 'assessment', 'milestone'];
      if (!validTypes.includes(step.type)) return false;
    }
    
    // Validate other required arrays
    if (!studyPlan.learningObjectives || !Array.isArray(studyPlan.learningObjectives)) return false;
    if (!studyPlan.weeklyGoals || !Array.isArray(studyPlan.weeklyGoals)) return false;
    if (!studyPlan.milestones || !Array.isArray(studyPlan.milestones)) return false;
    
    return true;
  }
  
  /**
   * Create fallback study plan structure when AI response parsing fails
   */
  createFallbackStudyPlan(context, preferences, rawResponse) {
    const duration = preferences.duration || '2 weeks';
    const difficulty = preferences.difficulty || 'intermediate';
    const dailyTimeCommitment = preferences.dailyTimeCommitment || '30-45 minutes';
    
    const fallbackSteps = [
      {
        id: 1,
        title: "Foundation Review",
        description: `Review the fundamental concepts of ${context.topic || 'the subject'}`,
        type: "study",
        duration: "45 minutes",
        difficulty: "easy",
        day: 1,
        week: 1,
        resources: [
          "Read course materials and textbooks",
          "Watch introductory videos"
        ],
        activities: [
          "Take notes on key concepts",
          "Create concept maps"
        ],
        learningOutcomes: [
          `You will understand the basic principles of ${context.topic || 'the subject'}`,
          "You will identify key terminology"
        ],
        assessmentCriteria: "Can explain basic concepts in your own words",
        nextStepPrereq: true
      },
      {
        id: 2,
        title: "Concept Deep Dive",
        description: "Explore advanced concepts and their applications",
        type: "study",
        duration: "60 minutes",
        difficulty: difficulty,
        day: 3,
        week: 1,
        resources: [
          "Advanced reading materials",
          "Research papers or case studies"
        ],
        activities: [
          "Analyze complex examples",
          "Compare different approaches"
        ],
        learningOutcomes: [
          "You will apply concepts to real-world scenarios",
          "You will understand advanced applications"
        ],
        assessmentCriteria: "Can solve intermediate-level problems",
        nextStepPrereq: true
      },
      {
        id: 3,
        title: "Practice Session",
        description: "Apply your knowledge through hands-on practice",
        type: "practice",
        duration: "45 minutes",
        difficulty: difficulty,
        day: 5,
        week: 1,
        resources: [
          "Practice exercises",
          "Online tutorials"
        ],
        activities: [
          "Complete practice problems",
          "Work on mini-projects"
        ],
        learningOutcomes: [
          "You will gain practical experience",
          "You will build confidence in application"
        ],
        assessmentCriteria: "Successfully complete practice exercises",
        nextStepPrereq: true
      },
      {
        id: 4,
        title: "Knowledge Assessment",
        description: "Test your understanding with quizzes and assessments",
        type: "assessment",
        duration: "30 minutes",
        difficulty: difficulty,
        day: 7,
        week: 1,
        resources: [
          "Practice quizzes",
          "Self-assessment tools"
        ],
        activities: [
          "Take practice quiz",
          "Review incorrect answers"
        ],
        learningOutcomes: [
          "You will identify knowledge gaps",
          "You will measure your progress"
        ],
        assessmentCriteria: "Score 70% or higher on assessment",
        nextStepPrereq: false
      }
    ];
    
    return {
      studyPlanId: `plan_${Date.now()}_fallback`,
      title: `Personalized Study Plan: ${context.topic || 'Learning Journey'}`,
      description: "A comprehensive learning plan tailored to your needs (fallback version)",
      topic: context.topic || "General Learning",
      module: context.module || "General",
      difficulty: difficulty,
      estimatedDuration: duration,
      dailyTimeCommitment: dailyTimeCommitment,
      totalSteps: fallbackSteps.length,
      learningObjectives: [
        `Master the fundamentals of ${context.topic || 'the subject'}`,
        "Apply knowledge to practical scenarios",
        "Build confidence through regular practice"
      ],
      prerequisites: [
        "Basic understanding of related concepts",
        "Access to learning materials"
      ],
      steps: fallbackSteps,
      milestones: [
        {
          id: 1,
          title: "Foundation Mastery",
          description: "Successfully complete foundation review and concept deep dive",
          targetWeek: 1,
          assessmentMethod: "Self-assessment and practice problems",
          successCriteria: "Can explain key concepts and solve basic problems"
        }
      ],
      weeklyGoals: [
        {
          week: 1,
          theme: "Foundation and Practice",
          goals: ["Complete foundation review", "Master key concepts", "Practice application"],
          focusConcepts: context.keyTerms || ["Key concepts", "Core principles"],
          practiceActivities: ["Practice problems", "Hands-on exercises"],
          expectedOutcomes: ["Strong foundation", "Practical skills", "Assessment readiness"]
        }
      ],
      reviewSchedule: {
        daily: "Quick review of previous day's concepts (10 mins)",
        weekly: "Comprehensive review of week's learning (45 mins)",
        biweekly: "Major review and practice assessment (90 mins)"
      },
      resources: {
        textbooks: ["Recommended course materials"],
        onlineResources: ["Educational websites and tutorials"],
        practiceTools: ["Online practice platforms"],
        communities: ["Study groups and forums"]
      },
      tips: [
        "Set aside dedicated study time each day",
        "Take breaks to avoid burnout",
        "Practice active learning techniques",
        "Review regularly to reinforce learning"
      ],
      adaptations: {
        learningStyle: `This plan can be adapted for ${context.userProfile?.learningStyle || 'different'} learners`,
        difficulty: "Adjust pace and complexity based on your comfort level",
        timeConstraints: "Modify daily time commitment as needed"
      },
      createdAt: new Date().toISOString(),
      estimatedCompletionDate: new Date(Date.now() + (14 * 24 * 60 * 60 * 1000)).toISOString(),
      fallback: true,
      originalResponse: rawResponse
    };
  }

  /**
   * Helper method to detect if content looks like quiz JSON
   */
  looksLikeQuizJSON(content) {
    if (typeof content !== 'string') return false;
    
    const contentLower = content.toLowerCase();
    
    // Must have JSON structure indicators
    const hasJsonBrackets = content.includes('{') && content.includes('}');
    if (!hasJsonBrackets) return false;
    
    // Must have quiz-specific fields
    const hasQuizFields = contentLower.includes('"questions"') && 
                          (contentLower.includes('"options"') || contentLower.includes('"correctanswer"'));
    
    // Should not be a simple greeting or explanation
    const isSimpleText = content.length < 100 && !contentLower.includes('questions');
    
    return hasQuizFields && !isSimpleText;
  }

  /**
   * Helper method to calculate days between dates
   */
  daysBetween(date1, date2) {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.round(Math.abs((date1 - date2) / oneDay));
  }

  /**
   * Save mentor with retry logic for handling MongoDB validation errors
   */
  async saveMentorWithRetry(mentor, retryCount = 0) {
    try {
      // Sanitize any enum values before saving
      this.sanitizeMentorData(mentor);
      
      await mentor.save();
      return mentor;
    } catch (error) {
      console.error(`Save attempt ${retryCount + 1} failed:`, error.message);
      
      // Handle validation errors
      if (error.name === 'ValidationError' && retryCount < this.maxRetries) {
        console.log('Attempting to fix validation errors and retry...');
        
        // Fix common validation issues
        this.fixValidationErrors(mentor, error);
        
        // Retry with exponential backoff
        const delay = this.retryDelay * Math.pow(2, retryCount);
        await new Promise(resolve => setTimeout(resolve, delay));
        
        return this.saveMentorWithRetry(mentor, retryCount + 1);
      }
      
      // If it's a versioning conflict, reload and retry
      if (error.name === 'VersionError' && retryCount < this.maxRetries) {
        console.log('Version conflict detected, reloading mentor...');
        
        const freshMentor = await AIMentor.findById(mentor._id);
        if (freshMentor) {
          // Merge changes carefully
          this.mergeConversationHistory(freshMentor, mentor);
          
          const delay = this.retryDelay * Math.pow(2, retryCount);
          await new Promise(resolve => setTimeout(resolve, delay));
          
          return this.saveMentorWithRetry(freshMentor, retryCount + 1);
        }
      }
      
      throw error;
    }
  }

  /**
   * Sanitize mentor data to fix enum validation issues
   */
  sanitizeMentorData(mentor) {
    // Fix difficulty values in conversations
    if (mentor.conversations && Array.isArray(mentor.conversations)) {
      mentor.conversations.forEach(conversation => {
        if (conversation.metadata && conversation.metadata.difficulty) {
          conversation.metadata.difficulty = this.normalizeDifficulty(conversation.metadata.difficulty);
        }
      });
    }
    
    // Fix preferred difficulty in learning analytics
    if (mentor.learningAnalytics && mentor.learningAnalytics.preferredDifficulty) {
      mentor.learningAnalytics.preferredDifficulty = this.normalizeDifficulty(mentor.learningAnalytics.preferredDifficulty);
    }
  }

  /**
   * Normalize difficulty values to match schema enum
   */
  normalizeDifficulty(difficulty) {
    if (!difficulty || typeof difficulty !== 'string') return 'intermediate';
    
    const difficultyLower = difficulty.toLowerCase();
    
    // Map common variations to schema-valid values
    const difficultyMap = {
      'easy': 'easy',
      'medium': 'medium',
      'hard': 'hard',
      'basic': 'basic',
      'beginner': 'beginner',
      'intermediate': 'intermediate', 
      'advanced': 'advanced',
      'expert': 'expert'
    };
    
    return difficultyMap[difficultyLower] || 'intermediate';
  }

  /**
   * Fix validation errors in mentor data
   */
  fixValidationErrors(mentor, validationError) {
    if (validationError.errors) {
      Object.keys(validationError.errors).forEach(path => {
        const error = validationError.errors[path];
        console.log(`Fixing validation error for path: ${path}`, error.message);
        
        // Handle difficulty enum errors
        if (path.includes('difficulty') && error.kind === 'enum') {
          const pathParts = path.split('.');
          let currentObj = mentor;
          
          // Navigate to the nested object
          for (let i = 0; i < pathParts.length - 1; i++) {
            if (currentObj && currentObj[pathParts[i]]) {
              currentObj = currentObj[pathParts[i]];
              
              // Handle array indices
              if (Array.isArray(currentObj) && !isNaN(pathParts[i + 1])) {
                currentObj = currentObj[parseInt(pathParts[i + 1])];
                i++; // Skip the array index
              }
            }
          }
          
          // Set the corrected value
          if (currentObj) {
            const finalProperty = pathParts[pathParts.length - 1];
            if (currentObj[finalProperty]) {
              currentObj[finalProperty] = this.normalizeDifficulty(currentObj[finalProperty]);
              console.log(`Fixed ${path}: ${currentObj[finalProperty]}`);
            }
          }
        }
        
        // Handle other enum errors similarly if needed
        // Add more specific error handling as needed
      });
    }
  }

  /**
   * Merge conversation history when resolving version conflicts
   */
  mergeConversationHistory(freshMentor, staleMentor) {
    if (!staleMentor.conversations || staleMentor.conversations.length === 0) {
      return;
    }
    
    const freshConversationIds = new Set(
      freshMentor.conversations.map(c => c.id)
    );
    
    // Add only new conversations from stale mentor
    const newConversations = staleMentor.conversations.filter(
      c => !freshConversationIds.has(c.id)
    );
    
    if (newConversations.length > 0) {
      console.log(`Merging ${newConversations.length} new conversations`);
      freshMentor.conversations.push(...newConversations);
    }
  }
}

module.exports = new AIMentorService();
