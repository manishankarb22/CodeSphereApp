const mongoose = require('mongoose');
const AIMentor = require('../models/AIMentor');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

async function fixAIMentorPersonalities() {
  try {
    console.log('🔧 Starting AI Mentor personality fix...');
    
    // Find all AI Mentors without proper personality
    const mentors = await AIMentor.find({
      $or: [
        { personality: { $exists: false } },
        { personality: null },
        { 'personality.name': { $exists: false } }
      ]
    });
    
    console.log(`Found ${mentors.length} mentors that need personality fixes`);
    
    let fixedCount = 0;
    
    for (const mentor of mentors) {
      console.log(`Fixing mentor ${mentor._id}...`);
      
      // Set default personality if it doesn't exist or is incomplete
      if (!mentor.personality || !mentor.personality.name) {
        mentor.personality = {
          name: 'Alex',
          style: 'encouraging',
          responseLength: 'adaptive',
          explanation_preference: 'examples',
          motivationLevel: 'medium',
          useEmojis: true,
          focusAreas: ['concept-explanation', 'doubt-resolution', 'practice-generation']
        };
      }
      
      // Ensure learning analytics exists with defaults
      if (!mentor.learningAnalytics) {
        mentor.learningAnalytics = {
          conceptsLearned: [],
          conceptsMastered: [],
          conceptsStruggling: [],
          learningStyle: 'visual',
          preferredDifficulty: 'intermediate',
          questionsAsked: 0,
          conceptsExplored: 0,
          quizzesGenerated: 0,
          studyPlansCreated: 0,
          totalInteractionTime: 0,
          learningStreak: 0,
          weeklyGoals: {
            questionsToAsk: 10,
            conceptsToLearn: 5,
            practiceQuizzes: 3
          },
          weeklyProgress: {
            questionsAsked: 0,
            conceptsLearned: 0,
            quizzesCompleted: 0
          }
        };
      } else {
        // Ensure all required fields exist in learning analytics
        if (!mentor.learningAnalytics.conceptsLearned) mentor.learningAnalytics.conceptsLearned = [];
        if (!mentor.learningAnalytics.conceptsMastered) mentor.learningAnalytics.conceptsMastered = [];
        if (!mentor.learningAnalytics.conceptsStruggling) mentor.learningAnalytics.conceptsStruggling = [];
        if (!mentor.learningAnalytics.learningStyle) mentor.learningAnalytics.learningStyle = 'visual';
        if (!mentor.learningAnalytics.preferredDifficulty) mentor.learningAnalytics.preferredDifficulty = 'intermediate';
        if (mentor.learningAnalytics.questionsAsked === undefined) mentor.learningAnalytics.questionsAsked = 0;
        if (mentor.learningAnalytics.conceptsExplored === undefined) mentor.learningAnalytics.conceptsExplored = 0;
        if (mentor.learningAnalytics.quizzesGenerated === undefined) mentor.learningAnalytics.quizzesGenerated = 0;
        if (mentor.learningAnalytics.studyPlansCreated === undefined) mentor.learningAnalytics.studyPlansCreated = 0;
        if (mentor.learningAnalytics.totalInteractionTime === undefined) mentor.learningAnalytics.totalInteractionTime = 0;
        if (mentor.learningAnalytics.learningStreak === undefined) mentor.learningAnalytics.learningStreak = 0;
        
        if (!mentor.learningAnalytics.weeklyGoals) {
          mentor.learningAnalytics.weeklyGoals = {
            questionsToAsk: 10,
            conceptsToLearn: 5,
            practiceQuizzes: 3
          };
        }
        
        if (!mentor.learningAnalytics.weeklyProgress) {
          mentor.learningAnalytics.weeklyProgress = {
            questionsAsked: 0,
            conceptsLearned: 0,
            quizzesCompleted: 0
          };
        }
      }
      
      // Ensure context exists
      if (!mentor.context) {
        mentor.context = {
          recentConcepts: [],
          userQuestions: [],
          mentorSuggestions: [],
          learningObjectives: [],
          keyTerms: []
        };
      }
      
      // Ensure progress tracking exists
      if (!mentor.progressTracking) {
        mentor.progressTracking = {
          conceptProgress: [],
          weakAreas: [],
          strongAreas: [],
          recommendedActions: [],
          nextMilestones: []
        };
      }
      
      // Ensure conversations array exists
      if (!mentor.conversations) {
        mentor.conversations = [];
      }
      
      // Ensure totalSessions is set
      if (mentor.totalSessions === undefined) {
        mentor.totalSessions = 0;
      }
      
      await mentor.save();
      fixedCount++;
      console.log(`✅ Fixed mentor ${mentor._id}`);
    }
    
    console.log(`🎉 Successfully fixed ${fixedCount} AI Mentors!`);
    
  } catch (error) {
    console.error('❌ Error fixing AI Mentor personalities:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
  }
}

// Run the fix
fixAIMentorPersonalities();
