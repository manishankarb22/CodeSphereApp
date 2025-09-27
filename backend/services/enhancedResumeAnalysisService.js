const nvidiaService = require('./nvidiaService');
const { selectBestModel, getModelById } = require('../config/aiModels');

class EnhancedResumeAnalysisService {
  constructor() {
    this.qwenModel = 'qwen/qwen3-coder-480b-a35b-instruct';
    this.analysisVersion = '2.0';
    this.timeout = 180000; // 3 minutes for comprehensive analysis
    
    // Industry-specific skill databases
    this.industrySkillMaps = {
      technology: {
        core: ['JavaScript', 'Python', 'Java', 'React', 'Node.js', 'AWS', 'Docker', 'Kubernetes'],
        emerging: ['AI/ML', 'Blockchain', 'Edge Computing', 'Quantum Computing', 'WebAssembly'],
        soft: ['Problem Solving', 'Team Collaboration', 'Agile Methodologies', 'Technical Communication']
      },
      healthcare: {
        core: ['HIPAA', 'Electronic Health Records', 'Clinical Research', 'Patient Care'],
        emerging: ['Telemedicine', 'Health Informatics', 'AI Diagnostics', 'Precision Medicine'],
        soft: ['Empathy', 'Attention to Detail', 'Crisis Management', 'Ethical Decision Making']
      },
      finance: {
        core: ['Financial Analysis', 'Risk Management', 'Bloomberg Terminal', 'Excel', 'SQL'],
        emerging: ['FinTech', 'Cryptocurrency', 'Algorithmic Trading', 'RegTech', 'Digital Banking'],
        soft: ['Analytical Thinking', 'Attention to Detail', 'Client Relations', 'Ethical Standards']
      },
      marketing: {
        core: ['Google Analytics', 'SEO/SEM', 'Content Marketing', 'Social Media', 'Email Marketing'],
        emerging: ['Marketing Automation', 'AI Personalization', 'Voice Search', 'AR/VR Marketing'],
        soft: ['Creativity', 'Data Analysis', 'Brand Management', 'Customer Psychology']
      }
    };
    
    // ATS Platform specific requirements
    this.atsRequirements = {
      workday: {
        preferredFormats: ['PDF', 'DOCX'],
        sectionHeaders: ['EXPERIENCE', 'EDUCATION', 'SKILLS', 'SUMMARY'],
        keywordDensity: { min: 2, max: 8 },
        specialRequirements: ['Date formats: MM/YYYY', 'No headers/footers', 'Standard fonts only']
      },
      greenhouse: {
        preferredFormats: ['PDF', 'DOC', 'DOCX'],
        sectionHeaders: ['WORK EXPERIENCE', 'EDUCATION', 'SKILLS'],
        keywordDensity: { min: 1, max: 6 },
        specialRequirements: ['Clean formatting', 'No graphics', 'Linear layout']
      },
      lever: {
        preferredFormats: ['PDF'],
        sectionHeaders: ['EXPERIENCE', 'EDUCATION', 'SKILLS', 'PROJECTS'],
        keywordDensity: { min: 3, max: 10 },
        specialRequirements: ['Contact info at top', 'Consistent formatting', 'Action-oriented language']
      }
    };
  }

  /**
   * Comprehensive Resume Analysis using Qwen 3 Coder 480B
   */
  async analyzeResume(resumeText, userProfile = {}, analysisLevel = 'comprehensive') {
    const targetRole = userProfile.targetRole || 'General';
    const targetIndustry = userProfile.industry || 'Technology';
    try {
      console.log(`🚀 Starting enhanced resume analysis with Qwen 3 Coder 480B (Level: ${analysisLevel})`);
      
      // Get the Qwen model configuration
      const model = getModelById(this.qwenModel) || selectBestModel({ 
        type: 'reasoning', 
        complexity: 'complex' 
      });

      if (!model) {
        throw new Error('Qwen 3 Coder 480B model not available');
      }

      const analysisPrompt = this.buildComprehensiveAnalysisPrompt(
        resumeText, 
        targetRole, 
        targetIndustry, 
        analysisLevel
      );

      console.log('📡 Sending analysis request to Qwen 3 Coder 480B...');
      
      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: this.getSystemPrompt(analysisLevel)
        },
        {
          role: 'user',
          content: analysisPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.1, // Low temperature for consistent analysis
        maxTokens: 8000,  // Large token limit for detailed analysis
        topP: 0.9,
        timeout: this.timeout
      });

      if (!response.success) {
        throw new Error(response.error || 'Failed to get analysis response');
      }

      console.log('✅ Raw analysis received from Qwen 3 Coder 480B');
      
