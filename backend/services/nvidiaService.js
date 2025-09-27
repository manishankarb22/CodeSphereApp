const axios = require('axios');
const textValidationService = require('./textValidationService');
const aiModels = require('../config/aiModels');
const responseFormatter = require('../utils/responseFormatter');

class NvidiaService {
  constructor() {
    // Use provided NVIDIA NIM API configuration
    this.apiKey = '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';
    this.baseUrl = 'https://integrate.api.nvidia.com/v1';
    this.defaultModel = 'qwen/qwen3-coder-480b-a35b-instruct'; // High-performance Qwen 400B model
    this.fallbackModel = 'qwen/qwen2.5-72b-instruct'; // Faster fallback model
    this.fastModel = 'qwen/qwen2.5-7b-instruct'; // Quick responses model
    this.timeout = 45000; // Reduced to 45 seconds for faster responses
    this.maxRetries = 3;
    this.responseCache = new Map(); // Simple in-memory cache for responses
    this.cacheTimeout = 300000; // 5 minutes cache timeout
    
    console.log('✅ NVIDIA NIM Service initialized with Qwen 3 Coder 400B as primary model');
    console.log('🚀 Optimized for fast responses with 45s timeout and response caching');
  }

  // Generate quiz questions for e-learning topics with uniqueness support
  async generateQuizQuestions(topicTitle, topicContent, questionCount = 10, uniqueOptions = {}) {
    try {
      const attemptNumber = uniqueOptions.attemptNumber || 1;
      const variationSeed = uniqueOptions.variationSeed || Date.now();
      const userId = uniqueOptions.userId || 'anonymous';
      const difficulty = uniqueOptions.difficulty || 'mixed';
      
      console.log(`🎯 Generating ${questionCount} UNIQUE quiz questions for topic: ${topicTitle}`);
      console.log(`📊 Attempt ${attemptNumber}, Variation: ${variationSeed}, Difficulty: ${difficulty}`);
      
      const prompt = this.buildUniqueQuizQuestionPrompt(
        topicTitle, 
        topicContent, 
        questionCount, 
        uniqueOptions
      );
      
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: `You are an expert AI quiz generator for e-learning platforms specializing in creating UNIQUE, NON-REPETITIVE questions. 

Key Requirements:
- Generate completely different questions for each attempt
- Focus on varied aspects and difficulty levels
- Use different questioning styles and formats
- Ensure questions test different cognitive skills
- Always return valid JSON format only
- Each question must have exactly 4 options with only one correct answer`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.8, // Higher temperature for more variation
          top_p: 0.9, // Higher top_p for more diverse outputs
          max_tokens: 4096,
          stream: false
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      console.log(`✅ NVIDIA NIM API generated UNIQUE questions for attempt ${attemptNumber}`);
      const generatedContent = response.data.choices[0].message.content;
      return this.parseQuizQuestionsResponse(generatedContent);
      
    } catch (error) {
      console.error('❌ Error generating UNIQUE quiz questions with NVIDIA NIM API:');
      console.error('Error message:', error.message);
      
      if (error.response) {
        console.error('HTTP Status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      
      throw new Error(`Failed to generate unique quiz questions: ${error.message}`);
    }
  }

  buildUniqueQuizQuestionPrompt(topicTitle, topicContent, questionCount, uniqueOptions = {}) {
    const attemptNumber = uniqueOptions.attemptNumber || 1;
    const variationSeed = uniqueOptions.variationSeed || Date.now();
    const difficulty = uniqueOptions.difficulty || 'mixed';
    
    // Create unique variation instructions based on attempt number
    const variationInstructions = this.getVariationInstructions(attemptNumber, difficulty);
    const focusAreas = this.getFocusAreas(attemptNumber);
    const questionStyles = this.getQuestionStyles(attemptNumber);
    
    return `Generate ${questionCount} COMPLETELY UNIQUE multiple-choice quiz questions for an e-learning course.

🎯 UNIQUENESS REQUIREMENTS:
- This is ATTEMPT ${attemptNumber} - Generate DIFFERENT questions than previous attempts
- Variation Seed: ${variationSeed}
- Use DIFFERENT question angles and perspectives
- Focus on: ${focusAreas.join(', ')}
- Question styles: ${questionStyles.join(', ')}
- Difficulty emphasis: ${difficulty}

📚 TOPIC INFORMATION:
Topic: ${topicTitle}
Content Overview: ${topicContent || 'General topic content'}

✨ VARIATION INSTRUCTIONS:
${variationInstructions}

📋 TECHNICAL REQUIREMENTS:
- Generate EXACTLY ${questionCount} questions
- Each question must be multiple choice with exactly 4 options (A, B, C, D)
- Only ONE option should be correct
- Questions should test understanding of the topic content
- Mix of difficulty levels but emphasize: ${difficulty}
- Questions should be clear and unambiguous
- Avoid trick questions
- NO REPEATED questions from previous attempts

Return ONLY a valid JSON array with this exact structure:
[
  {
    "id": "q${attemptNumber}_1_${variationSeed}",
    "question": "What is the primary purpose of...?",
    "options": [
      "Option A text",
      "Option B text", 
      "Option C text",
      "Option D text"
    ],
    "correctAnswer": 0,
    "explanation": "Brief explanation of why this answer is correct",
    "difficulty": "easy",
    "points": 1
  }
]

IMPORTANT:
- correctAnswer should be the index (0, 1, 2, or 3) of the correct option
- Each question should have a unique id with attempt number and variation seed
- Include helpful explanations
- Make questions educational and relevant to real learning
- Focus on DIFFERENT aspects than typical questions

Return only the JSON array, no additional text or formatting.`;
  }

  // Get variation instructions based on attempt number
  getVariationInstructions(attemptNumber, difficulty) {
    const instructions = {
      1: "Focus on fundamental concepts and basic understanding. Use straightforward, conceptual questions.",
      2: "Emphasize practical applications and real-world scenarios. Include implementation-focused questions.",
      3: "Target advanced concepts and edge cases. Include analytical and problem-solving questions.",
      4: "Focus on troubleshooting and debugging scenarios. Include situational judgment questions.",
      5: "Emphasize best practices and optimization techniques. Include comparison-based questions."
    };
    
    const baseInstruction = instructions[attemptNumber] || instructions[((attemptNumber - 1) % 5) + 1];
    
    if (difficulty === 'easy') {
      return baseInstruction + " Keep questions simple and foundational.";
    } else if (difficulty === 'hard') {
      return baseInstruction + " Make questions challenging with complex scenarios.";
    } else {
      return baseInstruction + " Balance difficulty across different cognitive levels.";
    }
  }

  // Get focus areas based on attempt number
  getFocusAreas(attemptNumber) {
    const focusMap = {
      1: ['core concepts', 'definitions', 'basic principles'],
      2: ['practical usage', 'implementation', 'common patterns'],
      3: ['advanced features', 'edge cases', 'optimization'],
      4: ['troubleshooting', 'debugging', 'error handling'],
      5: ['best practices', 'architecture', 'scalability']
    };
    
    return focusMap[attemptNumber] || focusMap[((attemptNumber - 1) % 5) + 1];
  }

  // Get question styles based on attempt number
  getQuestionStyles(attemptNumber) {
    const styleMap = {
      1: ['what is', 'define', 'identify'],
      2: ['how to', 'when to use', 'which approach'],
      3: ['why does', 'what happens if', 'analyze'],
      4: ['troubleshoot', 'fix the issue', 'debug'],
      5: ['compare', 'evaluate', 'recommend']
    };
    
    return styleMap[attemptNumber] || styleMap[((attemptNumber - 1) % 5) + 1];
  }

  parseQuizQuestionsResponse(response) {
    try {
      // Clean up the response to extract JSON
      let jsonStr = response.trim();
      
      // Remove code blocks if present
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.replace(/```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Parse the JSON
      const questions = JSON.parse(jsonStr);
      
      // Validate the structure
      if (!Array.isArray(questions)) {
        throw new Error('Response is not an array');
      }
      
      // Validate and normalize each question
      const validatedQuestions = questions.map((q, index) => {
        if (!q.id || !q.question || !q.options || !Array.isArray(q.options)) {
          throw new Error(`Question ${index + 1} is missing required fields (id, question, options)`);
        }
        
        if (q.options.length !== 4) {
          throw new Error(`Question ${index + 1} must have exactly 4 options`);
        }
        
        if (typeof q.correctAnswer !== 'number' || q.correctAnswer < 0 || q.correctAnswer > 3) {
          throw new Error(`Question ${index + 1} must have correctAnswer as index 0-3`);
        }
        
        // Normalize the question structure
        return {
          id: q.id,
          question: q.question,
          type: 'single_choice',
          options: q.options.map((opt, idx) => ({
            id: `opt_${idx}`,
            text: opt,
            isCorrect: idx === q.correctAnswer
          })),
          correctAnswer: q.options[q.correctAnswer],
          explanation: q.explanation || 'No explanation provided',
          points: q.points || 1,
          difficulty: q.difficulty || 'medium',
          tags: []
        };
      });
      
      console.log(`✅ Successfully parsed ${validatedQuestions.length} quiz questions`);
      return validatedQuestions;
      
    } catch (error) {
      console.error('Error parsing quiz questions response:', error.message);
      console.error('Raw response:', response.substring(0, 1000) + '...');
      throw new Error('Failed to parse generated quiz questions');
    }
  }

  async evaluateWrittenAnswer(question, answer, criteria, topic = 'General', strictMode = true) {
    try {
      console.log(`🔍 Enhanced evaluation starting for topic: ${topic}, strict mode: ${strictMode}`);
      
      // Step 1: Advanced text validation using our custom service
      const validationResult = await textValidationService.validateAnswer(
        answer, question, topic, criteria, strictMode
      );
      
      // Step 2: Enhanced AI evaluation with stricter prompts
      const prompt = `You are an expert technical interviewer evaluating a ${topic} answer with STRICT STANDARDS.

Question: ${question}
Topic: ${topic}
Answer: ${answer}
Evaluation Criteria: ${criteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

STRICT EVALUATION REQUIREMENTS:
- Technical accuracy must be verified against industry standards
- Grammar and spelling errors will reduce score
- Incomplete answers will be penalized heavily
- Vague or non-specific answers will receive low scores
- Must demonstrate clear understanding of concepts

Provide a JSON response with enhanced scoring:
{
  "score": 85,
  "confidence": 0.95,
  "feedback": "Comprehensive feedback with specific technical points",
  "strengths": ["Specific technical strength 1", "Specific technical strength 2"],
  "improvements": ["Specific improvement needed", "Another specific improvement"],
  "technicalAccuracy": 90,
  "completeness": 80,
  "clarity": 85,
  "practicalRelevance": 88,
  "codeQuality": 92,
  "bestPractices": 87,
  "detailedAnalysis": {
    "conceptUnderstanding": "Analysis of concept grasp",
    "implementationQuality": "Quality of implementation discussed",
    "industryRelevance": "How relevant to real-world scenarios",
    "commonMistakes": ["Mistake 1", "Mistake 2"],
    "expertTips": ["Expert tip 1", "Expert tip 2"]
  }
}

Be thorough, strict, and provide actionable feedback. Score conservatively.`;

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert technical interviewer evaluating candidate answers. Provide constructive feedback and accurate scoring.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.3,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      let aiEvaluation;
      try {
        aiEvaluation = JSON.parse(response.data.choices[0].message.content);
      } catch (parseError) {
        console.error('Failed to parse AI evaluation response:', parseError);
        aiEvaluation = {
          score: 60,
          confidence: 0.5,
          feedback: 'AI evaluation parsing failed, using fallback scores',
          strengths: [],
          improvements: ['Manual review required'],
          technicalAccuracy: 60,
          completeness: 60,
          clarity: 60,
          practicalRelevance: 60,
          codeQuality: 60,
          bestPractices: 60
        };
      }
      
      // Step 3: Combine validation and AI evaluation results
      const combinedResult = this.combineEvaluationResults(validationResult, aiEvaluation, strictMode);
      
      console.log(`✅ Enhanced evaluation complete. Combined score: ${combinedResult.score}%`);
      return combinedResult;
      
    } catch (error) {
      console.error('❌ Error in enhanced evaluation:', error.message);
      return {
        score: 30,
        confidence: 0.2,
        feedback: 'Evaluation service temporarily unavailable. Manual review required.',
        strengths: [],
        improvements: ['Technical review needed due to system error'],
        isValid: false,
        validationFlags: ['evaluation_error']
      };
    }
  }
  
  // Combine text validation and AI evaluation results
  combineEvaluationResults(validationResult, aiEvaluation, strictMode) {
    const validationWeight = strictMode ? 0.4 : 0.2;
    const aiWeight = strictMode ? 0.6 : 0.8;
    
    // Calculate weighted score
    const combinedScore = Math.round(
      (validationResult.overallScore * validationWeight) + 
      (aiEvaluation.score * aiWeight)
    );
    
    // Merge feedback
    const combinedFeedback = [
      aiEvaluation.feedback || 'AI evaluation completed',
      ...validationResult.feedback,
      ...validationResult.suggestions
    ].filter(Boolean);
    
    return {
      score: Math.max(0, Math.min(100, combinedScore)),
      confidence: aiEvaluation.confidence || 0.8,
      feedback: combinedFeedback.join(' '),
      strengths: [
        ...(aiEvaluation.strengths || []),
        ...(validationResult.overallScore > 70 ? ['Good overall text quality'] : [])
      ],
      improvements: [
        ...(aiEvaluation.improvements || []),
        ...validationResult.suggestions
      ],
      isValid: validationResult.isValid,
      validationScore: validationResult.overallScore,
      aiScore: aiEvaluation.score,
      breakdown: {
        technical: aiEvaluation.technicalAccuracy || 60,
        completeness: aiEvaluation.completeness || 60,
        clarity: aiEvaluation.clarity || 60,
        grammar: validationResult.breakdown.grammarQuality || 70,
        relevance: validationResult.breakdown.relevance || 60
      },
      detailedAnalysis: aiEvaluation.detailedAnalysis || {},
      validationFlags: validationResult.flags || []
    };
  }
  
  // Quick validation for real-time feedback during typing
  async quickValidateAnswer(answer, topic) {
    try {
      const quickResult = await textValidationService.quickValidate(answer, topic);
      
      return {
        isValid: quickResult.isValid,
        score: quickResult.score,
        feedback: quickResult.feedback.join('. '),
        suggestions: quickResult.keywordsFound < 2 ? 
          [`Add more ${topic}-specific technical terms`] : [],
        keywordsFound: quickResult.keywordsFound
      };
    } catch (error) {
      console.error('Quick validation error:', error);
      return {
        isValid: answer.trim().length > 10,
        score: 50,
        feedback: 'Basic validation only',
        suggestions: [],
        keywordsFound: 0
      };
    }
  }
  
  // Batch evaluate multiple answers with enhanced validation
  async batchEvaluateAnswers(evaluationData) {
    const results = [];
    
    console.log(`🔄 Starting batch evaluation of ${evaluationData.length} answers`);
    
    for (let i = 0; i < evaluationData.length; i++) {
      const data = evaluationData[i];
      try {
        console.log(`📝 Evaluating answer ${i + 1}/${evaluationData.length}`);
        
        const result = await this.evaluateWrittenAnswer(
          data.question,
          data.answer,
          data.criteria || [],
          data.topic || 'General',
          data.strictMode !== false // Default to true
        );
        
        results.push({
          questionId: data.questionId,
          success: true,
          ...result
        });
        
        // Add small delay to avoid rate limiting
        if (i < evaluationData.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
        
      } catch (error) {
        console.error(`Error evaluating answer ${i + 1}:`, error.message);
        results.push({
          questionId: data.questionId,
          success: false,
          error: error.message,
          score: 0,
          feedback: 'Evaluation failed due to system error'
        });
      }
    }
    
    console.log(`✅ Batch evaluation completed. ${results.filter(r => r.success).length}/${results.length} successful`);
    return results;
  }
  
  // Advanced plagiarism and similarity checking
  async checkAnswerOriginality(answer, question, topic) {
    try {
      const prompt = `Analyze the following answer for potential plagiarism or copy-paste content.

Question: ${question}
Topic: ${topic}
Answer: ${answer}

Check for:
1. Generic/template responses
2. Copy-paste indicators
3. Unnatural language patterns
4. Inconsistent writing style
5. Lack of personal insight

Provide a JSON response:
{
  "originalityScore": 85,
  "confidence": 0.9,
  "flags": ["potential_template", "generic_response"],
  "analysis": "Detailed analysis of originality",
  "recommendations": ["Suggestion 1", "Suggestion 2"]
}

Score 0-100 where 100 is completely original.`;
      
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert at detecting plagiarism and assessing content originality in technical contexts.'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.2,
          max_tokens: 800
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      return JSON.parse(response.data.choices[0].message.content);
      
    } catch (error) {
      console.error('Originality check failed:', error.message);
      return {
        originalityScore: 75, // Neutral score when check fails
        confidence: 0.3,
        flags: ['check_failed'],
        analysis: 'Unable to perform originality analysis',
        recommendations: ['Manual review recommended']
      };
    }
  }

  async generateWarmupQuestions(topics, difficulty = 'easy') {
    const warmupPrompt = `Generate 3 simple warm-up questions for a technical interview covering: ${topics.join(', ')}.

These should be ${difficulty} level questions to help the candidate feel comfortable.

Return only a JSON array with this structure:
[
  {
    "id": 1,
    "topic": "Topic Name",
    "question": "Simple question to start the interview?",
    "type": "warmup"
  }
]

Make questions conversational and confidence-building.`;

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'Generate simple warm-up questions for technical interviews. Keep them friendly and approachable.'
            },
            {
              role: 'user',
              content: warmupPrompt
            }
          ],
          temperature: 0.5,
          max_tokens: 800
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );

      const generatedContent = response.data.choices[0].message.content;
      return JSON.parse(generatedContent.replace(/```json\s*/, '').replace(/\s*```$/, ''));
      
    } catch (error) {
      console.error('Error generating warmup questions:', error.message);
      // Return fallback warmup questions
      return [
        {
          id: 1,
          topic: topics[0] || 'General',
          question: 'Could you tell me about your experience with the technologies we\'ll be discussing today?',
          type: 'warmup'
        },
        {
          id: 2,
          topic: topics[1] || 'General',
          question: 'What interests you most about working with these technologies?',
          type: 'warmup'
        },
        {
          id: 3,
          topic: 'General',
          question: 'How do you typically approach learning new technical concepts?',
          type: 'warmup'
        }
      ];
    }
  }

  // Enhanced AI Learning Assistant Chat with Smart Model Selection
  async generateChatResponse(userMessage, conversationHistory = [], context = null, options = {}) {
    try {
      console.log(`🤖 Generating AI learning assistant response for: ${userMessage.substring(0, 100)}...`);
      
      // Build system prompt based on context
      const systemPrompt = this.buildChatSystemPrompt(context);
      
      // Build conversation messages
      const messages = [
        {
          role: 'system',
          content: systemPrompt
        }
      ];
      
      // Add conversation history (keep last 10 messages for context)
      const recentHistory = conversationHistory.slice(-10);
      recentHistory.forEach(msg => {
        messages.push({
          role: msg.isUser ? 'user' : 'assistant',
          content: msg.text
        });
      });
      
      // Add current user message
      messages.push({
        role: 'user',
        content: userMessage
      });
      
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: messages,
          temperature: 0.7,
          max_tokens: 2000,
          top_p: 0.9,
          frequency_penalty: 0.1,
          presence_penalty: 0.1
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 30000 // 30 second timeout
        }
      );
      
      console.log('✅ AI learning assistant response received successfully');
      const rawResponse = response.data.choices[0].message.content;
      
      // Format the response to clean up markdown and unwanted symbols
      const formattedResponse = responseFormatter.formatResponse(rawResponse, {
        preserveCodeBlocks: true,
        removeMarkdown: true,
        enhanceFormatting: true,
        cleanSymbols: true
      });
      
      return formattedResponse;
      
    } catch (error) {
      console.error('❌ Error generating AI learning assistant response:');
      console.error('Error message:', error.message);
      
      if (error.response) {
        console.error('HTTP Status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      
      throw new Error(`Failed to generate AI response: ${error.message}`);
    }
  }
  
  buildChatSystemPrompt(context) {
    let basePrompt = `You are an AI learning assistant designed to help students understand programming, web development, and technology concepts. You should:

- Provide clear, educational explanations
- Use examples and analogies when helpful
- Break down complex topics into digestible parts
- Encourage learning and curiosity
- Be patient and supportive
- Provide code examples when relevant (use proper formatting)
- Suggest additional learning resources when appropriate
- Stay focused on educational content`;
    
    if (context && context.context) {
      basePrompt += `

CURRENT LEARNING CONTEXT:
The student is currently learning about: "${context.metadata?.subtopicTitle || 'Unknown Topic'}"
Level: ${context.metadata?.levelName || 'Unknown Level'}
Topic Category: ${context.metadata?.topicCategory || 'General'}

Context Information: ${context.context.substring(0, 500)}...

Please tailor your responses to help with this specific topic while being ready to answer related questions. If the user asks about something completely unrelated, gently guide them back to the learning material or suggest they use a general chat assistant.`;
    }
    
    basePrompt += `

Always be helpful, educational, and encouraging in your responses.`;
    
    return basePrompt;
  }

  // Resume Analysis Methods
  async analyzeResume(resumeText, targetRole = null, targetIndustry = null) {
    try {
      console.log(`📋 Starting comprehensive resume analysis (${resumeText.length} characters)`);
      
      const analysisPrompt = this.buildResumeAnalysisPrompt(resumeText, targetRole, targetIndustry);
      
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert resume analyst and career counselor with 15+ years of experience in recruitment and HR. Provide detailed, actionable feedback on resumes with specific recommendations for improvement.'
            },
            {
              role: 'user',
              content: analysisPrompt
            }
          ],
          temperature: 0.3,
          max_tokens: 4000,
          top_p: 0.9
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 90000 // 90 second timeout for complex analysis
        }
      );
      
      console.log('✅ Resume analysis completed successfully');
      const analysisResult = response.data.choices[0].message.content;
      console.log('📊 Raw analysis result from NVIDIA:', analysisResult.substring(0, 500) + '...');
      
      const parsedAnalysis = this.parseResumeAnalysis(analysisResult);
      console.log('🔍 Parsed analysis structure:', {
        hasOverall: !!parsedAnalysis.overall,
        hasSections: !!parsedAnalysis.sections,
        hasRecommendations: !!parsedAnalysis.recommendations,
        hasStrengths: !!parsedAnalysis.strengths,
        hasWeaknesses: !!parsedAnalysis.weaknesses
      });
      
      return parsedAnalysis;
      
    } catch (error) {
      console.error('❌ Error analyzing resume:', error.message);
      throw new Error(`Failed to analyze resume: ${error.message}`);
    }
  }
  
  buildResumeAnalysisPrompt(resumeText, targetRole, targetIndustry) {
    const roleContext = targetRole ? `Target Role: ${targetRole}` : 'General Position';
    const industryContext = targetIndustry ? `Target Industry: ${targetIndustry}` : 'Technology';
    
    return `Please analyze the following resume comprehensively and provide detailed feedback in JSON format. Perform a thorough analysis as an expert HR professional and career counselor.

${roleContext}
${industryContext}

RESUME CONTENT:
${resumeText}

Provide analysis in the following comprehensive JSON structure:
{
  "overall": {
    "score": 85,
    "grade": "B+",
    "summary": "Detailed overall assessment with specific insights",
    "competitiveLevel": "Strong candidate with room for improvement",
    "marketability": 75,
    "hiringProbability": "High"
  },
  "sections": {
    "personalInfo": {
      "score": 90,
      "found": true,
      "feedback": "Specific feedback about contact info, name, etc.",
      "suggestions": ["Suggestion 1", "Suggestion 2"]
    },
    "summary": {
      "score": 75,
      "found": true,
      "feedback": "Assessment of professional summary/objective",
      "suggestions": ["Make it more compelling", "Add quantifiable achievements"]
    },
    "experience": {
      "score": 80,
      "found": true,
      "count": 3,
      "feedback": "Analysis of work experience section",
      "suggestions": ["Use more action verbs", "Quantify achievements"]
    },
    "education": {
      "score": 85,
      "found": true,
      "feedback": "Education section assessment",
      "suggestions": ["Include relevant coursework"]
    },
    "skills": {
      "score": 70,
      "found": true,
      "skillsFound": ["JavaScript", "Python", "React"],
      "feedback": "Skills section analysis",
      "suggestions": ["Organize by category", "Add proficiency levels"]
    },
    "projects": {
      "score": 65,
      "found": true,
      "count": 2,
      "feedback": "Projects section feedback",
      "suggestions": ["Add more technical details", "Include links"]
    },
    "certifications": {
      "score": 60,
      "found": false,
      "count": 0,
      "feedback": "Certifications assessment",
      "suggestions": ["Consider adding relevant certifications"]
    }
  },
  "technicalAnalysis": {
    "keywords": {
      "score": 75,
      "relevantKeywords": ["keyword1", "keyword2"],
      "missingKeywords": ["missing1", "missing2"],
      "keywordDensity": 3.2
    },
    "formatting": {
      "score": 80,
      "issues": ["Inconsistent bullet points"],
      "strengths": ["Good use of white space"]
    },
    "length": {
      "score": 85,
      "wordCount": 450,
      "pageCount": 2,
      "feedback": "Appropriate length for experience level"
    },
    "readability": {
      "score": 78,
      "feedback": "Generally well-written and clear"
    }
  },
  "recommendations": {
    "immediate": ["Fix formatting issues", "Add contact information"],
    "longTerm": ["Gain more experience", "Get certified"],
    "examples": [
      {
        "section": "Experience",
        "before": "Worked on projects",
        "after": "Led cross-functional team of 5 developers to deliver 3 client projects, resulting in 25% increase in client satisfaction"
      }
    ]
  },
  "strengths": ["Strong technical skills", "Good educational background"],
  "weaknesses": ["Lack of quantified achievements", "Missing key certifications"],
  "industrySpecific": {
    "targetIndustry": "${targetIndustry || 'Technology'}",
    "relevanceScore": 75,
    "industryKeywords": ["relevant", "keywords"],
    "suggestions": ["Industry-specific suggestions"]
  },
  "competitiveAnalysis": {
    "marketPosition": "Above average candidate",
    "standoutFeatures": ["Feature 1", "Feature 2"],
    "improvementAreas": ["Area 1", "Area 2"],
    "salaryRange": "$XX,XXX - $XX,XXX",
    "careerLevel": "Mid-level"
  },
  "validationDetails": {
    "formatScore": 85,
    "contentQuality": 80,
    "professionalismScore": 90,
    "completenessScore": 75,
    "uniquenessScore": 70
  },
  "improvementPlan": {
    "priority1": "Most critical improvement needed",
    "priority2": "Second most important improvement",
    "priority3": "Third improvement area",
    "timeline": "2-4 weeks for major improvements",
    "effort": "Medium effort required"
  },
  "metadata": {
    "analysisDate": "${new Date().toISOString()}",
    "version": "2.0",
    "processingTime": "estimated",
    "confidence": 0.92
  }
}

Analysis Guidelines:
1. Score each section from 0-100 based on completeness, relevance, and quality
2. Provide specific, actionable feedback
3. Consider ATS (Applicant Tracking System) compatibility
4. Focus on quantifiable achievements and impact
5. Suggest industry-relevant keywords and improvements
6. Be constructive and encouraging while highlighting areas for improvement
7. Consider modern resume best practices

Return only the JSON object, no additional text.`;
  }
  
  parseResumeAnalysis(response) {
    try {
      // Clean up the response to extract JSON
      let jsonStr = response.trim();
      
      // Remove code blocks if present
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.replace(/```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```\s*/, '').replace(/\s*```$/, '');
      }
      
      // Parse the JSON
      const analysis = JSON.parse(jsonStr);
      
      // Validate the structure
      if (!analysis.overall || !analysis.sections) {
        throw new Error('Invalid analysis structure');
      }
      
      // Ensure scores are within valid range
      if (analysis.overall.score) {
        analysis.overall.score = Math.max(0, Math.min(100, analysis.overall.score));
      }
      
      // Determine grade based on score
      if (!analysis.overall.grade && analysis.overall.score) {
        analysis.overall.grade = this.calculateGrade(analysis.overall.score);
      }
      
      // Sanitize numeric fields that might contain text responses
      this.sanitizeNumericFields(analysis);
      
      return analysis;
      
    } catch (error) {
      console.error('Error parsing resume analysis response:', error.message);
      console.error('Raw response:', response.substring(0, 500) + '...');
      
      // Return fallback analysis
      return this.getFallbackAnalysis();
    }
  }
  
  calculateGrade(score) {
    if (score >= 97) return 'A+';
    if (score >= 93) return 'A';
    if (score >= 90) return 'A-';
    if (score >= 87) return 'B+';
    if (score >= 83) return 'B';
    if (score >= 80) return 'B-';
    if (score >= 77) return 'C+';
    if (score >= 73) return 'C';
    if (score >= 70) return 'C-';
    if (score >= 60) return 'D';
    return 'F';
  }
  
  // Sanitize numeric fields that might contain text responses from AI
  sanitizeNumericFields(analysis) {
    try {
      // Helper function to convert text to number or provide fallback
      const safeNumber = (value, fallback = 0) => {
        if (typeof value === 'number' && !isNaN(value)) {
          return value;
        }
        if (typeof value === 'string') {
          const parsed = parseFloat(value);
          if (!isNaN(parsed)) {
            return parsed;
          }
        }
        return fallback;
      };
      
      // Sanitize technicalAnalysis.length fields that are commonly problematic
      if (analysis.technicalAnalysis && analysis.technicalAnalysis.length) {
        const lengthData = analysis.technicalAnalysis.length;
        
        // Handle wordCount - common issue with "Unable to accurately count" responses
        if (typeof lengthData.wordCount === 'string') {
          console.log(`⚠️  Converting wordCount from string: "${lengthData.wordCount}"`);
          lengthData.wordCount = safeNumber(lengthData.wordCount, 400); // Default reasonable word count
        }
        
        // Handle pageCount - common issue with "Unable to determine" responses  
        if (typeof lengthData.pageCount === 'string') {
          console.log(`⚠️  Converting pageCount from string: "${lengthData.pageCount}"`);
          lengthData.pageCount = safeNumber(lengthData.pageCount, 1); // Default to 1 page
        }
        
        // Ensure reasonable defaults for length analysis
        lengthData.wordCount = safeNumber(lengthData.wordCount, 400);
        lengthData.pageCount = safeNumber(lengthData.pageCount, 1);
        lengthData.score = safeNumber(lengthData.score, 70);
      }
      
      // Sanitize all score fields throughout the analysis
      this.sanitizeScoreFields(analysis);
      
      console.log('✅ Numeric field sanitization completed');
    } catch (error) {
      console.error('Error during numeric field sanitization:', error.message);
    }
  }
  
  // Recursively sanitize all score fields in the analysis object
  sanitizeScoreFields(obj, path = '') {
    if (!obj || typeof obj !== 'object') return;
    
    for (const key in obj) {
      const fullPath = path ? `${path}.${key}` : key;
      
      if (key === 'score' && typeof obj[key] !== 'number') {
        console.log(`⚠️  Converting score at ${fullPath} from ${typeof obj[key]} to number`);
        obj[key] = typeof obj[key] === 'string' ? parseFloat(obj[key]) || 70 : 70;
      } else if (key === 'count' && typeof obj[key] !== 'number') {
        console.log(`⚠️  Converting count at ${fullPath} from ${typeof obj[key]} to number`);
        obj[key] = typeof obj[key] === 'string' ? parseInt(obj[key]) || 0 : 0;
      } else if (typeof obj[key] === 'object' && obj[key] !== null) {
        this.sanitizeScoreFields(obj[key], fullPath);
      }
    }
  }
  
  getFallbackAnalysis() {
    return {
      overall: {
        score: 60,
        grade: 'D',
        summary: 'Analysis completed with basic evaluation. Manual review recommended for detailed feedback.'
      },
      sections: {
        personalInfo: { score: 70, found: true, feedback: 'Basic contact information present', suggestions: [] },
        summary: { score: 50, found: false, feedback: 'Professional summary needs improvement', suggestions: ['Add a compelling professional summary'] },
        experience: { score: 60, found: true, count: 1, feedback: 'Experience section needs enhancement', suggestions: ['Add quantifiable achievements'] },
        education: { score: 70, found: true, feedback: 'Education information adequate', suggestions: [] },
        skills: { score: 50, found: true, skillsFound: [], feedback: 'Skills section needs improvement', suggestions: ['Organize skills by category'] },
        projects: { score: 40, found: false, count: 0, feedback: 'Consider adding relevant projects', suggestions: ['Add 2-3 key projects'] },
        certifications: { score: 30, found: false, count: 0, feedback: 'No certifications found', suggestions: ['Consider relevant certifications'] }
      },
      recommendations: {
        immediate: ['Review formatting and structure', 'Add missing sections'],
        longTerm: ['Gain more experience', 'Obtain relevant certifications']
      },
      strengths: ['Resume submitted for analysis'],
      weaknesses: ['Analysis service temporarily limited'],
      technicalAnalysis: {
        keywords: { score: 50, relevantKeywords: [], missingKeywords: [], keywordDensity: 0 },
        formatting: { score: 60, issues: ['Manual review needed'], strengths: [] },
        length: { score: 70, wordCount: 0, pageCount: 1, feedback: 'Length assessment unavailable' },
        readability: { score: 60, feedback: 'Readability assessment unavailable' }
      }
    };
  }

  // ATS (Applicant Tracking System) Analysis
  async analyzeATSCompatibility(resumeText) {
    try {
      console.log('🤖 Analyzing ATS compatibility...');
      
      const atsPrompt = `Analyze the following resume for ATS (Applicant Tracking System) compatibility and provide specific recommendations.

RESUME CONTENT:
${resumeText}

Provide analysis in JSON format:
{
  "score": 75,
  "compatibility": "good",
  "issues": ["Specific ATS issues found"],
  "improvements": ["Specific recommendations to improve ATS compatibility"]
}

Focus on:
- File format compatibility
- Font and formatting issues
- Section headers recognition
- Keyword optimization
- Contact information placement
- Complex formatting elements that ATS might struggle with

Compatibility levels: "excellent" (90-100), "good" (70-89), "fair" (50-69), "poor" (0-49)
Return only the JSON object.`;

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an ATS (Applicant Tracking System) expert who understands how different ATS platforms parse and process resumes.'
            },
            {
              role: 'user',
              content: atsPrompt
            }
          ],
          temperature: 0.2,
          max_tokens: 1000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      const result = JSON.parse(response.data.choices[0].message.content);
      console.log('✅ ATS compatibility analysis completed');
      return result;
      
    } catch (error) {
      console.error('❌ ATS analysis failed:', error.message);
      return {
        score: 60,
        compatibility: 'fair',
        issues: ['Analysis service temporarily unavailable'],
        improvements: ['Manual ATS review recommended']
      };
    }
  }

