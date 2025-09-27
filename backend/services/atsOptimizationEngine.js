const nvidiaService = require('./nvidiaService');
const { getModelById } = require('../config/aiModels');

class ATSOptimizationEngine {
  constructor() {
    this.qwenModel = 'qwen/qwen3-coder-480b-a35b-instruct';
    this.analysisVersion = '2.0';
    
    // Comprehensive ATS platform database
    this.atsPlatforms = {
      workday: {
        name: 'Workday',
        marketShare: 18.5,
        preferredFormats: ['PDF', 'DOCX'],
        sectionHeaders: ['EXPERIENCE', 'EDUCATION', 'SKILLS', 'SUMMARY', 'CERTIFICATIONS'],
        keywordDensity: { min: 2, max: 8, optimal: 5 },
        dateFormats: ['MM/YYYY', 'Month YYYY'],
        specialRequirements: [
          'No headers/footers in document',
          'Standard fonts only (Arial, Calibri, Times New Roman)',
          'Single column layout preferred',
          'Contact information at document top',
          'No graphics or images',
          'Simple bullet points only'
        ],
        parsingStrengths: ['Text extraction', 'Contact info parsing', 'Date recognition'],
        parsingWeaknesses: ['Complex formatting', 'Tables', 'Graphics'],
        optimizationTips: [
          'Use exact keywords from job descriptions',
          'Place important keywords in first third of resume',
          'Use standard section headers',
          'Keep formatting minimal and consistent'
        ]
      },
      greenhouse: {
        name: 'Greenhouse',
        marketShare: 15.2,
        preferredFormats: ['PDF', 'DOC', 'DOCX'],
        sectionHeaders: ['WORK EXPERIENCE', 'EDUCATION', 'SKILLS', 'SUMMARY'],
        keywordDensity: { min: 1, max: 6, optimal: 3.5 },
        dateFormats: ['MM/DD/YYYY', 'MM/YYYY', 'Month Year'],
        specialRequirements: [
          'Clean, linear layout',
          'No graphics or unusual formatting',
          'Consistent spacing',
          'Clear section divisions',
          'Standard bullet points',
          'No text boxes or columns'
        ],
        parsingStrengths: ['PDF text extraction', 'Skills identification', 'Experience parsing'],
        parsingWeaknesses: ['Complex layouts', 'Non-standard fonts', 'Creative formatting'],
        optimizationTips: [
          'Use simple, clean formatting',
          'Include skills section with relevant keywords',
          'Use action verbs at beginning of bullet points',
          'Maintain consistent date formats'
        ]
      },
      lever: {
        name: 'Lever',
        marketShare: 12.8,
        preferredFormats: ['PDF'],
        sectionHeaders: ['EXPERIENCE', 'EDUCATION', 'SKILLS', 'PROJECTS', 'SUMMARY'],
        keywordDensity: { min: 3, max: 10, optimal: 6 },
        dateFormats: ['MM/YYYY', 'YYYY-MM', 'Month YYYY'],
        specialRequirements: [
          'PDF format strongly preferred',
          'Contact information prominently placed',
          'Consistent formatting throughout',
          'Action-oriented language',
          'Clear job titles and company names',
          'Quantified achievements'
        ],
        parsingStrengths: ['PDF parsing', 'Contact extraction', 'Skills matching'],
        parsingWeaknesses: ['Handwritten text', 'Poor scan quality', 'Unusual layouts'],
        optimizationTips: [
          'Include project section if relevant',
          'Use quantifiable metrics in achievements',
          'Ensure contact info is easily identifiable',
          'Use industry-standard job titles'
        ]
      },
      taleo: {
        name: 'Oracle Taleo',
        marketShare: 10.5,
        preferredFormats: ['DOC', 'DOCX', 'PDF'],
        sectionHeaders: ['PROFESSIONAL EXPERIENCE', 'EDUCATION', 'SKILLS', 'OBJECTIVE'],
        keywordDensity: { min: 2, max: 7, optimal: 4.5 },
        dateFormats: ['MM/DD/YYYY', 'Month DD, YYYY'],
        specialRequirements: [
          'Microsoft Word compatibility important',
          'Simple table structures acceptable',
          'Standard fonts required',
          'No complex formatting',
          'Clear section headers',
          'Consistent indentation'
        ],
        parsingStrengths: ['Word document parsing', 'Table extraction', 'Structured data'],
        parsingWeaknesses: ['PDF with images', 'Custom fonts', 'Complex layouts'],
        optimizationTips: [
          'Use Word-compatible formatting',
          'Include objective or summary section',
          'Use full dates when possible',
          'Maintain simple structure'
        ]
      },
      successfactors: {
        name: 'SAP SuccessFactors',
        marketShare: 9.3,
        preferredFormats: ['PDF', 'DOCX'],
        sectionHeaders: ['WORK EXPERIENCE', 'EDUCATION', 'COMPETENCIES', 'SUMMARY'],
        keywordDensity: { min: 3, max: 9, optimal: 6 },
        dateFormats: ['DD/MM/YYYY', 'MM/YYYY', 'YYYY'],
        specialRequirements: [
          'International date format awareness',
          'Skills/competencies section important',
          'Clear job progression',
          'Company names prominently displayed',
          'Educational qualifications detailed',
          'Professional certifications highlighted'
        ],
        parsingStrengths: ['Competency extraction', 'International formats', 'Education parsing'],
        parsingWeaknesses: ['Artistic resumes', 'Non-standard layouts', 'Poor quality scans'],
        optimizationTips: [
          'Use "competencies" instead of just "skills"',
          'Include detailed education information',
          'Show clear career progression',
          'Use international date standards if applicable'
        ]
      }
    };

    // Industry-specific ATS keyword databases
    this.industryKeywords = {
      technology: {
        core: ['software development', 'programming', 'coding', 'debugging', 'testing', 'deployment'],
        technical: ['javascript', 'python', 'java', 'react', 'angular', 'node.js', 'sql', 'nosql'],
        frameworks: ['agile', 'scrum', 'devops', 'ci/cd', 'microservices', 'api'],
        tools: ['git', 'docker', 'kubernetes', 'aws', 'azure', 'jenkins'],
        soft: ['problem solving', 'teamwork', 'communication', 'leadership', 'analytical thinking']
      },
      finance: {
        core: ['financial analysis', 'risk management', 'portfolio management', 'compliance'],
        technical: ['excel', 'sql', 'tableau', 'bloomberg', 'matlab', 'r', 'python'],
        frameworks: ['basel', 'sox', 'ifrs', 'gaap', 'cfa', 'frm'],
        tools: ['bloomberg terminal', 'factset', 'refinitiv', 'murex', 'calypso'],
        soft: ['attention to detail', 'analytical skills', 'decision making', 'client relations']
      },
      healthcare: {
        core: ['patient care', 'clinical research', 'healthcare management', 'medical records'],
        technical: ['emr', 'ehr', 'hipaa', 'clinical trials', 'medical coding', 'telemedicine'],
        frameworks: ['fda', 'gcp', 'ich', 'cdisc', 'hl7', 'meaningful use'],
        tools: ['epic', 'cerner', 'allscripts', 'meditech', 'athenahealth'],
        soft: ['empathy', 'communication', 'critical thinking', 'attention to detail']
      },
      marketing: {
        core: ['digital marketing', 'brand management', 'campaign management', 'market research'],
        technical: ['google analytics', 'seo', 'sem', 'social media', 'email marketing', 'content marketing'],
        frameworks: ['inbound marketing', 'account based marketing', 'growth hacking', 'conversion optimization'],
        tools: ['hubspot', 'marketo', 'salesforce', 'google ads', 'facebook ads', 'mailchimp'],
        soft: ['creativity', 'analytical thinking', 'communication', 'project management']
      }
    };

    // Common ATS parsing issues and solutions
    this.commonIssues = {
      formatting: {
        'complex_tables': {
          issue: 'Tables with merged cells or complex formatting',
          solution: 'Convert to simple bullet points or plain text',
          impact: 'high'
        },
        'text_boxes': {
          issue: 'Text in boxes or shapes',
          solution: 'Use standard text flow without boxes',
          impact: 'high'
        },
        'custom_bullets': {
          issue: 'Custom bullet points or symbols',
          solution: 'Use standard bullet points (•, -, *)',
          impact: 'medium'
        },
        'multiple_columns': {
          issue: 'Multi-column layouts',
          solution: 'Use single-column, linear layout',
          impact: 'high'
        },
        'headers_footers': {
          issue: 'Headers and footers with important info',
          solution: 'Move all content to main document body',
          impact: 'medium'
        }
      },
      content: {
        'missing_keywords': {
          issue: 'Insufficient relevant keywords',
          solution: 'Include industry-specific terms from job description',
          impact: 'high'
        },
        'keyword_stuffing': {
          issue: 'Excessive keyword repetition',
          solution: 'Natural keyword integration with 3-7% density',
          impact: 'medium'
        },
        'vague_descriptions': {
          issue: 'Non-specific job descriptions',
          solution: 'Use specific, quantifiable achievements',
          impact: 'high'
        },
        'inconsistent_dates': {
          issue: 'Mixed date formats',
          solution: 'Use consistent MM/YYYY format throughout',
          impact: 'medium'
        }
      }
    };
  }

