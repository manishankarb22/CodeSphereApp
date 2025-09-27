const Topic = require('../models/Topic');
const Module = require('../models/Module');
const Quiz = require('../models/Quiz');
const nvidiaService = require('./nvidiaService');
const { v4: uuidv4 } = require('uuid');

class AIQuizService {
  constructor() {
    console.log('🧠 AI Quiz Service initialized with NVIDIA NIM integration');
  }

  // Generate quiz for a topic
  async generateTopicQuiz(topicId, options = {}) {
    try {
      const startTime = Date.now();

      // Get topic and modules
      const topic = await Topic.findById(topicId).populate('createdBy', 'name');
      if (!topic) {
        throw new Error('Topic not found');
      }

      const modules = await Module.find({ 
        topicId: topic._id, 
        status: 'published' 
      }).sort({ order: 1 });

      if (modules.length === 0) {
        throw new Error('No modules found for this topic');
      }

      // Prepare content for AI processing
      const contentSummary = this.prepareContentSummary(topic, modules);

      // Generate quiz configuration
      const quizConfig = {
        questionsCount: options.questionsCount || topic.quizSettings?.questionsCount || 10,
        difficulty: options.difficulty || 'mixed',
        timeLimit: options.timeLimit || topic.quizSettings?.timeLimit || 30,
        passingScore: 70, // Always use 70% passing score
        randomizeQuestions: topic.quizSettings?.randomizeQuestions || true,
        randomizeOptions: topic.quizSettings?.randomizeOptions || true,
        allowRetakes: topic.quizSettings?.allowRetakes || true,
        maxRetakes: topic.quizSettings?.maxRetakes || 3,
        showCorrectAnswers: topic.quizSettings?.showCorrectAnswers || true,
        showScoreImmediately: topic.quizSettings?.showScoreImmediately || true
      };

      // Generate questions using NVIDIA NIM API with uniqueness parameters
      const questions = await nvidiaService.generateQuizQuestions(
        topic.title,
        contentSummary,
        quizConfig.questionsCount,
        {
          attemptNumber: options.attemptNumber || 1,
          variationSeed: options.variationSeed || Date.now(),
          userId: options.userId,
          difficulty: options.difficulty || 'mixed'
        }
      );

      const generationTime = Date.now() - startTime;

      // Create quiz record
      const quiz = new Quiz({
        topicId: topic._id,
        title: `${topic.title} - Assessment Quiz`,
        description: `Comprehensive quiz covering all modules in ${topic.title}`,
        config: quizConfig,
        questions: questions,
        aiGeneration: {
          model: 'qwen/qwen3-coder-480b-a35b-instruct',
          prompt: `Generated quiz for ${topic.title} with ${quizConfig.questionsCount} questions`,
          generatedAt: new Date(),
          generationTime,
          tokensUsed: null,
          cost: null,
          version: '2.0',
          temperature: 0.7,
          topP: 0.8,
          maxTokens: 4096
        },
        status: 'generated'
      });

      await quiz.save();

      return {
        success: true,
        quiz,
        generationTime,
        questionsGenerated: questions.length,
        tokensUsed: null
      };

    } catch (error) {
      console.error('Error generating quiz:', error);
      throw new Error(`Failed to generate quiz: ${error.message}`);
    }
  }

