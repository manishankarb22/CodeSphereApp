const nvidiaService = require('./nvidiaService');
const { getModelById } = require('../config/aiModels');

class CareerIntelligenceService {
  constructor() {
    this.qwenModel = 'qwen/qwen3-coder-480b-a35b-instruct';
    this.version = '1.0';

    // Industry salary data and trends
    this.industryData = {
      technology: {
        averageSalaryRange: { min: 70000, max: 200000 },
        growthRate: 12.5,
        hotRoles: [
          'AI/ML Engineer', 'DevOps Engineer', 'Cloud Architect', 
          'Full-Stack Developer', 'Data Scientist', 'Cybersecurity Specialist'
        ],
        emergingTrends: [
          'AI/ML Integration', 'Edge Computing', 'Quantum Computing',
          'Sustainable Tech', 'AR/VR Development', 'Blockchain Applications'
        ],
        skillDemand: {
          'JavaScript': { demand: 95, trend: 'stable' },
          'Python': { demand: 98, trend: 'growing' },
          'React': { demand: 90, trend: 'stable' },
          'AWS': { demand: 92, trend: 'growing' },
          'Docker': { demand: 85, trend: 'growing' },
          'Kubernetes': { demand: 88, trend: 'growing' },
          'AI/ML': { demand: 97, trend: 'exploding' },
          'TypeScript': { demand: 82, trend: 'growing' }
        }
      },
      finance: {
        averageSalaryRange: { min: 65000, max: 180000 },
        growthRate: 8.3,
        hotRoles: [
          'FinTech Developer', 'Risk Analyst', 'Investment Banker',
          'Financial Planner', 'Compliance Officer', 'Quantitative Analyst'
        ],
        emergingTrends: [
          'Digital Banking', 'Cryptocurrency', 'RegTech Solutions',
          'Robo-Advisors', 'Open Banking', 'ESG Investing'
        ],
        skillDemand: {
          'Excel': { demand: 89, trend: 'stable' },
          'SQL': { demand: 85, trend: 'stable' },
          'Python': { demand: 78, trend: 'growing' },
          'Tableau': { demand: 72, trend: 'growing' },
          'Risk Management': { demand: 88, trend: 'stable' },
          'Bloomberg Terminal': { demand: 75, trend: 'stable' }
        }
      },
      healthcare: {
        averageSalaryRange: { min: 55000, max: 150000 },
        growthRate: 15.2,
        hotRoles: [
          'Telehealth Specialist', 'Health Informatics', 'Nurse Practitioner',
          'Medical Coder', 'Healthcare Data Analyst', 'Clinical Research Coordinator'
        ],
        emergingTrends: [
          'Telemedicine', 'AI Diagnostics', 'Precision Medicine',
          'Digital Health', 'Health Analytics', 'Remote Patient Monitoring'
        ],
        skillDemand: {
          'HIPAA Compliance': { demand: 92, trend: 'stable' },
          'EHR Systems': { demand: 88, trend: 'stable' },
          'Clinical Research': { demand: 85, trend: 'growing' },
          'Healthcare Analytics': { demand: 80, trend: 'growing' },
          'Telemedicine': { demand: 95, trend: 'exploding' }
        }
      },
      marketing: {
        averageSalaryRange: { min: 45000, max: 130000 },
        growthRate: 10.1,
        hotRoles: [
          'Digital Marketing Manager', 'Growth Hacker', 'Content Strategist',
          'SEO Specialist', 'Marketing Automation Specialist', 'Brand Manager'
        ],
        emergingTrends: [
          'AI-Powered Marketing', 'Voice Search Optimization', 'Interactive Content',
          'Influencer Marketing', 'Privacy-First Marketing', 'Conversational Marketing'
        ],
        skillDemand: {
          'Google Analytics': { demand: 90, trend: 'stable' },
          'SEO': { demand: 88, trend: 'stable' },
          'Content Marketing': { demand: 85, trend: 'growing' },
          'Marketing Automation': { demand: 82, trend: 'growing' },
          'Social Media Marketing': { demand: 87, trend: 'stable' }
        }
      }
    };

    // Career progression pathways
    this.careerPathways = {
      'Junior Developer': [
        { role: 'Software Developer', years: '2-3', probability: 85 },
        { role: 'Senior Developer', years: '4-6', probability: 75 },
        { role: 'Tech Lead', years: '6-8', probability: 60 },
        { role: 'Engineering Manager', years: '8-10', probability: 45 }
      ],
      'Data Analyst': [
        { role: 'Senior Data Analyst', years: '2-4', probability: 80 },
        { role: 'Data Scientist', years: '4-6', probability: 70 },
        { role: 'Principal Data Scientist', years: '6-9', probability: 55 },
        { role: 'VP of Data', years: '10-12', probability: 35 }
      ],
      'Marketing Coordinator': [
        { role: 'Marketing Specialist', years: '2-3', probability: 85 },
        { role: 'Marketing Manager', years: '4-6', probability: 70 },
        { role: 'Senior Marketing Manager', years: '6-8', probability: 60 },
        { role: 'Director of Marketing', years: '8-12', probability: 40 }
      ]
    };

    // Geographic market data
    this.geographicData = {
      'San Francisco': { 
        techSalaryMultiplier: 1.45, 
        competitionLevel: 'very high',
        opportunityLevel: 'excellent',
        costOfLivingIndex: 244
      },
      'New York': { 
        techSalaryMultiplier: 1.35, 
        competitionLevel: 'very high',
        opportunityLevel: 'excellent',
        costOfLivingIndex: 187
      },
      'Seattle': { 
        techSalaryMultiplier: 1.25, 
        competitionLevel: 'high',
        opportunityLevel: 'excellent',
        costOfLivingIndex: 142
      },
      'Austin': { 
        techSalaryMultiplier: 1.15, 
        competitionLevel: 'moderate',
        opportunityLevel: 'good',
        costOfLivingIndex: 119
      },
      'Remote': { 
        techSalaryMultiplier: 1.1, 
        competitionLevel: 'high',
        opportunityLevel: 'good',
        costOfLivingIndex: 100
      }
    };
  }