  // Image Processing and OCR for Resume Photos
  async processResumeImage(base64Image, options = {}) {
    try {
      console.log('📷 Processing resume image with NVIDIA vision API...');
      
      // Try NVIDIA's multimodal model for vision tasks
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: 'nvidia/llama-3.2-nv-rerankqa-1b-v1', // Using a working NVIDIA model
          messages: [
            {
              role: 'system',
              content: 'You are an expert OCR system. Extract all text from the resume image accurately, preserving formatting and structure. Respond with extracted text only.'
            },
            {
              role: 'user',
              content: `Please extract all text from this resume image. Focus on readability and accuracy:\n\n[IMAGE DATA: data:image/jpeg;base64,${base64Image.substring(0, 100)}...] Extract visible text from resume image and return as plain text.`
            }
          ],
          temperature: 0.1,
          max_tokens: 3000
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 60000
        }
      );
      
      const extractedText = response.data.choices[0].message.content.trim();
      
      if (!extractedText || extractedText.length < 10) {
        throw new Error('No readable text found in image');
      }
      
      console.log('✅ NVIDIA OCR completed successfully');
      return {
        extractedText,
        sections: this.parseTextIntoSections(extractedText),
        confidence: 0.8,
        imageQuality: 'processed',
        issues: [],
        suggestions: [],
        processingMethod: 'nvidia_chat_ocr'
      };
      
    } catch (error) {
      console.error('❌ NVIDIA Vision processing failed:', error.message);
      throw new Error(`NVIDIA Vision OCR failed: ${error.message}`);
    }
  }
  
  buildVisionPrompt(options = {}) {
    return `Please perform OCR (Optical Character Recognition) on this resume image and extract all text content. Focus on:

1. **Text Extraction**: Extract ALL visible text with high accuracy
2. **Structure Preservation**: Maintain the logical structure and formatting
3. **Section Identification**: Identify resume sections (Contact, Summary, Experience, Education, Skills, etc.)
4. **Quality Assessment**: Note any quality issues with the image that might affect accuracy

Provide the result in the following JSON format:
{
  "extractedText": "Full extracted text content from the resume",
  "sections": {
    "contactInfo": "Name, phone, email, address if visible",
    "summary": "Professional summary or objective",
    "experience": "Work experience section",
    "education": "Education section",
    "skills": "Skills section",
    "additional": "Any other sections found"
  },
  "confidence": 0.95,
  "imageQuality": "excellent|good|fair|poor",
  "issues": ["Any issues found during OCR processing"],
  "suggestions": ["Suggestions for better image quality if needed"]
}

Be thorough and accurate in text extraction. If any text is unclear, indicate this in the issues array.`;
  }
  
  parseImageProcessingResult(response) {
    try {
      // Clean up the response to extract JSON
      let jsonStr = response.trim();
      
      if (jsonStr.startsWith('```json')) {
        jsonStr = jsonStr.replace(/```json\s*/, '').replace(/\s*```$/, '');
      } else if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```\s*/, '').replace(/\s*```$/, '');
      }
      
      const result = JSON.parse(jsonStr);
      
      // Validate the result structure
      if (!result.extractedText) {
        throw new Error('No extracted text found in response');
      }
      
      return {
        extractedText: result.extractedText || '',
        sections: result.sections || {},
        confidence: result.confidence || 0.5,
        imageQuality: result.imageQuality || 'fair',
        issues: result.issues || [],
        suggestions: result.suggestions || [],
        processingMethod: 'nvidia_vision_api'
      };
      
    } catch (error) {
      console.error('Error parsing image processing result:', error.message);
      throw new Error('Failed to parse OCR results');
    }
  }
  
  // Fallback OCR using Tesseract.js for local processing
  async fallbackOCR(base64Image) {
    try {
      console.log('📄 Using fallback OCR (Tesseract.js)...');
      
      const Tesseract = require('tesseract.js');
      
      // Convert base64 to buffer for Tesseract
      const imageBuffer = Buffer.from(base64Image, 'base64');
      
      console.log('🔍 Starting Tesseract OCR processing...');
      const { data: { text, confidence } } = await Tesseract.recognize(
        imageBuffer,
        'eng',
        {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              console.log(`Tesseract progress: ${Math.round(m.progress * 100)}%`);
            }
          }
        }
      );
      
      console.log(`✅ Tesseract OCR completed with ${confidence}% confidence`);
      
      if (!text || text.trim().length < 10) {
        throw new Error('Insufficient text extracted by Tesseract OCR');
      }
      
      return {
        extractedText: text,
        sections: this.parseTextIntoSections(text),
        confidence: confidence / 100, // Convert to 0-1 scale
        imageQuality: confidence > 80 ? 'good' : confidence > 60 ? 'fair' : 'poor',
        issues: confidence < 70 ? ['Low confidence OCR results - consider using a clearer image'] : [],
        suggestions: confidence < 70 ? ['Try uploading a clearer image with better lighting', 'Ensure text is sharp and readable'] : [],
        processingMethod: 'tesseract_fallback'
      };
      
    } catch (error) {
      console.error('Tesseract OCR failed:', error.message);
      throw new Error(`Tesseract fallback OCR failed: ${error.message}`);
    }
  }
  
  // Helper method to parse text into resume sections
  parseTextIntoSections(text) {
    const sections = {
      contactInfo: '',
      summary: '',
      experience: '',
      education: '',
      skills: '',
      additional: ''
    };
    
    const lines = text.split('\n').filter(line => line.trim());
    let currentSection = 'additional';
    
    for (const line of lines) {
      const lowerLine = line.toLowerCase().trim();
      
      // Detect section headers
      if (lowerLine.includes('experience') || lowerLine.includes('employment') || lowerLine.includes('work')) {
        currentSection = 'experience';
      } else if (lowerLine.includes('education') || lowerLine.includes('qualification')) {
        currentSection = 'education';
      } else if (lowerLine.includes('skill') || lowerLine.includes('technical') || lowerLine.includes('competenc')) {
        currentSection = 'skills';
      } else if (lowerLine.includes('summary') || lowerLine.includes('objective') || lowerLine.includes('profile')) {
        currentSection = 'summary';
      } else if (lowerLine.includes('@') || lowerLine.match(/\d{3}[-.\s]?\d{3}[-.\s]?\d{4}/)) {
        // Likely contact information (email or phone)
        currentSection = 'contactInfo';
      }
      
      sections[currentSection] += line + '\n';
    }
    
    // Clean up sections
    Object.keys(sections).forEach(key => {
      sections[key] = sections[key].trim();
    });
    
    return sections;
  }
  
  // Combined method that tries NVIDIA Vision first, then falls back to Tesseract
  async extractTextFromImage(imagePath, useNvidiaVision = true) {
    try {
      if (useNvidiaVision) {
        try {
          return await this.processResumeImage(imagePath);
        } catch (error) {
          console.warn('NVIDIA Vision processing failed, falling back to Tesseract:', error.message);
        }
      }
      
      // Fallback to Tesseract
      return await this.fallbackOCR(imagePath);
      
    } catch (error) {
      console.error('All OCR methods failed:', error.message);
      throw new Error('Unable to extract text from image. Please try a clearer image or upload a text document instead.');
    }
  }

  // Job Matching Analysis
  async analyzeJobMatch(resumeText, jobDescription) {
    try {
      console.log('🎯 Analyzing job match compatibility...');
      
      const matchPrompt = `Compare the following resume against the job description and provide a detailed matching analysis.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}

Provide analysis in JSON format:
{
  "matchScore": 75,
  "matchingSkills": ["Skills that match"],
  "missingSkills": ["Skills missing from resume"],
  "recommendations": ["Specific recommendations to improve match"]
}

Analyze:
- Technical skills alignment
- Experience level match
- Industry relevance
- Required qualifications
- Preferred qualifications
- Keywords match

Provide a match score from 0-100 and specific actionable recommendations.
Return only the JSON object.`;

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert recruiter who specializes in matching candidates to job requirements with precision and insight.'
            },
            {
              role: 'user',
              content: matchPrompt
            }
          ],
          temperature: 0.3,
          max_tokens: 1500
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          }
        }
      );
      
      const result = JSON.parse(response.data.choices[0].message.content);
      console.log('✅ Job matching analysis completed');
      return result;
      
    } catch (error) {
      console.error('❌ Job matching analysis failed:', error.message);
      return {
        matchScore: 50,
        matchingSkills: [],
        missingSkills: [],
        recommendations: ['Manual job matching review recommended']
      };
    }
  }

  // Generate interview questions for the interview service
  async generateQuestions(topics, difficulty = 'medium', mode = 'mcq', questionCount = 12, timePerQuestion = 90) {
    try {
      console.log(`📋 Generating ${questionCount} questions in ${mode} mode for topics: ${topics.join(', ')}`);
      console.log(`🎯 Difficulty: ${difficulty}, Time per question: ${timePerQuestion}s`);
      
      const prompt = this.buildInterviewQuestionPrompt(topics, difficulty, mode, questionCount, timePerQuestion);
      
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: `You are an expert AI interview question generator specializing in technical interviews. Generate high-quality, realistic interview questions that test practical knowledge and problem-solving skills.

Key Requirements:
- Questions should be appropriate for the specified difficulty level
- Each question should be clear and unambiguous
- For MCQ questions, provide exactly 4 options with only one correct answer
- For written questions, provide clear evaluation criteria
- Always return valid JSON format only
- Questions should test understanding, not just memorization`
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: 0.7, // Balanced creativity and consistency
          top_p: 0.9,
          max_tokens: 4096,
          stream: false
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      console.log(`✅ Generated ${questionCount} interview questions successfully`);
      const generatedContent = response.data.choices[0].message.content;
      return this.parseInterviewQuestionsResponse(generatedContent, mode);
      
    } catch (error) {
      console.error('❌ Error generating interview questions with NVIDIA NIM API:');
      console.error('Error message:', error.message);
      
      if (error.response) {
        console.error('HTTP Status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      
      throw new Error(`Failed to generate interview questions: ${error.message}`);
    }
  }

  buildInterviewQuestionPrompt(topics, difficulty, mode, questionCount, timePerQuestion) {
    const topicsList = topics.join(', ');
    const timeGuide = mode === 'mcq' ? 'Quick selection' : `${Math.floor(timePerQuestion / 60)} minutes thinking time`;
    
    let modeInstructions = '';
    let jsonStructure = '';
    
    if (mode === 'mcq') {
      modeInstructions = `Generate multiple-choice questions with exactly 4 options (A, B, C, D). Only ONE option should be correct.`;
      jsonStructure = `{
    "id": 1,
    "topic": "Relevant topic from the list",
    "type": "mcq",
    "question": "What is the purpose of...?",
    "options": [
      "Option A text",
      "Option B text", 
      "Option C text",
      "Option D text"
    ],
    "correct_answer": "Option A text",
    "time_limit_sec": ${timePerQuestion}
  }`;
    } else if (mode === 'written') {
      modeInstructions = `Generate open-ended written questions that require explanatory answers.`;
      jsonStructure = `{
    "id": 1,
    "topic": "Relevant topic from the list",
    "type": "written",
    "question": "Explain how you would implement...?",
    "evaluation_criteria": [
      "Understanding of core concepts",
      "Practical implementation approach",
      "Consideration of edge cases"
    ],
    "time_limit_sec": ${timePerQuestion}
  }`;
    }
    
    return `Generate ${questionCount} ${difficulty}-level interview questions covering these topics: ${topicsList}

🎯 REQUIREMENTS:
${modeInstructions}
- Difficulty level: ${difficulty}
- Time per question: ${timeGuide}
- Questions should be practical and test real understanding
- Cover different aspects of the topics
- Questions should be interview-appropriate (professional context)

📚 TOPIC FOCUS:
Create questions that test:
- Core concepts and principles
- Practical application and implementation
- Problem-solving approaches
- Best practices and common patterns
- Real-world scenarios

🏗️ DIFFICULTY GUIDELINES:
${difficulty === 'easy' ? 
  '- Focus on fundamental concepts and basic usage\n- Straightforward scenarios\n- Common patterns and practices' :
  difficulty === 'medium' ? 
  '- Mix of basic and intermediate concepts\n- Some problem-solving scenarios\n- Practical application questions' :
  '- Advanced concepts and edge cases\n- Complex problem-solving\n- Architecture and design decisions'
}

Return ONLY a valid JSON array with this exact structure:
[
  ${jsonStructure}
]

IMPORTANT:
- Generate exactly ${questionCount} questions
- Each question must have a unique sequential ID (1, 2, 3, ...)
- For MCQ: correct_answer should be the exact text of the correct option
- For written: include 3-4 evaluation criteria
- All questions should be relevant to the specified topics
- Return only the JSON array, no additional text or formatting.`;
  }

  parseInterviewQuestionsResponse(content, mode) {
    try {
      // Clean up the response content
      let cleanContent = content.trim();
      
      // Remove any markdown code blocks
      cleanContent = cleanContent.replace(/```json\s*/g, '').replace(/\s*```/g, '');
      
      // Remove any text before the JSON array
      const jsonStart = cleanContent.indexOf('[');
      const jsonEnd = cleanContent.lastIndexOf(']') + 1;
      
      if (jsonStart === -1 || jsonEnd === 0) {
        throw new Error('No JSON array found in response');
      }
      
      const jsonContent = cleanContent.substring(jsonStart, jsonEnd);
      const questions = JSON.parse(jsonContent);
      
      // Validate and normalize the questions
      const validatedQuestions = questions.map((q, index) => {
        const question = {
          id: q.id || (index + 1),
          topic: q.topic || 'General',
          type: mode,
          question: q.question,
          time_limit_sec: q.time_limit_sec || 90
        };
        
        if (mode === 'mcq') {
          question.options = q.options || [];
          question.correct_answer = q.correct_answer || q.options?.[0];
          
          // Validate MCQ structure
          if (!question.options || question.options.length !== 4) {
            throw new Error(`MCQ question ${question.id} must have exactly 4 options`);
          }
          if (!question.correct_answer || !question.options.includes(question.correct_answer)) {
            throw new Error(`MCQ question ${question.id} has invalid correct answer`);
          }
        } else if (mode === 'written') {
          question.evaluation_criteria = q.evaluation_criteria || ['Understanding of concepts', 'Implementation approach', 'Clarity of explanation'];
          
          // Validate written question structure
          if (!question.evaluation_criteria || question.evaluation_criteria.length < 2) {
            throw new Error(`Written question ${question.id} must have evaluation criteria`);
          }
        }
        
        return question;
      });
      
      console.log(`✅ Parsed and validated ${validatedQuestions.length} interview questions`);
      return validatedQuestions;
      
    } catch (error) {
      console.error('❌ Error parsing interview questions response:', error.message);
      console.error('Raw content:', content.substring(0, 500));
      
      // Return fallback questions to prevent complete failure
      return this.generateFallbackQuestions(mode, 6); // Return fewer fallback questions
    }
  }

  generateFallbackQuestions(mode, count = 6) {
    console.log(`🔄 Generating ${count} fallback ${mode} questions`);
    
    const fallbackQuestions = [];
    
    for (let i = 1; i <= count; i++) {
      if (mode === 'mcq') {
        fallbackQuestions.push({
          id: i,
          topic: 'General Programming',
          type: 'mcq',
          question: `What is a key principle in software development? (Question ${i})`,
          options: [
            'Writing complex code',
            'Code reusability and maintainability',
            'Using as many features as possible',
            'Avoiding documentation'
          ],
          correct_answer: 'Code reusability and maintainability',
          time_limit_sec: 90
        });
      } else {
        fallbackQuestions.push({
          id: i,
          topic: 'General Programming',
          type: 'written',
          question: `Explain a programming concept you are familiar with and how you would apply it in a real project. (Question ${i})`,
          evaluation_criteria: [
            'Understanding of the concept',
            'Practical application examples',
            'Clear explanation and communication'
          ],
          time_limit_sec: 300
        });
      }
    }
    
    return fallbackQuestions;
  }

  // Check cache for response
  getCachedResponse(cacheKey) {
    const cached = this.responseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      console.log('📦 Using cached response');
      return cached.response;
    }
    return null;
  }

  // Set response in cache
  setCachedResponse(cacheKey, response) {
    this.responseCache.set(cacheKey, {
      response: response,
      timestamp: Date.now()
    });
  }

  // Generate cache key from messages
  generateCacheKey(messages, options) {
    const key = JSON.stringify({
      messages: messages.slice(-3), // Only use last 3 messages for key
      model: options.model || this.defaultModel,
      temperature: options.temperature || 0.7
    });
    return Buffer.from(key).toString('base64').substring(0, 50);
  }

  // Enhanced generateResponse with caching, retry logic, and fallback models
  async generateResponse(messages, options = {}) {
    const {
      model = this.defaultModel,
      maxTokens = 1000,
      temperature = 0.7,
      stream = false,
      useCache = true,
      retryCount = 0
    } = options;

    // Generate cache key and check cache
    const cacheKey = this.generateCacheKey(messages, options);
    if (useCache) {
      const cachedResponse = this.getCachedResponse(cacheKey);
      if (cachedResponse) {
        return cachedResponse;
      }
    }

    console.log(`🤖 Generating AI response with ${messages.length} messages (attempt ${retryCount + 1})`);
    console.log(`🔧 Using model: ${model}, temperature: ${temperature}, maxTokens: ${maxTokens}`);

    try {
      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: model,
          messages: messages,
          temperature: temperature,
          max_tokens: maxTokens,
          top_p: 0.9,
          stream: stream
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );
      
      const content = response.data.choices[0].message.content;
      console.log('✅ AI response generated successfully');
      
      const result = {
        success: true,
        data: {
          content: content,
          model: model,
          confidence: 0.8,
          cached: false
        }
      };
      
      // Cache successful response
      if (useCache) {
        this.setCachedResponse(cacheKey, result);
      }
      
      return result;
      
    } catch (error) {
      console.error(`❌ Error generating AI response (attempt ${retryCount + 1}):`, error.message);
      
      if (error.response) {
        console.error('HTTP Status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
      
      // Implement retry logic with fallback models
      if (retryCount < this.maxRetries - 1) {
        let fallbackModel = model;
        
        // Try fallback model on timeout/server errors
        if (error.code === 'ECONNABORTED' || (error.response && error.response.status >= 500)) {
          fallbackModel = retryCount === 0 ? this.fallbackModel : this.fastModel;
          console.log(`🔄 Retrying with fallback model: ${fallbackModel}`);
        }
        
        // Add exponential backoff delay
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        console.log(`⏱️ Waiting ${delay}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        
        return this.generateResponse(messages, {
          ...options,
          model: fallbackModel,
          retryCount: retryCount + 1,
          useCache: false // Don't use cache on retries
        });
      }
      
      // All retries failed, return fallback response
      console.error(`❌ All ${this.maxRetries} attempts failed. Providing fallback response.`);
      return {
        success: false,
        error: error.message,
        fallbackResponse: {
          success: true,
          data: {
            content: "I apologize, but I'm experiencing temporary difficulties. Please try asking your question again in a moment, or try rephrasing it.",
            model: 'fallback',
            confidence: 0.3,
            cached: false,
            fallback: true
          }
        }
      };
    }
  }
}

module.exports = new NvidiaService();