  // Generate quiz for specific modules
  async generateModuleQuiz(moduleIds, options = {}) {
    try {
      const startTime = Date.now();

      const modules = await Module.find({ 
        _id: { $in: moduleIds },
        status: 'published' 
      }).populate('topicId');

      if (modules.length === 0) {
        throw new Error('No modules found');
      }

      const topic = modules[0].topicId;
      const contentSummary = this.prepareModulesContentSummary(modules);

      const quizConfig = {
        questionsCount: options.questionsCount || Math.min(10, modules.length * 2),
        difficulty: options.difficulty || 'mixed',
        timeLimit: options.timeLimit || 20,
        passingScore: options.passingScore || 70,
        ...options
      };

      const prompt = this.createModuleQuizPrompt(modules, contentSummary, quizConfig);
      let response;
      try {
        console.log('Generating quiz with prompt length:', prompt.length);
        response = await this.callNvidiaNIM(prompt, {
          temperature: 0.7,
          max_tokens: 2000 // Reduced token limit for better reliability
        });
        
        console.log('Raw API response:', JSON.stringify(response, null, 2));
      } catch (error) {
        console.error('Error generating quiz:', error);
        throw new Error(`Failed to generate quiz: ${error.message}`);
      }

      const generationTime = Date.now() - startTime;

      // Parse the AI response
      let quizData;
      try {
        // If response.content is already an object (from callNvidiaNIM), use it directly
        const content = typeof response.content === 'string' ? response.content : JSON.stringify(response.content);
        quizData = this.parseAIResponse(content);
      } catch (parseError) {
        console.error('Error parsing quiz response:', parseError);
        console.error('Response content:', response?.content);
        throw new Error('Failed to parse quiz response. The response format was invalid.');
      }

      const quiz = new Quiz({
        topicId: topic._id,
        title: `Module Quiz - ${modules.map(m => m.title).join(', ')}`,
        description: `Quiz covering selected modules`,
        config: quizConfig,
        questions: quizData.questions.map((q, index) => ({
          id: uuidv4(),
          question: q.question,
          type: q.type || 'single_choice',
          options: q.options.map((opt, optIndex) => ({
            id: `opt_${index}_${optIndex}`,
            text: opt.text,
            isCorrect: opt.isCorrect
          })),
          correctAnswer: q.options.find(opt => opt.isCorrect)?.text || q.options[0].text,
          explanation: q.explanation,
          points: q.points || 1,
          difficulty: q.difficulty || 'medium',
          tags: q.tags || [],
          generatedFrom: {
            moduleId: modules.length === 1 ? modules[0]._id : null,
            content: contentSummary.substring(0, 500),
            aiModel: this.model,
            prompt: prompt.substring(0, 200)
          }
        })),
        aiGeneration: {
          model: this.model,
          prompt: prompt,
          generatedAt: new Date(),
          generationTime,
          tokensUsed: response.usage?.total_tokens || 0,
          cost: this.calculateCost(response.usage?.total_tokens || 0),
          version: '1.0'
        },
        status: 'generated'
      });

      await quiz.save();

      return {
        success: true,
        quiz,
        generationTime,
        tokensUsed: response.usage?.total_tokens || 0
      };

    } catch (error) {
      console.error('Error generating module quiz:', error);
      throw new Error(`Failed to generate module quiz: ${error.message}`);
    }
  }

  // Prepare content summary from topic and modules
  prepareContentSummary(topic, modules) {
    let summary = `Topic: ${topic.title}\n`;
    summary += `Description: ${topic.description}\n`;
    summary += `Category: ${topic.category}\n`;
    summary += `Difficulty: ${topic.difficulty}\n\n`;

    summary += `Modules:\n`;
    modules.forEach((module, index) => {
      summary += `${index + 1}. ${module.title} (${module.type})\n`;
      summary += `   Description: ${module.description}\n`;
      
      if (module.content.introText) {
        summary += `   Introduction: ${module.content.introText.substring(0, 200)}\n`;
      }
      
      if (module.content.keyPoints && module.content.keyPoints.length > 0) {
        summary += `   Key Points: ${module.content.keyPoints.join(', ')}\n`;
      }
      
      if (module.content.videos && module.content.videos.length > 0) {
        summary += `   Videos: ${module.content.videos.map(v => v.title).join(', ')}\n`;
      }
      
      if (module.content.documents && module.content.documents.length > 0) {
        summary += `   Documents: ${module.content.documents.map(d => d.title).join(', ')}\n`;
      }
      
      summary += '\n';
    });

    return summary;
  }

  // Prepare content summary for specific modules
  prepareModulesContentSummary(modules) {
    let summary = '';
    modules.forEach((module, index) => {
      summary += `Module ${index + 1}: ${module.title}\n`;
      summary += `Type: ${module.type}\n`;
      summary += `Description: ${module.description}\n`;
      
      if (module.content.introText) {
        summary += `Content: ${module.content.introText.substring(0, 300)}\n`;
      }
      
      if (module.content.keyPoints) {
        summary += `Key Points: ${module.content.keyPoints.join(', ')}\n`;
      }
      
      summary += '\n';
    });
    
    return summary;
  }