  /**
   * Generate comprehensive career intelligence report
   */
  async generateCareerIntelligence(resumeAnalysis, preferences = {}) {
    try {
      console.log('🎯 Generating career intelligence insights...');

      const {
        targetRole = 'Software Developer',
        targetIndustry = 'technology',
        location = 'Remote',
        salaryExpectation = null,
        careerGoals = [],
        timeframe = '2-3 years'
      } = preferences;

      // Get industry and geographic data
      const industryData = this.industryData[targetIndustry.toLowerCase()] || this.industryData.technology;
      const locationData = this.geographicData[location] || this.geographicData.Remote;

      // Generate AI-powered insights
      const intelligencePrompt = this.buildCareerIntelligencePrompt(
        resumeAnalysis,
        targetRole,
        targetIndustry,
        location,
        industryData,
        locationData,
        preferences
      );

      const response = await nvidiaService.generateResponse([
        {
          role: 'system',
          content: this.getCareerIntelligenceSystemPrompt()
        },
        {
          role: 'user',
          content: intelligencePrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.2,
        maxTokens: 5000,
        timeout: 120000
      });

      if (!response.success) {
        throw new Error(response.error || 'Career intelligence generation failed');
      }

      console.log('✅ Career intelligence analysis completed');

      // Parse AI response and enhance with data
      const parsedIntelligence = this.parseCareerIntelligence(response.data.content || response.data);

      // Add market data and predictions
      const enhancedIntelligence = await this.enhanceWithMarketData(
        parsedIntelligence,
        resumeAnalysis,
        industryData,
        locationData,
        preferences
      );

      // Generate career roadmap
      const careerRoadmap = this.generateCareerRoadmap(
        resumeAnalysis,
        targetRole,
        industryData,
        timeframe
      );

      // Calculate salary predictions
      const salaryPredictions = this.calculateSalaryPredictions(
        resumeAnalysis,
        targetRole,
        industryData,
        locationData
      );

      return {
        ...enhancedIntelligence,
        careerRoadmap,
        salaryPredictions,
        marketInsights: this.generateMarketInsights(industryData, targetRole),
        skillRecommendations: this.generateSkillRecommendations(
          resumeAnalysis,
          industryData,
          targetRole
        ),
        networkingStrategy: this.generateNetworkingStrategy(targetRole, targetIndustry, location),
        metadata: {
          version: this.version,
          model: this.qwenModel,
          generatedAt: new Date().toISOString(),
          targetRole,
          targetIndustry,
          location,
          analysisDepth: 'comprehensive'
        }
      };

    } catch (error) {
      console.error('❌ Career intelligence generation failed:', error);
      return this.getFallbackCareerIntelligence(preferences);
    }
  }

  /**
   * Build career intelligence analysis prompt
   */
  buildCareerIntelligencePrompt(resumeAnalysis, targetRole, targetIndustry, location, industryData, locationData, preferences) {
    const currentExperience = resumeAnalysis.sections?.experience?.totalYears || 2;
    const currentSkills = resumeAnalysis.sections?.skills?.technicalSkills || [];
    const overallScore = resumeAnalysis.overall?.score || 70;

    return `
Analyze career progression opportunities and provide strategic career intelligence for transitioning to ${targetRole} in ${targetIndustry} industry.

CURRENT PROFILE:
- Overall Resume Score: ${overallScore}/100
- Years of Experience: ${currentExperience}
- Current Skills: ${currentSkills.join(', ')}
- Industry Competitiveness: ${resumeAnalysis.competitiveScoring?.marketReadiness?.level || 'Moderate'}
- Location Preference: ${location}

MARKET CONTEXT:
- Industry Growth Rate: ${industryData.growthRate}%
- Average Salary Range: $${industryData.averageSalaryRange.min.toLocaleString()} - $${industryData.averageSalaryRange.max.toLocaleString()}
- Location Salary Multiplier: ${locationData.techSalaryMultiplier}x
- Competition Level: ${locationData.competitionLevel}
- Hot Roles: ${industryData.hotRoles.join(', ')}
- Emerging Trends: ${industryData.emergingTrends.join(', ')}

USER PREFERENCES:
- Career Goals: ${preferences.careerGoals?.join(', ') || 'Professional growth'}
- Timeline: ${preferences.timeframe || '2-3 years'}
- Salary Expectation: ${preferences.salaryExpectation || 'Market rate'}

Provide comprehensive career intelligence in this EXACT JSON format:

{
  "executiveSummary": {
    "careerViability": "High/Medium/Low",
    "timeToGoal": "6-12 months",
    "probabilityOfSuccess": 85,
    "keySuccessFactors": ["Factor 1", "Factor 2", "Factor 3"],
    "primaryChallenges": ["Challenge 1", "Challenge 2"],
    "competitivePosition": "Strong candidate with targeted skill development needed"
  },
  "marketAnalysis": {
    "demandLevel": "High/Medium/Low",
    "competitionIntensity": "Very High/High/Moderate/Low",
    "salaryTrends": {
      "direction": "Growing/Stable/Declining",
      "annualGrowthRate": 8.5,
      "driverFactors": ["AI adoption", "Digital transformation"]
    },
    "jobAvailability": {
      "currentOpenings": "High/Medium/Low",
      "projectedGrowth": "15% over next 2 years",
      "seasonalTrends": "Peak hiring in Q1 and Q3"
    },
    "geographicInsights": {
      "bestMarkets": ["San Francisco", "Seattle", "Austin"],
      "emergingMarkets": ["Denver", "Nashville", "Raleigh"],
      "remoteOpportunities": "Excellent/Good/Fair/Limited"
    }
  },
  "skillGapAnalysis": {
    "criticalGaps": [
      {
        "skill": "Kubernetes",
        "importance": "high",
        "timeToAcquire": "2-3 months",
        "learningPath": "Online courses + hands-on projects"
      },
      {
        "skill": "System Design",
        "importance": "high",
        "timeToAcquire": "4-6 months",
        "learningPath": "Books + mock interviews + practice"
      }
    ],
    "enhancementAreas": [
      {
        "skill": "Leadership",
        "currentLevel": "Beginner",
        "targetLevel": "Intermediate",
        "developmentStrategy": "Lead small projects, mentor juniors"
      }
    ],
    "emergingSkills": [
      {
        "skill": "AI/ML",
        "marketDemand": 97,
        "learningPriority": "high",
        "timeInvestment": "6-12 months"
      }
    ]
  },
  "careerPathOptions": [
    {
      "pathway": "Technical Leadership Track",
      "roles": ["Senior Developer", "Tech Lead", "Principal Engineer"],
      "timeline": "2-5 years",
      "skillRequirements": ["Advanced technical skills", "Mentoring", "Architecture"],
      "salaryProgression": ["$120K", "$150K", "$200K+"],
      "feasibility": "High"
    },
    {
      "pathway": "Management Track",
      "roles": ["Team Lead", "Engineering Manager", "Director"],
      "timeline": "3-6 years",
      "skillRequirements": ["People management", "Strategic thinking", "Business acumen"],
      "salaryProgression": ["$130K", "$170K", "$220K+"],
      "feasibility": "Medium"
    }
  ],
  "actionPlan": {
    "immediate": [
      {
        "action": "Complete Kubernetes certification",
        "timeframe": "3 months",
        "impact": "high",
        "resources": ["CKA certification", "Hands-on labs"]
      },
      {
        "action": "Build portfolio project with microservices",
        "timeframe": "2 months",
        "impact": "high",
        "resources": ["GitHub", "AWS free tier"]
      }
    ],
    "shortTerm": [
      {
        "action": "Lead a technical initiative at current job",
        "timeframe": "6 months",
        "impact": "medium",
        "resources": ["Internal projects", "Cross-team collaboration"]
      }
    ],
    "longTerm": [
      {
        "action": "Develop thought leadership through technical writing",
        "timeframe": "12 months",
        "impact": "medium",
        "resources": ["Tech blogs", "Conference speaking"]
      }
    ]
  },
  "personalBranding": {
    "uniqueValueProposition": "Full-stack developer with strong problem-solving skills and startup experience",
    "brandingStrategy": {
      "linkedinOptimization": "Highlight technical achievements and learning journey",
      "portfolioFocus": "Showcase scalable solutions and clean architecture",
      "networkingApproach": "Engage with tech communities and open source projects"
    },
    "contentStrategy": [
      "Share technical insights on LinkedIn",
      "Contribute to open source projects",
      "Write technical blog posts",
      "Participate in tech meetups"
    ]
  },
  "negotiationInsights": {
    "salaryExpectations": {
      "currentMarketValue": "$95,000 - $125,000",
      "target6Months": "$110,000 - $140,000",
      "target12Months": "$125,000 - $160,000"
    },
    "negotiationLeverage": [
      "High-demand technical skills",
      "Proven track record of delivery",
      "Cross-functional collaboration experience"
    ],
    "benefitsToNegotiate": [
      "Remote work flexibility",
      "Professional development budget",
      "Stock options or equity",
      "Additional PTO"
    ]
  },
  "riskMitigation": {
    "potentialObstacles": [
      "High competition for senior roles",
      "Rapid technology changes",
      "Economic uncertainty"
    ],
    "mitigationStrategies": [
      "Continuous learning and upskilling",
      "Building diverse skill portfolio",
      "Maintaining strong professional network"
    ],
    "contingencyPlans": [
      "Consider adjacent roles if primary target unavailable",
      "Explore consulting or freelance opportunities",
      "Geographic flexibility for better opportunities"
    ]
  }
}

CRITICAL: Return ONLY the JSON object. No additional text.`;
  }

  /**
   * Get career intelligence system prompt
   */
  getCareerIntelligenceSystemPrompt() {
    return `You are an elite career intelligence AI powered by Qwen 3 Coder 480B, with expertise equivalent to a senior career strategist, executive recruiter, and industry analyst combined. You have deep knowledge of:

- Current job market dynamics and trends across industries
- Salary benchmarking and compensation strategies
- Career progression patterns and success factors
- Skill demand forecasting and technology trends
- Geographic market variations and opportunities
- Personal branding and professional positioning
- Negotiation strategies and market positioning

Your analysis should be:
- Data-driven with specific, actionable insights
- Realistic about market conditions and competition
- Strategic in approach with clear timelines
- Personalized based on individual profile and goals
- Forward-looking with emerging trend awareness
- Practical with concrete next steps

You analyze market data, career trajectories, and industry trends to provide strategic career guidance that maximizes professional growth and earning potential.`;
  }

  /**
   * Parse career intelligence response
   */
  parseCareerIntelligence(rawResponse) {
    try {
      console.log('🔍 Parsing career intelligence response...');

      let cleanedResponse = rawResponse;
      cleanedResponse = cleanedResponse.replace(/```json\s*/gi, '').replace(/```\s*/g, '');

      const jsonStart = cleanedResponse.indexOf('{');
      const jsonEnd = cleanedResponse.lastIndexOf('}');

      if (jsonStart === -1 || jsonEnd === -1) {
        throw new Error('No valid JSON found in career intelligence response');
      }

      const jsonStr = cleanedResponse.substring(jsonStart, jsonEnd + 1);

      try {
        return JSON.parse(jsonStr);
      } catch (parseError) {
        console.warn('⚠️ Direct JSON parse failed, attempting fix...');
        return this.attemptJSONFix(jsonStr);
      }

    } catch (error) {
      console.error('❌ Career intelligence parsing failed:', error);
      return this.getFallbackCareerIntelligence();
    }
  }

  /**
   * Enhance with market data and predictions
   */
  async enhanceWithMarketData(intelligence, resumeAnalysis, industryData, locationData, preferences) {
    try {
      // Add skill demand predictions
      intelligence.skillDemandForecast = this.generateSkillDemandForecast(industryData);
      
      // Add competitive analysis
      intelligence.competitiveAnalysis = this.generateCompetitiveAnalysis(
        resumeAnalysis, 
        preferences.targetRole, 
        industryData
      );

      // Add ROI analysis for skill investments
      intelligence.skillInvestmentROI = this.calculateSkillInvestmentROI(
        intelligence.skillGapAnalysis,
        industryData
      );

      // Add market timing insights
      intelligence.marketTiming = this.generateMarketTimingInsights(industryData, preferences.targetRole);

      return intelligence;

    } catch (error) {
      console.warn('⚠️ Market data enhancement failed:', error.message);
      return intelligence;
    }
  }

  /**
   * Generate career roadmap
   */
  generateCareerRoadmap(resumeAnalysis, targetRole, industryData, timeframe) {
    const currentLevel = this.assessCurrentLevel(resumeAnalysis);
    const targetLevel = this.getTargetLevel(targetRole);
    
    return {
      overview: {
        startingPoint: currentLevel,
        destination: targetLevel,
        estimatedTimeframe: timeframe,
        difficultyLevel: this.calculateDifficultyLevel(currentLevel, targetLevel)
      },
      milestones: this.generateMilestones(currentLevel, targetLevel, timeframe),
      criticalPath: this.identifyCriticalPath(currentLevel, targetLevel),
      alternativePaths: this.generateAlternativePaths(targetRole, industryData),
      progressMetrics: this.defineProgressMetrics(targetRole),
      reviewPoints: this.scheduleReviewPoints(timeframe)
    };
  }

  /**
   * Calculate salary predictions
   */
  calculateSalaryPredictions(resumeAnalysis, targetRole, industryData, locationData) {
    const baseRange = industryData.averageSalaryRange;
    const locationMultiplier = locationData.techSalaryMultiplier;
    const experienceYears = resumeAnalysis.sections?.experience?.totalYears || 2;
    const skillsScore = resumeAnalysis.sections?.skills?.score || 70;

    // Experience adjustment
    let experienceMultiplier = 1.0;
    if (experienceYears < 2) experienceMultiplier = 0.8;
    else if (experienceYears < 5) experienceMultiplier = 1.0;
    else if (experienceYears < 10) experienceMultiplier = 1.2;
    else experienceMultiplier = 1.4;

    // Skills adjustment
    const skillsMultiplier = (skillsScore / 100) * 0.3 + 0.85;

    const adjustedMin = Math.round(baseRange.min * locationMultiplier * experienceMultiplier * skillsMultiplier);
    const adjustedMax = Math.round(baseRange.max * locationMultiplier * experienceMultiplier * skillsMultiplier);

    return {
      currentMarketValue: {
        min: adjustedMin,
        max: adjustedMax,
        median: Math.round((adjustedMin + adjustedMax) / 2),
        confidence: 'high'
      },
      projections: {
        sixMonths: {
          min: Math.round(adjustedMin * 1.05),
          max: Math.round(adjustedMax * 1.08),
          factors: ['Skill development', 'Market demand']
        },
        oneYear: {
          min: Math.round(adjustedMin * 1.12),
          max: Math.round(adjustedMax * 1.18),
          factors: ['Experience gain', 'Industry growth']
        },
        twoYears: {
          min: Math.round(adjustedMin * 1.25),
          max: Math.round(adjustedMax * 1.35),
          factors: ['Career advancement', 'Specialization']
        }
      },
      factors: {
        location: `${locationData.techSalaryMultiplier}x multiplier for location`,
        experience: `${experienceMultiplier}x for ${experienceYears} years experience`,
        skills: `${skillsMultiplier.toFixed(2)}x for current skill level`
      }
    };
  }

  /**
   * Generate market insights
   */
  generateMarketInsights(industryData, targetRole) {
    return {
      demandTrends: {
        overall: industryData.growthRate > 10 ? 'High Growth' : 'Moderate Growth',
        roleSpecific: this.getRoleSpecificDemand(targetRole, industryData),
        timeframe: 'Next 2-3 years',
        drivers: industryData.emergingTrends.slice(0, 3)
      },
      competitiveLandscape: {
        candidateSupply: 'High volume of candidates',
        skillGaps: 'Significant gaps in advanced technical skills',
        differentiation: 'Focus on emerging technologies and soft skills'
      },
      opportunityAreas: {
        highGrowthSegments: industryData.emergingTrends.slice(0, 5),
        underservedMarkets: ['Mid-size companies', 'Non-tech industries adopting tech'],
        emergingRoles: industryData.hotRoles.slice(0, 3)
      }
    };
  }

  /**
   * Generate skill recommendations
   */
  generateSkillRecommendations(resumeAnalysis, industryData, targetRole) {
    const currentSkills = resumeAnalysis.sections?.skills?.technicalSkills || [];
    const allIndustrySkills = Object.keys(industryData.skillDemand);
    
    const missingHighDemandSkills = allIndustrySkills.filter(skill => 
      industryData.skillDemand[skill].demand >= 85 &&
      !currentSkills.some(cs => cs.toLowerCase().includes(skill.toLowerCase()))
    );

    const emergingSkills = allIndustrySkills.filter(skill =>
      industryData.skillDemand[skill].trend === 'exploding' ||
      industryData.skillDemand[skill].trend === 'growing'
    );

    return {
      immediate: missingHighDemandSkills.slice(0, 3).map(skill => ({
        skill,
        demandScore: industryData.skillDemand[skill].demand,
        trend: industryData.skillDemand[skill].trend,
        timeToLearn: this.estimateSkillLearningTime(skill),
        priority: 'high',
        learningResources: this.getSkillLearningResources(skill)
      })),
      strategic: emergingSkills.slice(0, 3).map(skill => ({
        skill,
        demandScore: industryData.skillDemand[skill]?.demand || 80,
        trend: industryData.skillDemand[skill]?.trend || 'growing',
        timeToLearn: this.estimateSkillLearningTime(skill),
        priority: 'medium',
        futureValue: 'high'
      })),
      complementary: [
        'Communication Skills',
        'Leadership',
        'Project Management'
      ].map(skill => ({
        skill,
        type: 'soft skill',
        importance: 'high',
        developmentApproach: 'On-the-job learning + courses'
      }))
    };
  }

  /**
   * Generate networking strategy
   */
  generateNetworkingStrategy(targetRole, targetIndustry, location) {
    return {
      digitalPresence: {
        linkedin: {
          profileOptimization: 'Highlight target role keywords and achievements',
          contentStrategy: 'Share industry insights and technical learnings',
          engagement: 'Comment thoughtfully on industry leader posts'
        },
        github: {
          portfolioFocus: 'Showcase projects relevant to target role',
          contributionGoals: 'Contribute to 2-3 open source projects',
          collaboration: 'Participate in hackathons and coding challenges'
        },
        twitter: {
          followStrategy: 'Industry leaders and companies in target space',
          contentSharing: 'Technical insights and learning journey',
          engagement: 'Join tech Twitter conversations'
        }
      },
      offlineNetworking: {
        events: [
          'Local tech meetups',
          'Industry conferences',
          'Professional association events'
        ],
        communities: [
          'Professional associations',
          'Alumni networks',
          'Special interest groups'
        ],
        mentorship: {
          findMentors: 'Reach out to senior professionals in target role',
          beMentor: 'Mentor junior professionals to build leadership skills',
          peerGroups: 'Join or create peer learning groups'
        }
      },
      targetContacts: {
        recruiters: 'Build relationships with specialized recruiters',
        hiringManagers: 'Connect with hiring managers at target companies',
        peers: 'Network with professionals in similar roles',
        industryExperts: 'Follow and engage with thought leaders'
      },
      actionPlan: [
        'Update LinkedIn profile weekly',
        'Attend 1-2 networking events monthly',
        'Reach out to 5 new connections weekly',
        'Share 1 piece of valuable content weekly'
      ]
    };
  }

  /**
   * Helper Methods
   */
  generateSkillDemandForecast(industryData) {
    const forecast = {};
    Object.keys(industryData.skillDemand).forEach(skill => {
      const current = industryData.skillDemand[skill];
      let projectedDemand = current.demand;
      
      if (current.trend === 'exploding') projectedDemand += 15;
      else if (current.trend === 'growing') projectedDemand += 8;
      else if (current.trend === 'declining') projectedDemand -= 10;
      
      forecast[skill] = {
        current: current.demand,
        projected: Math.min(100, Math.max(0, projectedDemand)),
        trend: current.trend,
        confidence: current.trend === 'stable' ? 'high' : 'medium'
      };
    });
    
    return forecast;
  }

  generateCompetitiveAnalysis(resumeAnalysis, targetRole, industryData) {
    const overallScore = resumeAnalysis.overall?.score || 70;
    const skillsScore = resumeAnalysis.sections?.skills?.score || 70;
    
    return {
      currentPositioning: overallScore >= 85 ? 'Top 20%' : overallScore >= 75 ? 'Top 40%' : 'Average',
      keyStrengths: resumeAnalysis.strengths?.slice(0, 3) || ['Professional experience'],
      improvementAreas: resumeAnalysis.weaknesses?.slice(0, 3) || ['Skill development needed'],
      competitiveGaps: this.identifyCompetitiveGaps(skillsScore, industryData),
      differentiationStrategy: this.generateDifferentiationStrategy(resumeAnalysis)
    };
  }

  calculateSkillInvestmentROI(skillGapAnalysis, industryData) {
    if (!skillGapAnalysis?.criticalGaps) return {};
    
    return skillGapAnalysis.criticalGaps.reduce((roi, gap) => {
      const skill = gap.skill;
      const timeInvestment = this.parseTimeToAcquire(gap.timeToAcquire);
      const demandScore = industryData.skillDemand[skill]?.demand || 70;
      const salaryImpact = this.estimateSalaryImpact(skill, demandScore);
      
      roi[skill] = {
        timeInvestment,
        salaryImpact,
        demandScore,
        roi: Math.round(salaryImpact / timeInvestment),
        priority: gap.importance
      };
      
      return roi;
    }, {});
  }

  generateMarketTimingInsights(industryData, targetRole) {
    const currentQuarter = Math.floor((new Date().getMonth() + 3) / 3);
    
    return {
      bestHiringPeriods: ['Q1 (Jan-Mar)', 'Q3 (Jul-Sep)'],
      currentMarketCondition: industryData.growthRate > 10 ? 'Favorable' : 'Moderate',
      trendMomentum: industryData.growthRate > 15 ? 'Strong upward trend' : 'Steady growth',
      recommendedTiming: currentQuarter <= 2 ? 'Excellent time to job search' : 'Consider preparing for next hiring cycle'
    };
  }

  assessCurrentLevel(resumeAnalysis) {
    const experienceYears = resumeAnalysis.sections?.experience?.totalYears || 0;
    const overallScore = resumeAnalysis.overall?.score || 70;
    
    if (experienceYears < 2) return 'Entry Level';
    if (experienceYears < 5 && overallScore >= 75) return 'Mid Level';
    if (experienceYears < 8 && overallScore >= 80) return 'Senior Level';
    if (experienceYears >= 8 && overallScore >= 85) return 'Principal Level';
    return 'Mid Level';
  }

  getTargetLevel(targetRole) {
    if (targetRole.toLowerCase().includes('senior') || targetRole.toLowerCase().includes('lead')) {
      return 'Senior Level';
    }
    if (targetRole.toLowerCase().includes('principal') || targetRole.toLowerCase().includes('staff')) {
      return 'Principal Level';
    }
    if (targetRole.toLowerCase().includes('director') || targetRole.toLowerCase().includes('manager')) {
      return 'Management Level';
    }
    return 'Mid Level';
  }

  calculateDifficultyLevel(current, target) {
    const levels = ['Entry Level', 'Mid Level', 'Senior Level', 'Principal Level', 'Management Level'];
    const currentIndex = levels.indexOf(current);
    const targetIndex = levels.indexOf(target);
    const gap = targetIndex - currentIndex;
    
    if (gap <= 0) return 'Easy';
    if (gap === 1) return 'Moderate';
    if (gap === 2) return 'Challenging';
    return 'Difficult';
  }

  generateMilestones(currentLevel, targetLevel, timeframe) {
    // Simplified milestone generation
    const milestones = [];
    const timeframeMonths = this.parseTimeframe(timeframe);
    const quarterPoints = [
      Math.floor(timeframeMonths * 0.25),
      Math.floor(timeframeMonths * 0.5),
      Math.floor(timeframeMonths * 0.75),
      timeframeMonths
    ];

    milestones.push({
      milestone: 'Skill Development Phase',
      timeframe: `Month ${quarterPoints[0]}`,
      description: 'Complete critical skill gaps',
      success_criteria: 'Demonstrate proficiency in 2-3 new technologies'
    });

    milestones.push({
      milestone: 'Portfolio Enhancement',
      timeframe: `Month ${quarterPoints[1]}`,
      description: 'Build and showcase relevant projects',
      success_criteria: 'Complete 2-3 portfolio projects'
    });

    milestones.push({
      milestone: 'Network Building',
      timeframe: `Month ${quarterPoints[2]}`,
      description: 'Establish professional connections',
      success_criteria: 'Connect with 20+ relevant professionals'
    });

    milestones.push({
      milestone: 'Role Transition',
      timeframe: `Month ${quarterPoints[3]}`,
      description: 'Secure target position',
      success_criteria: 'Successfully transition to target role'
    });

    return milestones;
  }

  identifyCriticalPath(currentLevel, targetLevel) {
    return [
      'Assess current skill gaps',
      'Develop missing critical skills',
      'Build relevant portfolio projects',
      'Optimize professional profiles',
      'Network with industry professionals',
      'Apply to target positions',
      'Prepare for technical interviews',
      'Negotiate and transition to new role'
    ];
  }

  generateAlternativePaths(targetRole, industryData) {
    return [
      {
        path: 'Consulting Route',
        description: 'Build expertise through consulting projects',
        timeframe: '6-18 months',
        advantages: ['Diverse experience', 'Network building', 'Skill development'],
        considerations: ['Income variability', 'Client management']
      },
      {
        path: 'Internal Transition',
        description: 'Transition within current company',
        timeframe: '3-12 months',
        advantages: ['Known environment', 'Internal support', 'Faster transition'],
        considerations: ['Limited external perspective', 'Potential salary constraints']
      },
      {
        path: 'Bootcamp/Intensive Training',
        description: 'Accelerated skill development program',
        timeframe: '3-6 months intensive + 3-6 months application',
        advantages: ['Structured learning', 'Career services', 'Peer network'],
        considerations: ['Time investment', 'Program cost']
      }
    ];
  }

  defineProgressMetrics(targetRole) {
    return {
      skillDevelopment: 'Number of new technologies learned',
      portfolioGrowth: 'Number of relevant projects completed',
      networkExpansion: 'Number of professional connections made',
      applicationSuccess: 'Interview to application ratio',
      marketFeedback: 'Quality of recruiter and employer interest'
    };
  }

  scheduleReviewPoints(timeframe) {
    const months = this.parseTimeframe(timeframe);
    const reviewPoints = [];
    
    for (let i = 1; i <= months; i += 3) {
      reviewPoints.push({
        month: i,
        focus: i <= 3 ? 'Skill development progress' : 
               i <= 6 ? 'Portfolio and networking progress' : 
               'Job search and application progress',
        actions: [
          'Review goal progress',
          'Adjust strategy if needed',
          'Update professional profiles',
          'Plan next quarter activities'
        ]
      });
    }
    
    return reviewPoints;
  }

  getRoleSpecificDemand(targetRole, industryData) {
    if (industryData.hotRoles.includes(targetRole)) {
      return 'Very High';
    }
    return 'Moderate';
  }

  estimateSkillLearningTime(skill) {
    const learningTimes = {
      'JavaScript': '2-4 months',
      'Python': '2-4 months',
      'React': '1-3 months',
      'AWS': '3-6 months',
      'Docker': '1-2 months',
      'Kubernetes': '2-4 months',
      'AI/ML': '6-12 months',
      'TypeScript': '1-2 months'
    };
    
    return learningTimes[skill] || '2-4 months';
  }

  getSkillLearningResources(skill) {
    const resources = {
      'JavaScript': ['MDN Web Docs', 'freeCodeCamp', 'JavaScript.info'],
      'Python': ['Python.org tutorial', 'Automate the Boring Stuff', 'Python Crash Course'],
      'React': ['React docs', 'React course on Udemy', 'React projects on GitHub'],
      'AWS': ['AWS Free Tier', 'AWS Certified Solutions Architect', 'A Cloud Guru'],
      'Docker': ['Docker docs', 'Docker Mastery course', 'Play with Docker'],
      'Kubernetes': ['Kubernetes docs', 'CKA certification', 'Kubernetes the Hard Way']
    };
    
    return resources[skill] || ['Online courses', 'Documentation', 'Practice projects'];
  }

  identifyCompetitiveGaps(skillsScore, industryData) {
    const gaps = [];
    
    if (skillsScore < 80) {
      gaps.push('Technical skill depth');
    }
    
    gaps.push('Industry-specific experience');
    gaps.push('Professional network');
    
    return gaps;
  }

  generateDifferentiationStrategy(resumeAnalysis) {
    const strengths = resumeAnalysis.strengths || [];
    
    if (strengths.length > 0) {
      return `Leverage ${strengths[0]} combined with emerging technology skills`;
    }
    
    return 'Develop niche expertise in emerging technologies';
  }

  parseTimeToAcquire(timeString) {
    const months = timeString.match(/(\d+)/);
    return months ? parseInt(months[1]) : 3;
  }

  estimateSalaryImpact(skill, demandScore) {
    return Math.round(demandScore * 100); // Simplified calculation
  }

  parseTimeframe(timeframe) {
    const years = timeframe.match(/(\d+)\s*years?/);
    const months = timeframe.match(/(\d+)\s*months?/);
    
    if (years) return parseInt(years[1]) * 12;
    if (months) return parseInt(months[1]);
    return 24; // Default to 2 years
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

  /**
   * Analyze career progression for specific role transition
   */
  async analyzeCareerProgression(careerProfile) {
    try {
      const {
        currentRole,
        targetRole, 
        industry,
        experience,
        resumeText,
        currentAnalysis
      } = careerProfile;

      console.log(`📈 Analyzing career progression from ${currentRole} to ${targetRole}`);

      const industryData = this.industryData[industry?.toLowerCase()] || this.industryData.technology;
      const progressionPrompt = this.buildProgressionAnalysisPrompt(careerProfile, industryData);

      const response = await nvidiaService.generateResponse([
        {
          role: 'system', 
          content: this.getProgressionAnalysisSystemPrompt()
        },
        {
          role: 'user',
          content: progressionPrompt
        }
      ], {
        model: this.qwenModel,
        temperature: 0.2,
        maxTokens: 4000,
        timeout: 90000
      });

      if (response.success) {
        const parsed = this.parseCareerIntelligence(response.data.content || response.data);
        console.log('✅ Career progression analysis completed');
        return parsed;
      } else {
        console.warn('⚠️ Career progression analysis failed, using fallback');
        return this.getFallbackProgressionAnalysis(currentRole, targetRole);
      }

    } catch (error) {
      console.error('❌ Career progression analysis failed:', error);
      return this.getFallbackProgressionAnalysis(
        careerProfile.currentRole, 
        careerProfile.targetRole
      );
    }
  }

  /**
   * Generate market intelligence for role and industry
   */
  async generateMarketIntelligence(marketProfile) {
    try {
      const { role, industry, location, experience } = marketProfile;
      console.log(`📊 Generating market intelligence for ${role} in ${industry}`);

      const industryData = this.industryData[industry?.toLowerCase()] || this.industryData.technology;
      const locationData = this.geographicData[location] || this.geographicData.Remote;

      // Build market intelligence based on available data
      return {
        marketDemand: {
          level: industryData.growthRate > 10 ? 'High' : 'Medium',
          trendDirection: 'Growing',
          demandScore: Math.min(95, 70 + industryData.growthRate),
          regionalHotspots: ['San Francisco', 'Seattle', 'New York', 'Austin']
        },
        salaryInsights: {
          estimatedRange: `$${industryData.averageSalaryRange.min.toLocaleString()} - $${industryData.averageSalaryRange.max.toLocaleString()}`,
          marketPosition: 'Average to Above Average',
          factors: ['Industry growth', 'Skill demand', 'Geographic location']
        },
        skillsInDemand: {
          hotSkills: Object.keys(industryData.skillDemand)
            .filter(skill => industryData.skillDemand[skill].demand >= 90)
            .slice(0, 5),
          emergingSkills: Object.keys(industryData.skillDemand)
            .filter(skill => industryData.skillDemand[skill].trend === 'exploding')
            .slice(0, 3),
          decliningSkills: ['Legacy technologies', 'Outdated frameworks']
        },
        careerAdvice: {
          nextSteps: [
            'Develop high-demand skills',
            'Build professional network',
            'Create strong online presence'
          ],
          timeframe: '6-12 months',
          successProbability: 'High'
        }
      };

    } catch (error) {
      console.error('❌ Market intelligence generation failed:', error);
      return this.getDefaultMarketIntelligence(marketProfile.role, marketProfile.industry);
    }
  }

  /**
   * Analyze skills gap for target role
   */
  async analyzeSkillsGap(skillsProfile) {
    try {
      const { resumeText, currentSkills, targetRole, industry } = skillsProfile;
      console.log(`🎯 Analyzing skills gap for ${targetRole} in ${industry}`);

      const industryData = this.industryData[industry?.toLowerCase()] || this.industryData.technology;
      const requiredSkills = Object.keys(industryData.skillDemand)
        .filter(skill => industryData.skillDemand[skill].demand >= 80);
      
      const missingSkills = requiredSkills.filter(skill => 
        !currentSkills.some(cs => cs.toLowerCase().includes(skill.toLowerCase()))
      );

      const criticalGaps = missingSkills.slice(0, 5).map(skill => ({
        skill,
        importance: industryData.skillDemand[skill].demand >= 90 ? 'high' : 'medium',
        timeToAcquire: this.estimateSkillLearningTime(skill),
        learningPath: `Online courses + hands-on projects`,
        priority: industryData.skillDemand[skill].trend === 'exploding' ? 'urgent' : 'normal'
      }));

      return {
        criticalGaps,
        skillGapScore: Math.round((currentSkills.length / requiredSkills.length) * 100),
        developmentPlan: {
          immediate: criticalGaps.slice(0, 2),
          shortTerm: criticalGaps.slice(2, 4),
          longTerm: [
            {
              skill: 'Leadership',
              importance: 'high',
              timeToAcquire: '6-12 months',
              learningPath: 'Lead projects + mentoring'
            }
          ]
        },
        marketReadiness: {
          score: Math.round((currentSkills.length / requiredSkills.length) * 100),
          level: missingSkills.length <= 2 ? 'Ready' : missingSkills.length <= 5 ? 'Nearly Ready' : 'Needs Development',
          timeToReady: missingSkills.length <= 2 ? '1-3 months' : '3-6 months'
        }
      };

    } catch (error) {
      console.error('❌ Skills gap analysis failed:', error);
      return {
        criticalGaps: [
          {
            skill: 'Industry-specific skills',
            importance: 'high',
            timeToAcquire: '3-6 months',
            learningPath: 'Professional development'
          }
        ],
        skillGapScore: 70,
        marketReadiness: {
          score: 70,
          level: 'Needs Development',
          timeToReady: '3-6 months'
        }
      };
    }
  }

  buildProgressionAnalysisPrompt(careerProfile, industryData) {
    return `Analyze career progression from ${careerProfile.currentRole} to ${careerProfile.targetRole} in ${careerProfile.industry}.

Provide detailed progression analysis focusing on skill gaps, timeline, and actionable steps.`;
  }

  getProgressionAnalysisSystemPrompt() {
    return `You are a career progression analyst specializing in technology career paths and professional development strategies.`;
  }

  getFallbackProgressionAnalysis(currentRole, targetRole) {
    return {
      currentPosition: {
        level: currentRole || 'Current Role',
        skillsAssessment: 'Baseline assessment required'
      },
      targetPosition: {
        level: targetRole || 'Target Role',
        feasibility: 'Moderate with focused development'
      },
      skillGapAnalysis: {
        criticalGaps: ['Professional development needed'],
        enhancementAreas: ['Skill building recommended']
      },
      developmentPlan: {
        immediate: ['Assess current skills'],
        shortTerm: ['Build targeted competencies'],
        longTerm: ['Advance career progression']
      },
      marketReadiness: {
        score: 65,
        level: 'Developing',
        timeToReady: '6-12 months'
      }
    };
  }

  getDefaultMarketIntelligence(role, industry) {
    return {
      marketDemand: {
        level: 'Medium',
        trendDirection: 'Stable',
        demandScore: 75
      },
      salaryInsights: {
        estimatedRange: 'Competitive market rate',
        marketPosition: 'Average'
      },
      skillsInDemand: {
        hotSkills: ['Technical skills', 'Communication', 'Problem solving'],
        emergingSkills: ['AI/ML', 'Cloud computing', 'Data analysis']
      },
      careerAdvice: {
        nextSteps: ['Skill development', 'Professional networking'],
        timeframe: '6-12 months',
        successProbability: 'Good with focused effort'
      }
    };
  }

  getFallbackCareerIntelligence(preferences = {}) {
    return {
      executiveSummary: {
        careerViability: 'Medium',
        timeToGoal: '6-12 months',
        probabilityOfSuccess: 70,
        keySuccessFactors: ['Skill development', 'Network building', 'Market timing'],
        primaryChallenges: ['Competitive market', 'Skill gaps'],
        competitivePosition: 'Average candidate with development potential'
      },
      actionPlan: {
        immediate: [
          {
            action: 'Skills assessment and gap analysis',
            timeframe: '1 month',
            impact: 'high'
          }
        ],
        shortTerm: [
          {
            action: 'Develop critical missing skills',
            timeframe: '3-6 months',
            impact: 'high'
          }
        ],
        longTerm: [
          {
            action: 'Build professional network and personal brand',
            timeframe: '6-12 months',
            impact: 'medium'
          }
        ]
      },
      metadata: {
        version: this.version,
        model: 'fallback',
        generatedAt: new Date().toISOString(),
        analysisDepth: 'basic'
      }
    };
  }
}

module.exports = new CareerIntelligenceService();