  /**
   * Comprehensive ATS Optimization Analysis
   */
  async optimizeForATS(resumeText, targetATS = 'general', jobDescription = null, industry = 'technology') {
    try {
      console.log(`🚀 Starting ATS optimization for ${targetATS} platform...`);

      const atsConfig = this.atsPlatforms[targetATS.toLowerCase()] || this.getGeneralATSConfig();
      const industryKeywords = this.industryKeywords[industry.toLowerCase()] || this.industryKeywords.technology;

      // Perform comprehensive ATS analysis
      const analysisPrompt = this.buildATSAnalysisPrompt(
        resumeText,
        atsConfig,
        industryKeywords,
        jobDescription
      );

      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: this.getATSSystemPrompt()
        },
        {
          role: 'user',
          content: analysisPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.1,
        maxTokens: 6000,
        timeout: 120000
      });

      if (!response.success) {
        throw new Error(response.error || 'ATS analysis failed');
      }

      console.log('✅ ATS analysis completed successfully');

      // Parse and enhance the analysis
      const parsedAnalysis = this.parseATSAnalysis(response.data.content || response.data);

      // Add platform-specific optimizations
      const optimizedAnalysis = await this.addPlatformSpecificOptimizations(
        parsedAnalysis,
        atsConfig,
        resumeText,
        industryKeywords
      );