  // Create AI prompt for quiz generation
  createQuizPrompt(topic, contentSummary, config) {
    return `You are an expert educational content creator tasked with creating high-quality multiple-choice questions. Generate a comprehensive quiz based on the following content.

=== LEARNING CONTENT ===
${contentSummary}

=== QUIZ SPECIFICATIONS ===
• Number of questions: ${config.questionsCount}
• Difficulty distribution: ${config.difficulty === 'mixed' ? '30% easy, 50% medium, 20% hard' : config.difficulty}
• Question type: Multiple choice (4 options each)
• Format: Single correct answer per question

=== QUALITY REQUIREMENTS ===
• Questions must directly relate to the provided content
• Cover different learning objectives (knowledge, comprehension, application, analysis)
• Options should be distinct and plausible
• Incorrect options should be realistic distractors, not obviously wrong
• Each question must have clear, unambiguous wording
• Explanations should be educational and reference the content

=== STRICT JSON FORMAT ===
Respond with ONLY valid JSON in this exact structure:
{
  "questions": [
    {
      "question": "Clear, specific question text",
      "type": "single_choice",
      "options": [
        {"text": "Option A text", "isCorrect": false},
        {"text": "Option B text", "isCorrect": true},
        {"text": "Option C text", "isCorrect": false},
        {"text": "Option D text", "isCorrect": false}
      ],
      "explanation": "Detailed explanation of why the correct answer is right and others are wrong",
      "difficulty": "easy|medium|hard",
      "points": 1,
      "tags": ["relevant", "topic", "keywords"]
    }
  ]
}

=== CRITICAL INSTRUCTIONS ===
• Return ONLY the JSON object - no additional text, comments, or formatting
• Each question must have exactly 4 options
• Exactly 1 option must be marked as correct (isCorrect: true)
• All other options must be marked as incorrect (isCorrect: false)
• Ensure proper JSON syntax with correct quotes and commas

Generate the quiz now:`;
  }

  // Create AI prompt for module-specific quiz
  createModuleQuizPrompt(modules, contentSummary, config) {
    return `Generate a focused quiz for the following modules:

MODULES CONTENT:
${contentSummary}

REQUIREMENTS:
- Generate ${config.questionsCount} questions
- Focus specifically on the provided modules
- Difficulty: ${config.difficulty}
- Each question should have 4 options with 1 correct answer
- Include explanations

Return only a JSON object with the questions array as specified in the previous format.`;
  }

