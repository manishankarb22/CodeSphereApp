const axios = require('axios');
require('dotenv').config();

class TextValidationService {
  constructor() {
    this.apiKey = process.env.NVIDIA_NIM_API_KEY;
    this.baseUrl = process.env.NVIDIA_NIM_BASE_URL;
    this.defaultModel = process.env.NVIDIA_NIM_DEFAULT_MODEL;
    
    // Validation thresholds and weights
    this.validationConfig = {
      minLength: 10,
      maxLength: 5000,
      minWords: 3,
      maxWords: 1000,
      weights: {
        contentQuality: 0.25,
        technicalAccuracy: 0.30,
        grammarQuality: 0.15,
        relevance: 0.20,
        completeness: 0.10
      },
      strictMode: {
        minScore: 70,
        requireKeywords: true,
        checkPlagiarism: true,
        validateSyntax: true
      }
    };

    // Common technical keywords for different topics
    this.technicalKeywords = {
      'JavaScript': [
        'function', 'var', 'let', 'const', 'arrow', 'closure', 'prototype', 'async', 'await', 
        'promise', 'callback', 'event', 'dom', 'hoisting', 'scope', 'this', 'bind', 'apply', 'call'
      ],
      'React': [
        'component', 'jsx', 'props', 'state', 'hook', 'useState', 'useEffect', 'render', 
        'virtual dom', 'lifecycle', 'redux', 'context', 'ref', 'key', 'conditional rendering'
      ],
      'Python': [
        'def', 'class', 'import', 'list', 'dict', 'tuple', 'comprehension', 'decorator', 
        'generator', 'iterator', 'lambda', 'exception', 'module', 'package', 'pip'
      ],
      'Node.js': [
        'require', 'module', 'exports', 'npm', 'express', 'middleware', 'route', 'async', 
        'callback', 'stream', 'buffer', 'event loop', 'non-blocking', 'server'
      ],
      'Database': [
        'sql', 'query', 'table', 'index', 'join', 'foreign key', 'primary key', 'normalization',
        'transaction', 'acid', 'nosql', 'mongodb', 'mysql', 'postgresql'
      ],
      'Algorithms': [
        'complexity', 'big o', 'time complexity', 'space complexity', 'recursion', 'iteration',
        'sorting', 'searching', 'tree', 'graph', 'array', 'linked list', 'hash'
      ],
      'Pega': [
        'case', 'workflow', 'rule', 'class', 'property', 'activity', 'flow', 'assignment', 
        'connector', 'integration', 'decisioning', 'ui', 'skin', 'harness', 'section',
        'when rule', 'data page', 'report definition', 'application', 'ruleset'
      ],
      'ServiceNow': [
        'incident', 'request', 'workflow', 'table', 'form', 'business rule', 'script', 
        'gliderecord', 'api', 'integration', 'catalog', 'portal', 'cmdb', 'itsm',
        'service catalog', 'knowledge base', 'sla', 'approval', 'notification'
      ],
      'Salesforce': [
        'object', 'field', 'record', 'workflow', 'apex', 'visualforce', 'lightning', 
        'soql', 'trigger', 'validation rule', 'process builder', 'flow', 'salescloud',
        'opportunity', 'lead', 'account', 'contact', 'custom object', 'profile', 'permission'
      ],
      'Data Analytics': [
        'dataset', 'statistics', 'correlation', 'regression', 'visualization', 'pandas', 
        'numpy', 'matplotlib', 'seaborn', 'hypothesis', 'p-value', 'significance', 'outlier',
        'mean', 'median', 'mode', 'standard deviation', 'variance', 'distribution', 'sampling'
      ],
      'Data Science': [
        'analysis', 'insights', 'pattern', 'trend', 'visualization', 'cleaning', 'preprocessing',
        'feature engineering', 'model selection', 'cross-validation', 'supervised', 'unsupervised',
        'classification', 'clustering', 'dimensionality reduction', 'feature selection'
      ],
      'Machine Learning': [
        'algorithm', 'model', 'training', 'validation', 'testing', 'supervised', 'unsupervised',
        'feature', 'target', 'accuracy', 'precision', 'recall', 'overfitting', 'underfitting',
        'neural network', 'deep learning', 'gradient descent', 'classification', 'regression'
      ],
      'SAP': [
        'module', 'transaction', 'table', 'field', 'abap', 'fiori', 'hana', 'workflow',
        'customization', 'configuration', 'enhancement', 'bapi', 'rfc', 'idoc',
        'financial accounting', 'materials management', 'sales distribution'
      ],
      'Tableau': [
        'dashboard', 'worksheet', 'data source', 'visualization', 'chart', 'graph',
        'calculated field', 'parameter', 'filter', 'dimension', 'measure', 'aggregation',
        'tableau server', 'tableau online', 'extract', 'live connection'
      ],
      'Power BI': [
        'dashboard', 'report', 'dataset', 'dataflow', 'power query', 'dax', 'measure',
        'calculated column', 'slicer', 'visual', 'gateway', 'workspace', 'app',
        'power bi service', 'power bi desktop', 'refresh', 'schedule'
      ]
    };

    // Spam/low-quality indicators
    this.spamIndicators = [
      /(.)\1{4,}/g, // Repeated characters (aaaa, bbbb)
      /\b(test|testing|asdf|qwerty|lorem ipsum|sample text)\b/gi,
      /^.{1,5}$/g, // Very short answers
      /^\s*$/, // Empty or whitespace only
      /[^\w\s.,!?;:(){}[\]"'-]/g, // Special characters spam
    ];

    // Common filler words/phrases that indicate low effort
    this.fillerPhrases = [
      'i think', 'maybe', 'probably', 'not sure', 'dont know', 'no idea',
      'hard to say', 'depends', 'it varies', 'could be', 'might be'
    ];
  }

  // Main validation method
  async validateAnswer(answer, question, topic, evaluationCriteria, strictMode = true) {
    try {
      console.log(`🔍 Starting comprehensive text validation for topic: ${topic}`);
      
      const validationResult = {
        isValid: false,
        overallScore: 0,
        breakdown: {
          basicValidation: 0,
          contentQuality: 0,
          technicalAccuracy: 0,
          grammarQuality: 0,
          relevance: 0,
          completeness: 0
        },
        feedback: [],
        suggestions: [],
        flags: []
      };

      // Step 1: Basic Validation
      const basicValidation = this.performBasicValidation(answer);
      validationResult.breakdown.basicValidation = basicValidation.score;
      validationResult.feedback.push(...basicValidation.feedback);
      validationResult.flags.push(...basicValidation.flags);

      if (!basicValidation.isValid && strictMode) {
        validationResult.feedback.push("Answer failed basic validation requirements");
        return validationResult;
      }

      // Step 2: Advanced AI-based validation
      const aiValidation = await this.performAIValidation(answer, question, topic, evaluationCriteria);
      
      // Merge AI validation results
      validationResult.breakdown.contentQuality = aiValidation.contentQuality || 0;
      validationResult.breakdown.technicalAccuracy = aiValidation.technicalAccuracy || 0;
      validationResult.breakdown.grammarQuality = aiValidation.grammarQuality || 0;
      validationResult.breakdown.relevance = aiValidation.relevance || 0;
      validationResult.breakdown.completeness = aiValidation.completeness || 0;

      // Step 3: Technical keyword validation
      const keywordValidation = this.validateTechnicalKeywords(answer, topic);
      validationResult.feedback.push(...keywordValidation.feedback);
      
      // Adjust technical accuracy based on keyword presence
      if (keywordValidation.keywordsFound > 0) {
        validationResult.breakdown.technicalAccuracy = Math.min(100, 
          validationResult.breakdown.technicalAccuracy + (keywordValidation.keywordsFound * 5));
      }

      // Step 4: Calculate overall score
      validationResult.overallScore = this.calculateWeightedScore(validationResult.breakdown);

      // Step 5: Generate suggestions
      validationResult.suggestions = this.generateSuggestions(validationResult.breakdown, topic);

      // Step 6: Final validation decision
      const minScore = strictMode ? this.validationConfig.strictMode.minScore : 50;
      validationResult.isValid = validationResult.overallScore >= minScore && basicValidation.isValid;

      console.log(`✅ Validation complete. Score: ${validationResult.overallScore}%, Valid: ${validationResult.isValid}`);
      return validationResult;

    } catch (error) {
      console.error('❌ Error in text validation:', error);
      return {
        isValid: false,
        overallScore: 0,
        breakdown: {},
        feedback: ['Validation service temporarily unavailable. Answer will be reviewed manually.'],
        suggestions: [],
        flags: ['validation_error']
      };
    }
  }

  // Basic validation (length, format, spam detection)
  performBasicValidation(answer) {
    const result = {
      isValid: true,
      score: 100,
      feedback: [],
      flags: []
    };

    const cleanAnswer = answer.trim();
    const wordCount = cleanAnswer.split(/\s+/).filter(word => word.length > 0).length;

    // Length validation
    if (cleanAnswer.length < this.validationConfig.minLength) {
      result.isValid = false;
      result.score -= 40;
      result.feedback.push(`Answer too short. Minimum ${this.validationConfig.minLength} characters required.`);
      result.flags.push('too_short');
    }

    if (cleanAnswer.length > this.validationConfig.maxLength) {
      result.score -= 20;
      result.feedback.push(`Answer is very long. Consider being more concise.`);
      result.flags.push('too_long');
    }

    // Word count validation
    if (wordCount < this.validationConfig.minWords) {
      result.isValid = false;
      result.score -= 30;
      result.feedback.push(`Answer too brief. Minimum ${this.validationConfig.minWords} words required.`);
      result.flags.push('insufficient_words');
    }

    // Spam detection
    let spamScore = 0;
    this.spamIndicators.forEach(pattern => {
      if (pattern.test(cleanAnswer)) {
        spamScore += 25;
        result.flags.push('potential_spam');
      }
    });

    // Filler phrase detection
    const fillerCount = this.fillerPhrases.filter(phrase => 
      cleanAnswer.toLowerCase().includes(phrase)
    ).length;

    if (fillerCount > 3) {
      result.score -= fillerCount * 5;
      result.feedback.push('Answer contains too many filler phrases. Be more definitive.');
      result.flags.push('excessive_fillers');
    }

    // Apply spam penalty
    if (spamScore > 0) {
      result.score = Math.max(0, result.score - spamScore);
      if (spamScore > 50) {
        result.isValid = false;
        result.feedback.push('Answer appears to be spam or low-quality content.');
      }
    }

    return result;
  }

  // AI-based validation using NVIDIA API
  async performAIValidation(answer, question, topic, evaluationCriteria) {
    try {
      const prompt = `Analyze and score the following technical interview answer across multiple dimensions.

Question: ${question}
Topic: ${topic}
Answer: ${answer}
Evaluation Criteria: ${evaluationCriteria ? evaluationCriteria.join(', ') : 'General technical accuracy'}

Please provide a JSON response with scores (0-100) for each dimension:

{
  "contentQuality": 85,
  "technicalAccuracy": 90,
  "grammarQuality": 80,
  "relevance": 95,
  "completeness": 75,
  "detailedFeedback": {
    "strengths": ["Point 1", "Point 2"],
    "weaknesses": ["Point 1", "Point 2"],
    "technicalErrors": ["Error 1", "Error 2"],
    "missingConcepts": ["Concept 1", "Concept 2"]
  }
}

Scoring Guidelines:
- contentQuality: Depth, clarity, structure, examples
- technicalAccuracy: Correctness, proper terminology, best practices
- grammarQuality: Spelling, grammar, readability
- relevance: How well answer addresses the question
- completeness: Coverage of key aspects`;

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        {
          model: this.defaultModel,
          messages: [
            {
              role: 'system',
              content: 'You are an expert technical interview evaluator. Analyze answers thoroughly and provide accurate, fair scoring with detailed feedback.'
            },
            {
              role: 'user',
              content: prompt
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

      const aiResult = JSON.parse(response.data.choices[0].message.content);
      console.log('🤖 AI validation scores:', aiResult);
      return aiResult;

    } catch (error) {
      console.error('❌ AI validation failed:', error.message);
      // Return fallback scores
      return {
        contentQuality: 60,
        technicalAccuracy: 60,
        grammarQuality: 70,
        relevance: 60,
        completeness: 60,
        detailedFeedback: {
          strengths: [],
          weaknesses: ['AI evaluation unavailable'],
          technicalErrors: [],
          missingConcepts: []
        }
      };
    }
  }

  // Validate technical keywords for the topic
  validateTechnicalKeywords(answer, topic) {
    const result = {
      keywordsFound: 0,
      feedback: [],
      relevantKeywords: []
    };

    const answerLower = answer.toLowerCase();
    const topicKeywords = this.technicalKeywords[topic] || [];
    
    if (topicKeywords.length === 0) {
      // Try to find keywords from related topics
      const relatedTopics = Object.keys(this.technicalKeywords).filter(t => 
        topic.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(topic.toLowerCase())
      );
      
      relatedTopics.forEach(relatedTopic => {
        topicKeywords.push(...this.technicalKeywords[relatedTopic]);
      });
    }

    topicKeywords.forEach(keyword => {
      if (answerLower.includes(keyword.toLowerCase())) {
        result.keywordsFound++;
        result.relevantKeywords.push(keyword);
      }
    });

    if (result.keywordsFound === 0) {
      result.feedback.push(`Consider including more ${topic}-specific terminology in your answer.`);
    } else if (result.keywordsFound >= 3) {
      result.feedback.push(`Good use of technical terminology related to ${topic}.`);
    }

    console.log(`🔑 Found ${result.keywordsFound} relevant keywords for ${topic}`);
    return result;
  }

  // Calculate weighted overall score
  calculateWeightedScore(breakdown) {
    const weights = this.validationConfig.weights;
    let totalScore = 0;

    totalScore += (breakdown.basicValidation || 0) * 0.1;
    totalScore += (breakdown.contentQuality || 0) * weights.contentQuality;
    totalScore += (breakdown.technicalAccuracy || 0) * weights.technicalAccuracy;
    totalScore += (breakdown.grammarQuality || 0) * weights.grammarQuality;
    totalScore += (breakdown.relevance || 0) * weights.relevance;
    totalScore += (breakdown.completeness || 0) * weights.completeness;

    return Math.round(Math.min(100, Math.max(0, totalScore)));
  }

  // Generate improvement suggestions
  generateSuggestions(breakdown, topic) {
    const suggestions = [];

    if (breakdown.contentQuality < 60) {
      suggestions.push("Provide more detailed explanations with examples");
      suggestions.push("Structure your answer with clear points");
    }

    if (breakdown.technicalAccuracy < 70) {
      suggestions.push(`Review fundamental concepts in ${topic}`);
      suggestions.push("Double-check technical terminology and facts");
    }

    if (breakdown.grammarQuality < 70) {
      suggestions.push("Proofread your answer for spelling and grammar");
      suggestions.push("Use clear, professional language");
    }

    if (breakdown.relevance < 60) {
      suggestions.push("Focus more directly on answering the specific question");
      suggestions.push("Avoid going off-topic");
    }

    if (breakdown.completeness < 60) {
      suggestions.push("Address all parts of the question");
      suggestions.push("Provide comprehensive coverage of the topic");
    }

    return suggestions;
  }

  // Quick validation for real-time feedback
  async quickValidate(answer, topic) {
    const basicValidation = this.performBasicValidation(answer);
    const keywordValidation = this.validateTechnicalKeywords(answer, topic);
    
    return {
      isValid: basicValidation.isValid,
      score: Math.round((basicValidation.score + (keywordValidation.keywordsFound * 10)) / 2),
      feedback: [...basicValidation.feedback, ...keywordValidation.feedback],
      keywordsFound: keywordValidation.keywordsFound
    };
  }

  // Batch validation for multiple answers
  async batchValidate(answers) {
    const results = [];
    
    for (const answerData of answers) {
      try {
        const result = await this.validateAnswer(
          answerData.answer,
          answerData.question,
          answerData.topic,
          answerData.evaluationCriteria,
          answerData.strictMode
        );
        results.push({ ...result, id: answerData.id });
      } catch (error) {
        results.push({
          id: answerData.id,
          isValid: false,
          error: error.message
        });
      }
    }

    return results;
  }
}

module.exports = new TextValidationService();