      // Generate optimization report
      const optimizationReport = await this.generateOptimizationReport(
        optimizedAnalysis,
        atsConfig,
        resumeText
      );

      return {
        ...optimizedAnalysis,
        optimizationReport,
        platformConfig: {
          name: atsConfig.name,
          marketShare: atsConfig.marketShare,
          strengths: atsConfig.parsingStrengths,
          weaknesses: atsConfig.parsingWeaknesses
        },
        analysisMetadata: {
          version: this.analysisVersion,
          model: this.qwenModel,
          platform: targetATS,
          industry,
          timestamp: new Date().toISOString()
        }
      };

    } catch (error) {
      console.error('❌ ATS optimization failed:', error);
      return this.getFallbackATSAnalysis(targetATS);
    }
  }

  /**
   * Build comprehensive ATS analysis prompt
   */
  buildATSAnalysisPrompt(resumeText, atsConfig, industryKeywords, jobDescription) {
    const jobContext = jobDescription ? 
      `\nJOB DESCRIPTION CONTEXT:\n${jobDescription.substring(0, 1000)}...\n` : 
      '\nNo specific job description provided.\n';

    return `
Analyze this resume for optimal compatibility with ${atsConfig.name} ATS platform.

PLATFORM SPECIFICATIONS:
- Preferred Formats: ${atsConfig.preferredFormats.join(', ')}
- Required Section Headers: ${atsConfig.sectionHeaders.join(', ')}
- Optimal Keyword Density: ${atsConfig.keywordDensity.optimal}%
- Date Formats: ${atsConfig.dateFormats.join(', ')}
- Special Requirements: ${atsConfig.specialRequirements.join(', ')}

PARSING CAPABILITIES:
- Strengths: ${atsConfig.parsingStrengths.join(', ')}
- Weaknesses: ${atsConfig.parsingWeaknesses.join(', ')}

INDUSTRY KEYWORDS TO CONSIDER:
- Core: ${industryKeywords.core.join(', ')}
- Technical: ${industryKeywords.technical.join(', ')}
- Frameworks: ${industryKeywords.frameworks.join(', ')}
- Tools: ${industryKeywords.tools.join(', ')}
${jobContext}
RESUME CONTENT:
${resumeText}

Provide comprehensive ATS optimization analysis in this EXACT JSON format:

{
  "overallScore": 82,
  "compatibility": "good",
  "confidence": 95,
  "platformOptimization": {
    "targetPlatform": "${atsConfig.name}",
    "optimizationLevel": "Well Optimized",
    "parseabilityScore": 88,
    "recommendedChanges": 12,
    "estimatedImprovement": "15-20 points"
  },
  "sectionAnalysis": {
    "contactInformation": {
      "score": 90,
      "found": true,
      "issues": ["Phone number format not ATS-friendly"],
      "recommendations": ["Use standard (XXX) XXX-XXXX format"],
      "optimizationPriority": "medium"
    },
    "professionalSummary": {
      "score": 75,
      "found": true,
      "keywordDensity": 4.2,
      "relevantKeywords": ["software development", "team leadership"],
      "missingKeywords": ["agile", "scrum"],
      "recommendations": ["Increase keyword density to 5-6%", "Add process methodology keywords"],
      "optimizationPriority": "high"
    },
    "workExperience": {
      "score": 80,
      "found": true,
      "jobTitles": {
        "standardization": "good",
        "atsRecognition": 85,
        "recommendations": ["Use industry-standard job titles"]
      },
      "achievements": {
        "quantification": 60,
        "actionVerbs": 8,
        "recommendations": ["Add more quantifiable metrics", "Use stronger action verbs"]
      },
      "dateFormatting": {
        "consistency": "poor",
        "atsCompatibility": 70,
        "recommendations": ["Standardize to MM/YYYY format"]
      },
      "optimizationPriority": "high"
    },
    "education": {
      "score": 85,
      "found": true,
      "formatCompliance": "excellent",
      "recommendations": ["Add relevant coursework if space allows"],
      "optimizationPriority": "low"
    },
    "skills": {
      "score": 70,
      "found": true,
      "technicalSkills": ["JavaScript", "Python", "React"],
      "missingSkills": ["Docker", "Kubernetes", "AWS"],
      "skillsOrganization": "needs improvement",
      "recommendations": ["Reorganize by skill category", "Add trending technologies"],
      "optimizationPriority": "high"
    }
  },
  "keywordOptimization": {
    "overallDensity": 4.8,
    "optimalRange": "5-6%",
    "relevantKeywords": {
      "found": ["javascript", "react", "node.js", "agile"],
      "missing": ["typescript", "docker", "kubernetes", "ci/cd"],
      "density": {
        "javascript": 1.2,
        "react": 0.8,
        "node.js": 0.6
      }
    },
    "contextualPlacement": {
      "score": 75,
      "topThirdKeywords": 6,
      "naturalIntegration": "good",
      "recommendations": ["Place more keywords in first third of resume"]
    },
    "industryAlignment": {
      "score": 78,
      "coreKeywords": 80,
      "technicalKeywords": 75,
      "toolKeywords": 70,
      "recommendations": ["Add more tool-specific keywords"]
    }
  },
  "formattingAnalysis": {
    "structure": {
      "score": 82,
      "layout": "single-column",
      "sectionHeaders": "standard",
      "hierarchy": "clear",
      "recommendations": ["Ensure consistent spacing between sections"]
    },
    "typography": {
      "score": 88,
      "fontCompatibility": "excellent",
      "readability": "high",
      "consistency": "good"
    },
    "elements": {
      "bulletPoints": {
        "style": "standard",
        "consistency": "good",
        "atsCompatibility": 90
      },
      "dates": {
        "format": "inconsistent",
        "atsCompatibility": 65,
        "recommendations": ["Standardize all dates to MM/YYYY format"]
      },
      "contactInfo": {
        "placement": "top",
        "format": "standard",
        "atsCompatibility": 85
      }
    },
    "problematicElements": [
      "Mixed date formats",
      "Some custom formatting detected"
    ]
  },
  "contentOptimization": {
    "actionVerbs": {
      "count": 12,
      "strength": "moderate",
      "variety": "good",
      "recommendations": ["Use more impact-driven verbs like 'spearheaded', 'architected'"]
    },
    "quantification": {
      "score": 65,
      "metricsCount": 4,
      "percentage": 30,
      "recommendations": ["Add specific numbers, percentages, or dollar amounts to 70% of achievements"]
    },
    "relevance": {
      "industryAlignment": 82,
      "roleSpecificity": 75,
      "recommendations": ["Tailor content more specifically to target role"]
    }
  },
  "recommendations": {
    "criticalFixes": [
      "Standardize date formats throughout resume",
      "Increase keyword density in professional summary",
      "Add missing industry-standard technical skills",
      "Quantify more achievements with specific metrics"
    ],
    "highImpactImprovements": [
      "Reorganize skills section by category (Technical, Soft, Industry)",
      "Add 3-5 more quantified achievements",
      "Include trending technologies relevant to target role",
      "Optimize first paragraph for keyword density"
    ],
    "platformSpecific": [
      "Use exact section headers: EXPERIENCE, EDUCATION, SKILLS",
      "Maintain single-column layout throughout",
      "Avoid any graphics or text boxes",
      "Place contact information prominently at top"
    ],
    "quickWins": [
      "Fix phone number format to (XXX) XXX-XXXX",
      "Standardize all dates to MM/YYYY",
      "Use consistent bullet point style",
      "Remove any special characters or symbols"
    ]
  },
  "competitiveAnalysis": {
    "benchmarkScore": 75,
    "industryPercentile": 68,
    "improvementPotential": "high",
    "estimatedRanking": "Above average with optimization opportunities"
  },
  "optimizationRoadmap": {
    "phase1": {
      "timeframe": "1-2 hours",
      "tasks": ["Fix date formatting", "Standardize contact info", "Add missing keywords"],
      "expectedImpact": "+8-12 points"
    },
    "phase2": {
      "timeframe": "2-4 hours", 
      "tasks": ["Reorganize skills section", "Quantify achievements", "Optimize keyword placement"],
      "expectedImpact": "+12-18 points"
    },
    "phase3": {
      "timeframe": "4-6 hours",
      "tasks": ["Comprehensive content revision", "Industry-specific optimization", "A/B testing"],
      "expectedImpact": "+15-25 points"
    }
  }
}

CRITICAL: Return ONLY the JSON object. No additional text.`;
  }

  /**
   * Get ATS system prompt
   */
  getATSSystemPrompt() {
    return `You are an elite ATS (Applicant Tracking System) optimization expert powered by Qwen 3 Coder 480B. You have deep expertise in:

- How different ATS platforms parse and score resumes
- Keyword optimization strategies for maximum ATS compatibility
- Formatting best practices for automated parsing
- Industry-specific requirements and trends
- Real-world ATS testing and optimization results

Your analysis should be:
- Technically accurate and platform-specific
- Actionable with specific recommendations
- Data-driven with quantifiable improvements
- Industry-aware and role-specific
- Focused on measurable ATS performance improvements

You have analyzed thousands of resumes across all major ATS platforms and understand the nuances of each system's parsing capabilities and scoring algorithms.`;
  }

  /**
   * Parse ATS analysis response
   */
  parseATSAnalysis(rawResponse) {
    try {
      console.log('🔍 Parsing ATS analysis response...');

      let cleanedResponse = rawResponse;
      
      // Clean markdown and find JSON
      cleanedResponse = cleanedResponse.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
      
      const jsonStart = cleanedResponse.indexOf('{');
      const jsonEnd = cleanedResponse.lastIndexOf('}');
      
      if (jsonStart === -1 || jsonEnd === -1) {
        throw new Error('No valid JSON found in ATS analysis response');
      }
      
      const jsonStr = cleanedResponse.substring(jsonStart, jsonEnd + 1);
      
      try {
        return JSON.parse(jsonStr);
      } catch (parseError) {
        console.warn('⚠️ Direct JSON parse failed, attempting fix...');
        return this.attemptJSONFix(jsonStr);
      }

    } catch (error) {
      console.error('❌ ATS analysis parsing failed:', error);
      return this.getFallbackATSAnalysis();
    }
  }

  /**
   * Add platform-specific optimizations
   */
  async addPlatformSpecificOptimizations(analysis, atsConfig, resumeText, industryKeywords) {
    try {
      // Add platform-specific scoring adjustments
      analysis.platformSpecificInsights = {
        name: atsConfig.name,
        marketShare: atsConfig.marketShare,
        parsingStrengths: atsConfig.parsingStrengths,
        parsingWeaknesses: atsConfig.parsingWeaknesses,
        customRecommendations: this.generateCustomRecommendations(atsConfig, analysis),
        competitiveAdvantage: this.assessCompetitiveAdvantage(analysis, atsConfig)
      };

      // Add keyword gap analysis
      analysis.keywordGapAnalysis = this.performKeywordGapAnalysis(
        resumeText,
        industryKeywords,
        analysis.keywordOptimization
      );

      // Add format compatibility score
      analysis.formatCompatibility = this.assessFormatCompatibility(resumeText, atsConfig);

      return analysis;

    } catch (error) {
      console.warn('⚠️ Platform optimization failed:', error.message);
      return analysis;
    }
  }

  /**
   * Generate optimization report
   */
  async generateOptimizationReport(analysis, atsConfig, resumeText) {
    const currentScore = analysis.overallScore || 70;
    const potentialScore = Math.min(95, currentScore + 25);
    
    return {
      executiveSummary: {
        currentScore,
        potentialScore,
        improvementOpportunity: potentialScore - currentScore,
        timeToOptimize: '2-6 hours',
        difficultyLevel: currentScore < 60 ? 'High' : currentScore < 80 ? 'Medium' : 'Low'
      },
      prioritizedActions: this.generatePrioritizedActions(analysis),
      riskAssessment: this.assessOptimizationRisks(analysis, atsConfig),
      expectedOutcomes: {
        atsPassRate: Math.min(95, currentScore + 20),
        keywordMatch: Math.min(90, (analysis.keywordOptimization?.overallDensity || 3) * 15),
        parseability: Math.min(95, currentScore + 15),
        competitiveRanking: this.calculateCompetitiveRanking(currentScore + 15)
      },
      implementationGuide: this.createImplementationGuide(analysis),
      testingRecommendations: this.generateTestingRecommendations(atsConfig)
    };
  }

  /**
   * Keyword Gap Analysis
   */
  performKeywordGapAnalysis(resumeText, industryKeywords, keywordOptimization) {
    const resumeWords = resumeText.toLowerCase().split(/\s+/);
    const allKeywords = [
      ...industryKeywords.core,
      ...industryKeywords.technical,
      ...industryKeywords.frameworks,
      ...industryKeywords.tools
    ];

    const foundKeywords = [];
    const missingKeywords = [];
    const opportunityKeywords = [];

    allKeywords.forEach(keyword => {
      const keywordLower = keyword.toLowerCase();
      if (resumeWords.some(word => word.includes(keywordLower) || keywordLower.includes(word))) {
        foundKeywords.push(keyword);
      } else {
        missingKeywords.push(keyword);
        
        // Determine if this is a high-opportunity keyword
        if (industryKeywords.core.includes(keyword) || 
            industryKeywords.technical.slice(0, 10).includes(keyword)) {
          opportunityKeywords.push(keyword);
        }
      }
    });

    return {
      coverage: Math.round((foundKeywords.length / allKeywords.length) * 100),
      foundKeywords: foundKeywords.slice(0, 15),
      missingKeywords: missingKeywords.slice(0, 15),
      highOpportunityKeywords: opportunityKeywords.slice(0, 8),
      recommendations: {
        immediate: opportunityKeywords.slice(0, 5),
        strategic: missingKeywords.filter(k => industryKeywords.frameworks.includes(k)).slice(0, 3)
      }
    };
  }

  /**
   * Helper Methods
   */
  generateCustomRecommendations(atsConfig, analysis) {
    const recommendations = [...atsConfig.optimizationTips];
    
    // Add platform-specific recommendations based on analysis
    if (analysis.overallScore < 70) {
      recommendations.push(`Focus on ${atsConfig.name}'s core parsing strengths: ${atsConfig.parsingStrengths.join(', ')}`);
    }
    
    if (analysis.keywordOptimization?.overallDensity < atsConfig.keywordDensity.optimal) {
      recommendations.push(`Increase keyword density to ${atsConfig.keywordDensity.optimal}% for optimal ${atsConfig.name} scoring`);
    }

    return recommendations.slice(0, 6);
  }

  assessCompetitiveAdvantage(analysis, atsConfig) {
    const score = analysis.overallScore || 70;
    let advantage;
    
    if (score >= 85) advantage = 'Strong competitive position for ' + atsConfig.name;
    else if (score >= 75) advantage = 'Good positioning with optimization opportunities';
    else if (score >= 65) advantage = 'Average positioning, significant improvement needed';
    else advantage = 'Below average, comprehensive optimization required';
    
    return {
      level: advantage,
      marketPosition: score >= 75 ? 'Top 30%' : score >= 65 ? 'Top 50%' : 'Bottom 50%',
      keyStrengths: this.identifyKeyStrengths(analysis),
      improvementAreas: this.identifyImprovementAreas(analysis)
    };
  }

  assessFormatCompatibility(resumeText, atsConfig) {
    let score = 100;
    const issues = [];
    
    // Check for problematic elements
    if (resumeText.includes('│') || resumeText.includes('▪') || resumeText.includes('◄')) {
      score -= 15;
      issues.push('Custom bullet points detected');
    }
    
    if (resumeText.includes('\t\t\t')) {
      score -= 10;
      issues.push('Complex indentation detected');
    }
    
    // Date format consistency
    const datePatterns = [
      /\d{1,2}\/\d{1,2}\/\d{4}/g,
      /\d{1,2}\/\d{4}/g,
      /[A-Za-z]+ \d{4}/g
    ];
    
    let dateFormats = 0;
    datePatterns.forEach(pattern => {
      if (pattern.test(resumeText)) dateFormats++;
    });
    
    if (dateFormats > 1) {
      score -= 12;
      issues.push('Inconsistent date formats');
    }

    return {
      score: Math.max(60, score),
      issues,
      compatibility: score >= 90 ? 'Excellent' : score >= 80 ? 'Good' : score >= 70 ? 'Fair' : 'Poor'
    };
  }

  generatePrioritizedActions(analysis) {
    const actions = [];
    
    // Critical issues first
    if (analysis.formattingAnalysis?.elements?.dates?.atsCompatibility < 70) {
      actions.push({
        priority: 'critical',
        action: 'Standardize date formats',
        impact: 'high',
        effort: 'low',
        timeEstimate: '15 minutes'
      });
    }
    
    if (analysis.keywordOptimization?.overallDensity < 4) {
      actions.push({
        priority: 'critical',
        action: 'Increase keyword density',
        impact: 'high',
        effort: 'medium',
        timeEstimate: '45 minutes'
      });
    }
    
    // High impact improvements
    if (analysis.contentOptimization?.quantification?.score < 70) {
      actions.push({
        priority: 'high',
        action: 'Add quantifiable achievements',
        impact: 'high',
        effort: 'medium',
        timeEstimate: '60 minutes'
      });
    }

    return actions.slice(0, 8);
  }

  assessOptimizationRisks(analysis, atsConfig) {
    return {
      overOptimization: analysis.keywordOptimization?.overallDensity > 8 ? 'high' : 'low',
      readabilityImpact: 'low',
      brandingRisk: 'medium',
      timeInvestment: analysis.overallScore < 60 ? 'high' : 'medium',
      technicalComplexity: 'low'
    };
  }

  calculateCompetitiveRanking(score) {
    if (score >= 90) return 'Top 10%';
    if (score >= 80) return 'Top 25%';
    if (score >= 70) return 'Top 50%';
    if (score >= 60) return 'Top 75%';
    return 'Bottom 25%';
  }

  createImplementationGuide(analysis) {
    return {
      step1: {
        title: 'Quick Fixes (30 minutes)',
        tasks: ['Fix date formats', 'Standardize contact info', 'Remove custom formatting'],
        tools: ['Word processor', 'PDF editor'],
        expectedGain: '5-8 ATS points'
      },
      step2: {
        title: 'Content Optimization (2 hours)',
        tasks: ['Add keywords', 'Quantify achievements', 'Reorganize sections'],
        tools: ['Keyword research', 'Industry standards'],
        expectedGain: '10-15 ATS points'
      },
      step3: {
        title: 'Advanced Optimization (2-4 hours)',
        tasks: ['Industry-specific tailoring', 'A/B testing', 'Professional review'],
        tools: ['ATS testing tools', 'Professional feedback'],
        expectedGain: '8-12 ATS points'
      }
    };
  }

  generateTestingRecommendations(atsConfig) {
    return {
      methods: [
        'Upload to ATS simulator tools',
        'Test with different file formats',
        'Verify keyword extraction',
        'Check section recognition'
      ],
      tools: [
        'Jobscan.co',
        'ResumeWorded',
        'Skillsyncer',
        atsConfig.name + ' career site'
      ],
      metrics: [
        'Keyword match percentage',
        'Section parsing accuracy',
        'Overall ATS score',
        'Parse vs. original comparison'
      ]
    };
  }

  identifyKeyStrengths(analysis) {
    const strengths = [];
    
    if (analysis.sectionAnalysis?.contactInformation?.score >= 85) {
      strengths.push('Strong contact information format');
    }
    
    if (analysis.keywordOptimization?.industryAlignment?.score >= 80) {
      strengths.push('Good industry keyword alignment');
    }
    
    if (analysis.formattingAnalysis?.structure?.score >= 85) {
      strengths.push('Clean, ATS-friendly structure');
    }

    return strengths.slice(0, 5);
  }

  identifyImprovementAreas(analysis) {
    const areas = [];
    
    if (analysis.keywordOptimization?.overallDensity < 4) {
      areas.push('Keyword density optimization');
    }
    
    if (analysis.contentOptimization?.quantification?.score < 70) {
      areas.push('Achievement quantification');
    }
    
    if (analysis.formattingAnalysis?.elements?.dates?.atsCompatibility < 80) {
      areas.push('Date format standardization');
    }

    return areas.slice(0, 5);
  }

  getGeneralATSConfig() {
    return {
      name: 'General ATS',
      marketShare: 100,
      preferredFormats: ['PDF', 'DOCX'],
      sectionHeaders: ['EXPERIENCE', 'EDUCATION', 'SKILLS', 'SUMMARY'],
      keywordDensity: { min: 3, max: 7, optimal: 5 },
      dateFormats: ['MM/YYYY'],
      specialRequirements: ['Simple formatting', 'Standard fonts', 'Clear structure'],
      parsingStrengths: ['Text extraction', 'Basic formatting'],
      parsingWeaknesses: ['Complex layouts', 'Graphics'],
      optimizationTips: ['Use simple formatting', 'Include relevant keywords', 'Clear section headers']
    };
  }

  attemptJSONFix(jsonStr) {
    try {
      let fixed = jsonStr
        .replace(/,(\s*[}\]])/g, '$1')
        .replace(/([{,]\s*)(\w+):/g, '$1"$2":')
        .replace(/:\s*([^",\[\]{}]+)([,}\]])/g, ':"$1"$2')
        .replace(/"(\d+)"/g, '$1');
      
      return JSON.parse(fixed);
    } catch (fixError) {
      console.error('JSON fix failed:', fixError);
      throw fixError;
    }
  }

  getFallbackATSAnalysis(targetATS = 'general') {
    return {
      overallScore: 70,
      compatibility: 'fair',
      confidence: 60,
      platformOptimization: {
        targetPlatform: targetATS,
        optimizationLevel: 'Needs Improvement',
        parseabilityScore: 70
      },
      recommendations: {
        criticalFixes: [
          'Standardize formatting',
          'Add relevant keywords',
          'Improve section organization'
        ],
        quickWins: [
          'Use standard fonts',
          'Fix date formats',
          'Add contact information'
        ]
      },
      analysisMetadata: {
        version: this.analysisVersion,
        model: 'fallback',
        platform: targetATS,
        timestamp: new Date().toISOString()
      }
    };
  }
}

module.exports = new ATSOptimizationEngine();