  // Call NVIDIA NIM API using OpenAI SDK with proper reasoning_content handling
  async callNvidiaNIM(prompt, options = {}) {
    if (!this.nvidiaApiKey) {
      console.warn('NVIDIA NIM API key not configured, using fallback quiz generation');
      return this.generateFallbackQuiz(options?.questionsCount || 10);
    }

    try {
      const modelId = options.model || this.model;
      
      console.log('Calling NVIDIA NIM API with model:', modelId);
      
      // Create focused messages for quiz generation
      const messages = [
        {
          role: 'system',
          content: 'You are an expert educational content creator. Generate quiz questions in valid JSON format only. No explanatory text, just the JSON object.'
        },
        {
          role: 'user',
          content: prompt
        }
      ];

      console.log('Sending request to NVIDIA NIM API...');
      
      // Add timeout
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 180000); // 3 minute timeout

      try {
        // Use streaming to handle reasoning_content properly
        const completion = await this.openai.chat.completions.create({
          model: modelId,
          messages: messages,
          temperature: options.temperature || 0.7,
          top_p: 0.8,
          max_tokens: options.max_tokens || 4096,
          stream: true
        }, {
          signal: controller.signal
        });

        clearTimeout(timeout);
        
        console.log('Received streaming response from NVIDIA NIM API');
        
        let content = '';
        
        // Process streaming response following your example
        for await (const chunk of completion) {
          if (chunk.choices[0].delta.content !== null) {
            content += chunk.choices[0].delta.content;
          }
        }
        
        console.log('Streaming complete. Content length:', content.length);
        
        // Use the collected content
        if (!content || !content.trim()) {
          console.warn('No content received from API, using fallback');
          return this.generateFallbackQuiz(options?.questionsCount || 10);
        }
        
        const finalContent = content.trim();
        console.log('Using streamed content');
        
        // Extract JSON if mixed with other text
        let jsonContent = finalContent;
        const jsonMatch = finalContent.match(/\{[\s\S]*\}/);
        if (jsonMatch && jsonMatch[0].length < finalContent.length) {
          jsonContent = jsonMatch[0];
          console.log('Extracted JSON from mixed content');
        }

        // Parse and validate JSON
        try {
          const parsedContent = JSON.parse(jsonContent);
          
          // Validate the structure
          if (!parsedContent.questions || !Array.isArray(parsedContent.questions)) {
            console.warn('Invalid JSON structure, using fallback');
            return this.generateFallbackQuiz(options?.questionsCount || 10);
          }
          
          console.log(`Successfully parsed ${parsedContent.questions.length} questions from API`);
          
          return {
            content: parsedContent,
            usage: { total_tokens: 0 } // Streaming doesn't provide exact token count
          };
        } catch (parseError) {
          console.error('Failed to parse API response as JSON:', parseError.message);
          console.error('Raw content (first 500 chars):', finalContent.substring(0, 500));
          
          // Try to extract partial JSON
          try {
            const partialJsonMatch = finalContent.match(/\{[\s\S]*"questions"[\s\S]*\]/); 
            if (partialJsonMatch) {
              const partialJson = partialJsonMatch[0] + '}';
              const parsed = JSON.parse(partialJson);
              if (parsed.questions && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
                console.log('Successfully recovered partial JSON');
                return {
                  content: parsed,
                  usage: { total_tokens: 0 }
                };
              }
            }
          } catch (partialError) {
            console.log('Could not recover partial JSON');
          }
          
          // Use fallback as last resort
          console.warn('Using fallback quiz due to JSON parsing failure');
          return this.generateFallbackQuiz(options?.questionsCount || 10);
        }

      } catch (requestError) {
        clearTimeout(timeout);
        
        if (requestError.name === 'AbortError') {
          console.error('Request timed out after 3 minutes');
        } else {
          console.error('NVIDIA NIM API request failed:', {
            error: requestError.message,
            status: requestError.status,
            code: requestError.code
          });
        }
        
        // Use fallback on any request error
        console.warn('Using fallback quiz due to API request failure');
        return this.generateFallbackQuiz(options?.questionsCount || 10);
      }

    } catch (error) {
      console.error('Error in callNvidiaNIM:', error.message);
      // Always fall back to working quiz
      return this.generateFallbackQuiz(options?.questionsCount || 10);
    }
  }

  // Parse and validate AI response
  parseAIResponse(content) {
    try {
      // Handle both string and object content
      let data;
      if (typeof content === 'string') {
        data = JSON.parse(content);
      } else if (typeof content === 'object' && content !== null) {
        data = content;
      } else {
        throw new Error('Invalid content type: must be string or object');
      }
      
      if (!data.questions || !Array.isArray(data.questions)) {
        throw new Error('Invalid response format: questions array not found');
      }

      // Validate each question
      data.questions.forEach((question, index) => {
        if (!question.question) {
          throw new Error(`Question ${index + 1}: Missing question text`);
        }
        
        if (!question.options || !Array.isArray(question.options)) {
          throw new Error(`Question ${index + 1}: Missing or invalid options`);
        }
        
        if (question.options.length < 2) {
          throw new Error(`Question ${index + 1}: Must have at least 2 options`);
        }
        
        const correctOptions = question.options.filter(opt => opt.isCorrect);
        if (correctOptions.length !== 1) {
          throw new Error(`Question ${index + 1}: Must have exactly 1 correct answer`);
        }
        
        // Set default values
        question.type = question.type || 'single_choice';
        question.difficulty = question.difficulty || 'medium';
        question.points = question.points || 1;
        question.tags = question.tags || [];
      });

      return data;

    } catch (error) {
      console.error('Failed to parse AI response:', typeof content === 'string' ? content.substring(0, 200) : JSON.stringify(content).substring(0, 200));
      throw new Error(`Invalid AI response format: ${error.message}`);
    }
  }

  // Calculate API cost (approximate)
  calculateCost(tokens) {
    // GPT-4 pricing (as of 2024): $0.03 per 1K prompt tokens, $0.06 per 1K completion tokens
    // This is a rough estimate
    const costPerToken = 0.00006; // Average cost per token
    return Math.round(tokens * costPerToken * 100) / 100; // Round to 2 decimal places
  }

  // Regenerate specific questions
  async regenerateQuestions(quizId, questionIds, options = {}) {
    try {
      const quiz = await Quiz.findById(quizId).populate('topicId');
      if (!quiz) {
        throw new Error('Quiz not found');
      }

      const questionsToRegenerate = quiz.questions.filter(q => 
        questionIds.includes(q.id)
      );

      if (questionsToRegenerate.length === 0) {
        throw new Error('No questions found to regenerate');
      }

      // Get topic content for context
      const modules = await Module.find({ 
        topicId: quiz.topicId._id, 
        status: 'published' 
      });
      
      const contentSummary = this.prepareContentSummary(quiz.topicId, modules);

      const prompt = `Based on the following content, regenerate ${questionsToRegenerate.length} new questions to replace existing ones:

CONTENT:
${contentSummary}

CURRENT QUESTIONS TO REPLACE:
${questionsToRegenerate.map(q => `- ${q.question}`).join('\n')}

REQUIREMENTS:
- Generate ${questionsToRegenerate.length} completely new questions
- Different topics/concepts than the existing ones
- Same format as specified before
- Maintain same difficulty distribution

Return JSON with questions array:`;

      const response = await this.callNvidiaNIM(prompt);
      const newQuestions = this.parseAIResponse(response.content);

      // Replace questions in quiz
      questionIds.forEach((questionId, index) => {
        const questionIndex = quiz.questions.findIndex(q => q.id === questionId);
        if (questionIndex !== -1 && newQuestions.questions[index]) {
          const newQuestion = newQuestions.questions[index];
          quiz.questions[questionIndex] = {
            id: questionId, // Keep same ID
            question: newQuestion.question,
            type: newQuestion.type || 'single_choice',
            options: newQuestion.options.map((opt, optIndex) => ({
              id: `opt_${questionIndex}_${optIndex}`,
              text: opt.text,
              isCorrect: opt.isCorrect
            })),
            correctAnswer: newQuestion.options.find(opt => opt.isCorrect)?.text,
            explanation: newQuestion.explanation,
            points: newQuestion.points || 1,
            difficulty: newQuestion.difficulty || 'medium',
            tags: newQuestion.tags || [],
            generatedFrom: {
              moduleId: null,
              content: contentSummary.substring(0, 500),
              aiModel: this.model,
              prompt: prompt.substring(0, 200)
            }
          };
        }
      });

      quiz.aiGeneration.generatedAt = new Date();
      await quiz.save();

      return {
        success: true,
        quiz,
        regeneratedQuestions: questionIds.length
      };

    } catch (error) {
      console.error('Error regenerating questions:', error);
      throw new Error(`Failed to regenerate questions: ${error.message}`);
    }
  }

  // Validate quiz quality
  async validateQuiz(quizId) {
    try {
      const quiz = await Quiz.findById(quizId);
      if (!quiz) {
        throw new Error('Quiz not found');
      }

      const issues = [];
      
      // Check question count
      if (quiz.questions.length < 5) {
        issues.push('Quiz has too few questions (minimum 5 required)');
      }
      
      if (quiz.questions.length > 50) {
        issues.push('Quiz has too many questions (maximum 50 allowed)');
      }

      // Check each question
      quiz.questions.forEach((question, index) => {
        const questionNum = index + 1;
        
        // Check question length
        if (question.question.length < 10) {
          issues.push(`Question ${questionNum}: Too short`);
        }
        
        if (question.question.length > 500) {
          issues.push(`Question ${questionNum}: Too long`);
        }
        
        // Check options
        if (question.options.length < 2) {
          issues.push(`Question ${questionNum}: Too few options`);
        }
        
        if (question.options.length > 6) {
          issues.push(`Question ${questionNum}: Too many options`);
        }
        
        // Check correct answers
        const correctCount = question.options.filter(opt => opt.isCorrect).length;
        if (correctCount !== 1) {
          issues.push(`Question ${questionNum}: Must have exactly one correct answer (found ${correctCount})`);
        }
        
        // Check option lengths
        question.options.forEach((option, optIndex) => {
          if (option.text.length > 200) {
            issues.push(`Question ${questionNum}, Option ${optIndex + 1}: Too long`);
          }
        });
        
        // Check explanation
        if (!question.explanation || question.explanation.length < 10) {
          issues.push(`Question ${questionNum}: Missing or insufficient explanation`);
        }
      });

      // Check difficulty distribution
      const difficulties = quiz.questions.map(q => q.difficulty);
      const easyCount = difficulties.filter(d => d === 'easy').length;
      const mediumCount = difficulties.filter(d => d === 'medium').length;
      const hardCount = difficulties.filter(d => d === 'hard').length;
      
      const total = quiz.questions.length;
      if (easyCount / total < 0.2 || easyCount / total > 0.4) {
        issues.push('Imbalanced difficulty: Easy questions should be 20-40% of total');
      }
      
      if (hardCount / total > 0.3) {
        issues.push('Too many hard questions: Should not exceed 30% of total');
      }

      const quality = {
        isValid: issues.length === 0,
        issues,
        score: Math.max(0, 100 - (issues.length * 10)), // Deduct 10 points per issue
        recommendations: this.generateRecommendations(quiz, issues)
      };

      // Update quiz quality
      quiz.quality.reviewScore = Math.ceil(quality.score / 20); // Convert to 1-5 scale
      quiz.quality.reviewComments = issues.join('; ');
      quiz.quality.isApproved = quality.isValid;
      await quiz.save();

      return quality;

    } catch (error) {
      console.error('Error validating quiz:', error);
      throw new Error(`Failed to validate quiz: ${error.message}`);
    }
  }

  // Generate recommendations for quiz improvement
  generateRecommendations(quiz, issues) {
    const recommendations = [];
    
    if (issues.some(issue => issue.includes('Too short'))) {
      recommendations.push('Add more detail to questions to make them clearer');
    }
    
    if (issues.some(issue => issue.includes('Too long'))) {
      recommendations.push('Simplify questions and options for better readability');
    }
    
    if (issues.some(issue => issue.includes('explanation'))) {
      recommendations.push('Add comprehensive explanations to help learners understand correct answers');
    }
    
    if (issues.some(issue => issue.includes('difficulty'))) {
      recommendations.push('Rebalance question difficulties: aim for 30% easy, 50% medium, 20% hard');
    }
    
    if (issues.some(issue => issue.includes('correct answer'))) {
      recommendations.push('Ensure each question has exactly one correct answer');
    }
    
    return recommendations;
  }

  // Generate fallback quiz when AI API fails
  generateFallbackQuiz(questionsCount = 10) {
    console.log(`Generating fallback quiz with ${questionsCount} questions`);
    
    const fallbackQuestions = [
      {
        question: "Which of the following is NOT an advantage of React Native?",
        type: "single_choice",
        options: [
          {"text": "Hot reloading", "isCorrect": false},
          {"text": "Cross-platform development", "isCorrect": false},
          {"text": "Direct access to native modules", "isCorrect": false},
          {"text": "Requires separate codebases for iOS and Android", "isCorrect": true}
        ],
        explanation: "React Native allows you to write code once and deploy to both iOS and Android, so it does NOT require separate codebases.",
        difficulty: "easy",
        points: 1,
        tags: ["react-native", "introduction"]
      },
      {
        question: "Which React Native component is used to display text?",
        type: "single_choice",
        options: [
          {"text": "Text", "isCorrect": true},
          {"text": "Label", "isCorrect": false},
          {"text": "Paragraph", "isCorrect": false},
          {"text": "Span", "isCorrect": false}
        ],
        explanation: "The Text component is the built-in React Native component for displaying text content.",
        difficulty: "easy",
        points: 1,
        tags: ["components", "text"]
      },
      {
        question: "Which component is used as a container for other components in React Native?",
        type: "single_choice",
        options: [
          {"text": "View", "isCorrect": true},
          {"text": "Container", "isCorrect": false},
          {"text": "Box", "isCorrect": false},
          {"text": "Div", "isCorrect": false}
        ],
        explanation: "View is the fundamental container component in React Native, similar to a div in web development.",
        difficulty: "easy",
        points: 1,
        tags: ["components", "view"]
      },
      {
        question: "Which Flexbox property is used to align items along the cross axis?",
        type: "single_choice",
        options: [
          {"text": "justifyContent", "isCorrect": false},
          {"text": "alignItems", "isCorrect": true},
          {"text": "flexWrap", "isCorrect": false},
          {"text": "flexDirection", "isCorrect": false}
        ],
        explanation: "alignItems controls the alignment of items along the cross axis, while justifyContent controls alignment along the main axis.",
        difficulty: "medium",
        points: 1,
        tags: ["styling", "flexbox"]
      },
      {
        question: "Which React Navigation component is used for a stack of screens where users can navigate back?",
        type: "single_choice",
        options: [
          {"text": "TabNavigator", "isCorrect": false},
          {"text": "StackNavigator", "isCorrect": true},
          {"text": "DrawerNavigator", "isCorrect": false},
          {"text": "SwitchNavigator", "isCorrect": false}
        ],
        explanation: "StackNavigator creates a stack of screens where each new screen is placed on top of the stack and users can navigate back.",
        difficulty: "medium",
        points: 1,
        tags: ["navigation", "stack"]
      },
      {
        question: "Which state management approach is best suited for small to medium apps with simple state needs?",
        type: "single_choice",
        options: [
          {"text": "Redux", "isCorrect": false},
          {"text": "Context API", "isCorrect": true},
          {"text": "MobX", "isCorrect": false},
          {"text": "Recoil", "isCorrect": false}
        ],
        explanation: "Context API is built into React and is perfect for small to medium apps without the complexity of Redux.",
        difficulty: "medium",
        points: 1,
        tags: ["state-management", "context"]
      },
      {
        question: "On Android, which module is used to request camera permissions?",
        type: "single_choice",
        options: [
          {"text": "PermissionsAndroid", "isCorrect": true},
          {"text": "Camera", "isCorrect": false},
          {"text": "react-native-permissions", "isCorrect": false},
          {"text": "NativeModules", "isCorrect": false}
        ],
        explanation: "PermissionsAndroid is the React Native module specifically for handling Android permissions.",
        difficulty: "medium",
        points: 1,
        tags: ["permissions", "android"]
      },
      {
        question: "Which tool is used for end-to-end testing in React Native?",
        type: "single_choice",
        options: [
          {"text": "Jest", "isCorrect": false},
          {"text": "Enzyme", "isCorrect": false},
          {"text": "Detox", "isCorrect": true},
          {"text": "React Testing Library", "isCorrect": false}
        ],
        explanation: "Detox is the most popular end-to-end testing framework for React Native applications.",
        difficulty: "medium",
        points: 1,
        tags: ["testing", "e2e"]
      },
      {
        question: "Which method is recommended for securely storing JWT tokens in React Native?",
        type: "single_choice",
        options: [
          {"text": "AsyncStorage", "isCorrect": false},
          {"text": "LocalStorage", "isCorrect": false},
          {"text": "Cookies", "isCorrect": false},
          {"text": "React Native Keychain", "isCorrect": true}
        ],
        explanation: "React Native Keychain provides secure storage using the device's keychain/keystore, which is much more secure than AsyncStorage.",
        difficulty: "hard",
        points: 1,
        tags: ["security", "authentication"]
      },
      {
        question: "Which FlatList prop is used to optimize rendering when items have fixed height?",
        type: "single_choice",
        options: [
          {"text": "renderItem", "isCorrect": false},
          {"text": "keyExtractor", "isCorrect": false},
          {"text": "getItemLayout", "isCorrect": true},
          {"text": "initialNumToRender", "isCorrect": false}
        ],
        explanation: "getItemLayout helps FlatList skip measuring the content that allows for optimization when you know the size of items ahead of time.",
        difficulty: "hard",
        points: 1,
        tags: ["performance", "flatlist"]
      }
    ];

    // Return only the requested number of questions
    const selectedQuestions = fallbackQuestions.slice(0, Math.min(questionsCount, fallbackQuestions.length));
    
    return {
      content: {
        questions: selectedQuestions
      },
      usage: { total_tokens: 0 }
    };
  }
}

module.exports = new AIQuizService();