      // Parse and enhance the analysis
      const parsedAnalysis = await this.parseAndEnhanceAnalysis(
        response.data.content || response.data,
        resumeText,
        targetRole,
        targetIndustry
      );

      // Add market intelligence
      const marketIntelligence = await this.generateMarketIntelligence(
        parsedAnalysis,
        targetRole,
        targetIndustry
      );

      // Combine all analysis components
      const comprehensiveAnalysis = {
        ...parsedAnalysis,
        marketIntelligence,
        analysisMetadata: {
          version: this.analysisVersion,
          model: this.qwenModel,
          analysisLevel,
          timestamp: new Date().toISOString(),
          processingTime: Date.now() - (this.startTime || Date.now())
        }
      };

      console.log('🎯 Enhanced resume analysis completed successfully');
      return comprehensiveAnalysis;

    } catch (error) {
      console.error('❌ Enhanced resume analysis failed:', error);
      throw new Error(`Enhanced analysis failed: ${error.message}`);
    }
  }

  /**
   * Build comprehensive analysis prompt for Qwen 3 Coder 480B
   */
  buildComprehensiveAnalysisPrompt(resumeText, targetRole, targetIndustry, analysisLevel) {
    const roleContext = targetRole ? `Target Role: ${targetRole}` : 'General Technology Position';
    const industryContext = targetIndustry ? `Target Industry: ${targetIndustry}` : 'Technology';
    const industrySkills = this.industrySkillMaps[targetIndustry?.toLowerCase()] || this.industrySkillMaps.technology;

    return `
As an expert resume analyst with deep expertise in ${industryContext} recruitment, perform a ${analysisLevel} analysis of this resume for a ${roleContext}.

INDUSTRY CONTEXT:
- Target Industry: ${industryContext}
- Core Skills Expected: ${industrySkills.core.join(', ')}
- Emerging Skills Valued: ${industrySkills.emerging.join(', ')}
- Key Soft Skills: ${industrySkills.soft.join(', ')}

RESUME CONTENT:
${resumeText}

Provide analysis in this EXACT JSON structure with comprehensive insights:

{
  "overall": {
    "score": 85,
    "grade": "A-",
    "summary": "Detailed 3-sentence summary of overall assessment",
    "competitiveLevel": "Top 10% of candidates",
    "marketability": 88,
    "hiringProbability": "Very High",
    "standoutFactors": ["Unique strength 1", "Unique strength 2"],
    "riskFactors": ["Potential concern 1", "Potential concern 2"]
  },
  "sections": {
    "personalInfo": {
      "score": 90,
      "found": true,
      "completeness": "Complete",
      "issues": ["Any formatting issues"],
      "suggestions": ["Professional email recommendation", "LinkedIn optimization"],
      "professionalPresence": 85
    },
    "professionalSummary": {
      "score": 75,
      "found": true,
      "wordCount": 45,
      "impact": "Medium",
      "keywordAlignment": 70,
      "brandPositioning": "Clear but could be stronger",
      "suggestions": ["Add quantifiable achievements", "Include industry keywords"],
      "rewriteExample": "Example of improved summary"
    },
    "experience": {
      "score": 82,
      "found": true,
      "totalYears": 5.5,
      "relevantYears": 4.2,
      "positionProgression": "Good",
      "achievementQuantification": 60,
      "industryRelevance": 85,
      "leadershipIndications": true,
      "gapAnalysis": ["6-month gap in 2022"],
      "suggestions": ["Quantify all achievements", "Add more leadership examples"]
    },
    "education": {
      "score": 88,
      "found": true,
      "relevance": "Highly Relevant",
      "institutions": ["University Name"],
      "certifications": 3,
      "continuousLearning": true,
      "suggestions": ["Add recent certifications", "Include relevant coursework"]
    },
    "skills": {
      "score": 75,
      "found": true,
      "technicalSkills": ["JavaScript", "Python", "React"],
      "softSkills": ["Leadership", "Communication"],
      "industrySkills": ["AWS", "Docker"],
      "emergingSkills": ["AI/ML"],
      "skillsMatrix": {
        "core": 80,
        "emerging": 40,
        "soft": 70
      },
      "missingCriticalSkills": ["Kubernetes", "Cloud Architecture"],
      "suggestions": ["Add cloud certifications", "Highlight problem-solving skills"]
    },
    "projects": {
      "score": 70,
      "found": true,
      "count": 2,
      "relevance": "Moderate",
      "technicalDepth": "Good",
      "businessImpact": "Moderate",
      "suggestions": ["Add quantifiable project outcomes", "Include more recent projects"]
    },
    "achievements": {
      "score": 65,
      "quantifiedAchievements": 3,
      "impactLevel": "Medium",
      "recognitions": 1,
      "suggestions": ["Add percentage improvements", "Include team achievements"]
    }
  },
  "technicalAnalysis": {
    "keywords": {
      "score": 78,
      "relevantKeywords": ["JavaScript", "React", "Node.js"],
      "missingKeywords": ["TypeScript", "GraphQL", "Microservices"],
      "keywordDensity": 5.2,
      "contextualRelevance": 85,
      "recommendedKeywords": ["DevOps", "Agile", "Scrum"]
    },
    "formatting": {
      "score": 82,
      "readability": "Good",
      "structure": "Well-organized",
      "consistency": "Mostly consistent",
      "atsCompatibility": 78,
      "visualAppeal": 75,
      "issues": ["Inconsistent date formats"],
      "strengths": ["Clear section headers", "Good use of bullet points"]
    },
    "content": {
      "score": 80,
      "actionVerbUsage": 85,
      "quantificationLevel": 60,
      "industryLanguage": 88,
      "storytelling": 70,
      "uniqueValueProposition": 65,
      "suggestions": ["Use more powerful action verbs", "Add more metrics"]
    },
    "length": {
      "score": 85,
      "wordCount": 450,
      "pageCount": 1.2,
      "density": "Appropriate",
      "feedback": "Good length for experience level"
    },
    "readability": {
      "score": 88,
      "fleschScore": 65,
      "avgSentenceLength": 12,
      "feedback": "Easy to read and understand"
    }
  },
  "competencyMapping": {
    "leadership": {
      "score": 70,
      "evidence": ["Led team of 5", "Managed project budget"],
      "level": "Emerging Leader",
      "developmentNeeds": ["Strategic thinking", "Change management"]
    },
    "technicalExpertise": {
      "score": 82,
      "coreCompetencies": ["Full-stack development", "Database design"],
      "advancedSkills": ["System architecture"],
      "certifications": ["AWS Solutions Architect"],
      "learningTrajectory": "Strong upward trend"
    },
    "businessAcumen": {
      "score": 65,
      "marketUnderstanding": "Moderate",
      "customerFocus": "Good",
      "resultsDriven": 75,
      "suggestions": ["Add business impact metrics", "Include customer success stories"]
    }
  },
  "careerProgression": {
    "trajectoryAnalysis": "Positive upward trend",
    "promotionReadiness": "High",
    "nextLogicalRoles": ["Senior Developer", "Tech Lead", "Engineering Manager"],
    "skillGapsForAdvancement": ["Team management", "Architecture design"],
    "timeToPromotion": "6-12 months with focused development"
  },
  "industryPositioning": {
    "marketFit": 85,
    "salaryBand": "$95,000 - $120,000",
    "demandLevel": "High",
    "competitorAnalysis": "Above average compared to peer group",
    "uniqueDifferentiators": ["Full-stack expertise", "Startup experience"]
  },
  "recommendations": {
    "immediate": [
      "Add quantifiable achievements with percentages/dollar amounts",
      "Include 2-3 recent technical projects with business impact",
      "Add relevant industry certifications to skills section"
    ],
    "shortTerm": [
      "Obtain cloud architecture certification",
      "Add leadership experience examples",
      "Create portfolio showcasing key projects"
    ],
    "longTerm": [
      "Pursue advanced technical leadership roles",
      "Build thought leadership through technical writing/speaking",
      "Expand into emerging technologies like AI/ML"
    ],
    "examples": [
      {
        "section": "experience",
        "before": "Developed web applications using React",
        "after": "Architected and delivered 3 scalable React applications serving 10,000+ daily users, reducing page load time by 40%"
      },
      {
        "section": "skills",
        "before": "JavaScript, React, Node.js",
        "after": "Advanced JavaScript (ES6+), React.js with Redux, Node.js with Express, RESTful API Design, MongoDB"
      }
    ]
  },
  "strengths": [
    "Strong technical foundation in modern web technologies",
    "Demonstrated ability to deliver complex projects",
    "Good balance of technical and soft skills",
    "Continuous learning mindset evident from recent certifications"
  ],
  "weaknesses": [
    "Limited quantification of achievements and impact",
    "Insufficient leadership and team management examples",
    "Missing emerging technology skills for career advancement",
    "Professional summary lacks compelling personal brand"
  ],
  "competitiveAdvantage": {
    "uniqueStrengths": ["Full-stack expertise", "Startup agility"],
    "marketPosition": "Strong candidate in competitive market",
    "differentiationStrategy": "Emphasize cross-functional technical skills and business impact"
  }
}

CRITICAL: Return ONLY the JSON object. No additional text or formatting.`;
  }

  /**
   * Get system prompt based on analysis level
   */
  getSystemPrompt(analysisLevel) {
    const basePrompt = `You are an elite resume analysis AI powered by Qwen 3 Coder 480B, with expertise equivalent to a senior HR executive, technical recruiter, and career strategist combined. You have analyzed over 100,000 resumes and have deep knowledge of:

- Current job market trends and requirements
- ATS optimization strategies
- Industry-specific skill requirements
- Career progression patterns
- Compensation benchmarking
- Technical competency assessment
- Leadership potential evaluation

Your analysis should be:
- Data-driven and objective
- Actionable and specific
- Industry-aware and context-sensitive
- Forward-looking for career development
- Comprehensive yet concise`;

    const levelSpecificPrompts = {
      basic: basePrompt + `\n\nProvide a focused analysis covering essential elements: overall scoring, key sections review, and top 3 recommendations.`,
      
      standard: basePrompt + `\n\nProvide a thorough analysis including detailed section scoring, technical assessment, keyword analysis, and comprehensive recommendations.`,
      
      comprehensive: basePrompt + `\n\nProvide an exhaustive analysis including all standard elements plus competency mapping, career progression analysis, market positioning, competitive advantage assessment, and strategic career development recommendations. This is the premium analysis level.`
    };

    return levelSpecificPrompts[analysisLevel] || levelSpecificPrompts.comprehensive;
  }

  /**
   * Parse and enhance the AI-generated analysis
   */
  async parseAndEnhanceAnalysis(rawAnalysis, resumeText, targetRole, targetIndustry) {
    try {
      console.log('🔍 Parsing Qwen 3 Coder 480B analysis response...');
      
      // Clean and parse JSON
      let cleanedAnalysis = rawAnalysis;
      
      // Remove any markdown formatting
      cleanedAnalysis = cleanedAnalysis.replace(/```json\s*/gi, '').replace(/```\s*/g, '');
      
      // Find JSON content
      const jsonStart = cleanedAnalysis.indexOf('{');
      const jsonEnd = cleanedAnalysis.lastIndexOf('}');
      
      if (jsonStart === -1 || jsonEnd === -1) {
        throw new Error('No valid JSON found in analysis response');
      }
      
      const jsonStr = cleanedAnalysis.substring(jsonStart, jsonEnd + 1);
      let parsedAnalysis;
      
      try {
        parsedAnalysis = JSON.parse(jsonStr);
      } catch (parseError) {
        console.warn('⚠️ Direct JSON parse failed, attempting fix...');
        parsedAnalysis = this.attemptJSONFix(jsonStr);
      }

      // Validate and enhance the parsed analysis
      parsedAnalysis = this.validateAndEnhanceAnalysis(parsedAnalysis, resumeText);
      
      // Add calculated metrics
      parsedAnalysis = this.addCalculatedMetrics(parsedAnalysis, resumeText, targetRole, targetIndustry);
      
      console.log('✅ Analysis parsing and enhancement completed');
      return parsedAnalysis;
      
    } catch (error) {
      console.error('❌ Analysis parsing failed:', error);
      return this.generateFallbackAnalysis(resumeText, targetRole, targetIndustry);
    }
  }

  /**
   * Attempt to fix malformed JSON from AI response
   */
  attemptJSONFix(jsonStr) {
    try {
      // Common fixes for AI-generated JSON
      let fixed = jsonStr
        .replace(/,(\s*[}\]])/g, '$1') // Remove trailing commas
        .replace(/([{,]\s*)(\w+):/g, '$1"$2":') // Quote unquoted keys
        .replace(/:\s*([^",\[\]{}]+)([,}\]])/g, ':"$1"$2') // Quote unquoted string values
        .replace(/"(\d+)"/g, '$1'); // Unquote numeric values
      
      return JSON.parse(fixed);
    } catch (fixError) {
      console.error('JSON fix attempt failed:', fixError);
      throw fixError;
    }
  }

  /**
   * Validate and enhance analysis structure
   */
  validateAndEnhanceAnalysis(analysis, resumeText) {
    // Ensure required structure exists
    const requiredSections = ['overall', 'sections', 'technicalAnalysis', 'recommendations', 'strengths', 'weaknesses'];
    
    requiredSections.forEach(section => {
      if (!analysis[section]) {
        console.warn(`⚠️ Missing required section: ${section}`);
        analysis[section] = this.getDefaultSection(section);
      }
    });

    // Validate and fix scores
    this.validateScores(analysis);
    
    // Enhance with additional insights
    analysis.enhancedInsights = this.generateEnhancedInsights(analysis, resumeText);
    
    return analysis;
  }

  /**
   * Add calculated metrics based on resume content
   */
  addCalculatedMetrics(analysis, resumeText, targetRole, targetIndustry) {
    const wordCount = resumeText.split(/\s+/).length;
    const sentenceCount = resumeText.split(/[.!?]+/).length;
    const avgWordsPerSentence = Math.round(wordCount / sentenceCount);
    
    // Add content metrics
    analysis.contentMetrics = {
      wordCount,
      sentenceCount,
      avgWordsPerSentence,
      readabilityLevel: this.calculateReadabilityScore(resumeText),
      keywordDensity: this.calculateKeywordDensity(resumeText, targetRole, targetIndustry),
      actionVerbCount: this.countActionVerbs(resumeText),
      quantificationLevel: this.assessQuantificationLevel(resumeText)
    };

    // Add competitive scoring
    analysis.competitiveScoring = {
      overallPercentile: this.calculatePercentile(analysis.overall.score),
      sectionPercentiles: this.calculateSectionPercentiles(analysis.sections),
      improvementPotential: this.calculateImprovementPotential(analysis),
      marketReadiness: this.assessMarketReadiness(analysis, targetRole, targetIndustry)
    };

    return analysis;
  }

  /**
   * Generate market intelligence insights
   */
  async generateMarketIntelligence(analysis, targetRole, targetIndustry) {
    try {
      console.log('📊 Generating market intelligence insights...');
      
      const marketPrompt = `Based on the resume analysis provided, generate market intelligence insights for a ${targetRole || 'Software Developer'} in ${targetIndustry || 'Technology'}.

Analysis Summary:
- Overall Score: ${analysis.overall?.score || 'N/A'}
- Key Skills: ${analysis.sections?.skills?.technicalSkills?.join(', ') || 'N/A'}
- Experience Level: ${analysis.sections?.experience?.totalYears || 'N/A'} years

Provide market intelligence in JSON format:
{
  "marketDemand": {
    "level": "High/Medium/Low",
    "trendDirection": "Growing/Stable/Declining",
    "demandScore": 85,
    "regionalHotspots": ["San Francisco", "Seattle", "New York"]
  },
  "salaryInsights": {
    "estimatedRange": "$80,000 - $120,000",
    "marketPosition": "Above Average",
    "factors": ["High-demand skills", "Strong experience"]
  },
  "skillsInDemand": {
    "hotSkills": ["React", "AWS", "Kubernetes"],
    "emergingSkills": ["AI/ML", "Web3"],
    "decliningSkills": ["jQuery", "Legacy PHP"]
  },
  "careerAdvice": {
    "nextSteps": ["Obtain cloud certification", "Build leadership experience"],
    "timeframe": "6-12 months",
    "successProbability": "High"
  }
}`;

      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: 'You are a market research analyst specializing in technology career intelligence and salary benchmarking.'
        },
        {
          role: 'user',
          content: marketPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.2,
        maxTokens: 1500
      });

      if (response.success) {
        const marketData = JSON.parse(response.data.content || response.data);
        console.log('✅ Market intelligence generated successfully');
        return marketData;
      } else {
        return this.getDefaultMarketIntelligence(targetRole, targetIndustry);
      }

    } catch (error) {
      console.warn('⚠️ Market intelligence generation failed:', error.message);
      return this.getDefaultMarketIntelligence(targetRole, targetIndustry);
    }
  }

  /**
   * Advanced ATS Compatibility Analysis
   */
  async analyzeATSCompatibility(resumeText, targetATS = 'general') {
    try {
      console.log(`🤖 Analyzing ATS compatibility for ${targetATS} platform...`);
      
      const atsRequirements = this.atsRequirements[targetATS] || this.atsRequirements.workday;
      
      const atsPrompt = `Analyze this resume for ATS (Applicant Tracking System) compatibility, specifically optimized for ${targetATS} platform.

ATS Platform Requirements:
- Preferred formats: ${atsRequirements.preferredFormats.join(', ')}
- Section headers: ${atsRequirements.sectionHeaders.join(', ')}
- Keyword density: ${atsRequirements.keywordDensity.min}-${atsRequirements.keywordDensity.max}%
- Special requirements: ${atsRequirements.specialRequirements.join(', ')}

RESUME CONTENT:
${resumeText}

Provide detailed ATS analysis in JSON format:
{
  "overallScore": 82,
  "compatibility": "good",
  "platformSpecific": {
    "targetPlatform": "${targetATS}",
    "optimizationLevel": "Well Optimized",
    "parseabilityScore": 88
  },
  "formatting": {
    "score": 85,
    "issues": ["Custom bullet points may not parse correctly"],
    "strengths": ["Clean section headers", "Consistent date formatting"],
    "recommendations": ["Use standard bullet points", "Simplify formatting"]
  },
  "keywords": {
    "score": 78,
    "density": 5.2,
    "relevantKeywords": ["JavaScript", "React", "Node.js"],
    "missingKeywords": ["Agile", "Scrum", "CI/CD"],
    "keywordPlacement": "Good in skills section, needs improvement in experience"
  },
  "structure": {
    "score": 90,
    "sectionOrganization": "Excellent",
    "headerRecognition": "Perfect",
    "contactInfoParsing": "Good"
  },
  "contentOptimization": {
    "score": 75,
    "jobTitleMatching": 85,
    "skillsAlignment": 70,
    "experienceRelevance": 80
  },
  "improvements": [
    "Add more industry-specific keywords throughout experience section",
    "Use standard bullet points instead of custom symbols",
    "Include exact job title matches in experience descriptions",
    "Add skills section with both hard and soft skills",
    "Ensure consistent date formatting (MM/YYYY)"
  ],
  "atsOptimizationTips": [
    "Use exact keywords from job descriptions",
    "Place most important keywords in first 1/3 of resume",
    "Include variations of key skills (e.g., 'JavaScript' and 'JS')",
    "Use industry-standard section headers",
    "Keep formatting simple and consistent"
  ]
}`;

      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: 'You are an ATS optimization expert with deep knowledge of how different ATS platforms parse and score resumes. Provide specific, actionable recommendations.'
        },
        {
          role: 'user',
          content: atsPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.1,
        maxTokens: 2500
      });

      if (response.success) {
        const atsAnalysis = JSON.parse(response.data.content || response.data);
        console.log('✅ ATS compatibility analysis completed');
        return atsAnalysis;
      } else {
        return this.getFallbackATSAnalysis(targetATS);
      }

    } catch (error) {
      console.error('❌ ATS analysis failed:', error);
      return this.getFallbackATSAnalysis(targetATS);
    }
  }

  /**
   * Career Progression Analysis
   */
  async analyzeCareerProgression(resumeText, currentRole, targetRole, industry) {
    try {
      console.log('📈 Analyzing career progression opportunities...');
      
      const progressionPrompt = `Analyze career progression potential from ${currentRole} to ${targetRole} in ${industry} industry.

Current Resume:
${resumeText}

Provide career progression analysis in JSON format:
{
  "currentPosition": {
    "level": "Mid-level Developer",
    "marketValue": "$95,000 - $115,000",
    "experienceYears": 4.5,
    "skillsAssessment": "Strong technical foundation"
  },
  "targetPosition": {
    "level": "Senior Developer / Tech Lead",
    "expectedSalary": "$130,000 - $160,000",
    "timeframe": "12-18 months",
    "feasibility": "High"
  },
  "skillGapAnalysis": {
    "criticalGaps": ["Team leadership", "System architecture"],
    "emergingSkills": ["Cloud architecture", "DevOps"],
    "enhancementAreas": ["Communication", "Mentoring"]
  },
  "developmentPlan": {
    "immediate": ["Lead a small project team", "Get AWS certification"],
    "shortTerm": ["Take on architecture responsibilities", "Mentor junior developers"],
    "longTerm": ["Drive technical strategy", "Build cross-functional relationships"]
  },
  "careerPathways": [
    {
      "path": "Technical Leadership",
      "roles": ["Senior Developer", "Tech Lead", "Principal Engineer"],
      "timeline": "2-4 years"
    },
    {
      "path": "Engineering Management",
      "roles": ["Team Lead", "Engineering Manager", "Director"],
      "timeline": "3-5 years"
    }
  ],
  "marketReadiness": {
    "score": 75,
    "readinessLevel": "Good",
    "timeToMarket": "6-9 months with focused development"
  }
}`;

      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: 'You are a senior career strategist specializing in technology career progression and professional development planning.'
        },
        {
          role: 'user',
          content: progressionPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.2,
        maxTokens: 2000
      });

      if (response.success) {
        const progressionAnalysis = JSON.parse(response.data.content || response.data);
        console.log('✅ Career progression analysis completed');
        return progressionAnalysis;
      } else {
        return this.getDefaultProgressionAnalysis(currentRole, targetRole);
      }

    } catch (error) {
      console.warn('⚠️ Career progression analysis failed:', error.message);
      return this.getDefaultProgressionAnalysis(currentRole, targetRole);
    }
  }

  /**
   * Helper Methods
   */
  validateScores(analysis) {
    const validateScore = (score, fallback = 70) => {
      if (typeof score !== 'number' || isNaN(score) || score < 0 || score > 100) {
        return fallback;
      }
      return Math.round(score);
    };

    // Validate overall score
    if (analysis.overall) {
      analysis.overall.score = validateScore(analysis.overall.score, 70);
      analysis.overall.marketability = validateScore(analysis.overall.marketability, analysis.overall.score);
    }

    // Validate section scores
    if (analysis.sections) {
      Object.keys(analysis.sections).forEach(section => {
        if (analysis.sections[section] && typeof analysis.sections[section] === 'object') {
          analysis.sections[section].score = validateScore(analysis.sections[section].score, 70);
        }
      });
    }

    // Validate technical analysis scores
    if (analysis.technicalAnalysis) {
      Object.keys(analysis.technicalAnalysis).forEach(area => {
        if (analysis.technicalAnalysis[area] && typeof analysis.technicalAnalysis[area] === 'object') {
          analysis.technicalAnalysis[area].score = validateScore(analysis.technicalAnalysis[area].score, 70);
        }
      });
    }
  }

  calculateReadabilityScore(text) {
    const sentences = text.split(/[.!?]+/).length;
    const words = text.split(/\s+/).length;
    const avgWordsPerSentence = words / sentences;
    
    // Simplified readability score
    if (avgWordsPerSentence <= 15) return 90;
    if (avgWordsPerSentence <= 20) return 80;
    if (avgWordsPerSentence <= 25) return 70;
    return 60;
  }

  calculateKeywordDensity(text, targetRole, targetIndustry) {
    const words = text.toLowerCase().split(/\s+/);
    const totalWords = words.length;
    
    const industrySkills = this.industrySkillMaps[targetIndustry?.toLowerCase()] || this.industrySkillMaps.technology;
    const allSkills = [...industrySkills.core, ...industrySkills.emerging, ...industrySkills.soft];
    
    let keywordCount = 0;
    allSkills.forEach(skill => {
      const skillWords = skill.toLowerCase().split(/\s+/);
      keywordCount += this.countOccurrences(text.toLowerCase(), skillWords.join(' '));
    });
    
    return Math.round((keywordCount / totalWords) * 100 * 10) / 10;
  }

  countActionVerbs(text) {
    const actionVerbs = [
      'achieved', 'implemented', 'developed', 'created', 'managed', 'led', 'designed',
      'built', 'optimized', 'improved', 'delivered', 'collaborated', 'coordinated'
    ];
    
    let count = 0;
    actionVerbs.forEach(verb => {
      count += this.countOccurrences(text.toLowerCase(), verb);
    });
    
    return count;
  }

  assessQuantificationLevel(text) {
    const quantifiers = /(\d+%|\$\d+|\d+\+|increased|decreased|improved|reduced)/gi;
    const matches = text.match(quantifiers);
    return matches ? matches.length : 0;
  }

  countOccurrences(text, word) {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = text.match(regex);
    return matches ? matches.length : 0;
  }

  calculatePercentile(score) {
    if (score >= 90) return 95;
    if (score >= 80) return 80;
    if (score >= 70) return 65;
    if (score >= 60) return 50;
    if (score >= 50) return 35;
    return 20;
  }

  calculateSectionPercentiles(sections) {
    const percentiles = {};
    Object.keys(sections).forEach(section => {
      if (sections[section] && sections[section].score) {
        percentiles[section] = this.calculatePercentile(sections[section].score);
      }
    });
    return percentiles;
  }

  calculateImprovementPotential(analysis) {
    const currentScore = analysis.overall?.score || 70;
    const maxPotential = 95; // Realistic maximum
    const improvementPoints = maxPotential - currentScore;
    
    return {
      currentScore,
      potentialScore: maxPotential,
      improvementPoints,
      improvementPercentage: Math.round((improvementPoints / currentScore) * 100),
      feasibilityLevel: improvementPoints <= 15 ? 'High' : improvementPoints <= 25 ? 'Medium' : 'Challenging'
    };
  }

  assessMarketReadiness(analysis, targetRole, targetIndustry) {
    const overallScore = analysis.overall?.score || 70;
    const experienceRelevance = analysis.sections?.experience?.industryRelevance || 70;
    const skillsAlignment = analysis.sections?.skills?.skillsMatrix?.core || 70;
    
    const readinessScore = Math.round((overallScore + experienceRelevance + skillsAlignment) / 3);
    
    let readinessLevel;
    if (readinessScore >= 85) readinessLevel = 'Market Ready';
    else if (readinessScore >= 75) readinessLevel = 'Nearly Ready';
    else if (readinessScore >= 65) readinessLevel = 'Needs Enhancement';
    else readinessLevel = 'Requires Significant Improvement';
    
    return {
      score: readinessScore,
      level: readinessLevel,
      competitiveness: readinessScore >= 80 ? 'Competitive' : 'Below Average',
      estimatedTimeToReady: readinessScore >= 75 ? '1-3 months' : '3-6 months'
    };
  }

  /**
   * Fallback and Default Methods
   */
  generateFallbackAnalysis(resumeText, targetRole, targetIndustry) {
    console.log('🛡️ Generating fallback analysis...');
    
    const wordCount = resumeText.split(/\s+/).length;
    const baseScore = wordCount > 300 ? 75 : 65;
    
    return {
      overall: {
        score: baseScore,
        grade: this.scoreToGrade(baseScore),
        summary: `Resume analysis completed with ${wordCount} words. Professional review recommended for detailed feedback.`,
        competitiveLevel: 'Average candidate',
        marketability: baseScore - 5,
        hiringProbability: 'Moderate'
      },
      sections: {
        personalInfo: { score: 80, found: true, suggestions: ['Verify contact information is current'] },
        professionalSummary: { score: 60, found: true, suggestions: ['Enhance with quantifiable achievements'] },
        experience: { score: baseScore, found: true, suggestions: ['Add more specific accomplishments'] },
        education: { score: 75, found: true, suggestions: ['Include relevant coursework if applicable'] },
        skills: { score: 65, found: true, suggestions: ['Organize skills by proficiency level'] }
      },
      technicalAnalysis: {
        keywords: { score: 60, recommendedKeywords: ['Add industry-specific keywords'] },
        formatting: { score: 70, strengths: ['Readable format'] },
        content: { score: baseScore, suggestions: ['Quantify achievements with metrics'] }
      },
      recommendations: {
        immediate: ['Add quantifiable achievements', 'Enhance professional summary', 'Include relevant keywords'],
        shortTerm: ['Obtain industry certifications', 'Add portfolio projects'],
        longTerm: ['Develop leadership experience', 'Build thought leadership']
      },
      strengths: ['Resume submitted for analysis'],
      weaknesses: ['Requires professional enhancement'],
      analysisMetadata: {
        version: this.analysisVersion,
        model: 'fallback',
        analysisLevel: 'basic',
        timestamp: new Date().toISOString()
      }
    };
  }

  getDefaultSection(sectionName) {
    const defaults = {
      overall: { score: 70, grade: 'C+', summary: 'Basic analysis available' },
      sections: {},
      technicalAnalysis: { keywords: {}, formatting: {}, content: {} },
      recommendations: { immediate: [], shortTerm: [], longTerm: [] },
      strengths: [],
      weaknesses: []
    };
    
    return defaults[sectionName] || {};
  }

  getDefaultMarketIntelligence(targetRole, targetIndustry) {
    return {
      marketDemand: {
        level: 'Medium',
        trendDirection: 'Stable',
        demandScore: 70
      },
      salaryInsights: {
        estimatedRange: 'Market rate',
        marketPosition: 'Average'
      },
      skillsInDemand: {
        hotSkills: ['Technical skills', 'Communication'],
        emergingSkills: ['AI/ML', 'Cloud Computing']
      },
      careerAdvice: {
        nextSteps: ['Enhance technical skills', 'Build professional network'],
        timeframe: '6-12 months'
      }
    };
  }

  getFallbackATSAnalysis(targetATS) {
    return {
      overallScore: 70,
      compatibility: 'fair',
      platformSpecific: {
        targetPlatform: targetATS,
        optimizationLevel: 'Needs Improvement'
      },
      improvements: [
        'Use standard formatting',
        'Add relevant keywords',
        'Improve section organization'
      ],
      atsOptimizationTips: [
        'Keep formatting simple',
        'Use standard section headers',
        'Include relevant keywords'
      ]
    };
  }

  getDefaultProgressionAnalysis(currentRole, targetRole) {
    return {
      currentPosition: {
        level: currentRole || 'Current Role',
        skillsAssessment: 'Baseline assessment'
      },
      targetPosition: {
        level: targetRole || 'Target Role',
        feasibility: 'Moderate'
      },
      skillGapAnalysis: {
        criticalGaps: ['Professional development needed'],
        enhancementAreas: ['Skill building recommended']
      },
      developmentPlan: {
        immediate: ['Identify key development areas'],
        shortTerm: ['Build targeted skills']
      }
    };
  }

  scoreToGrade(score) {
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

  generateEnhancedInsights(analysis, resumeText) {
    return {
      keyFindings: [
        `Resume demonstrates ${analysis.overall?.competitiveLevel || 'moderate'} potential`,
        `Technical skills alignment: ${analysis.sections?.skills?.industrySkills?.length || 0} relevant skills identified`,
        `Experience relevance: ${analysis.sections?.experience?.industryRelevance || 'moderate'} for target role`
      ],
      improvementROI: {
        highImpact: ['Quantify achievements', 'Add industry keywords'],
        mediumImpact: ['Improve formatting', 'Add certifications'],
        lowEffort: ['Fix typos', 'Update contact info']
      },
      uniqueValueProposition: analysis.competitiveAdvantage?.uniqueStrengths || ['Professional experience'],
      marketDifferentiators: analysis.competitiveAdvantage?.differentiationStrategy || 'Standard positioning'
    };
  }
}

module.exports = new EnhancedResumeAnalysisService();
