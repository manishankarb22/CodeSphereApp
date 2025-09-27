const mongoose = require('mongoose');

// Sample user ID (this will need to be replaced with actual admin user ID)
const ADMIN_USER_ID = new mongoose.Types.ObjectId();

const coursesData = [
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Complete React.js Mastery',
    description: 'Master React from fundamentals to advanced concepts including hooks, context, testing, and modern patterns. Build production-ready applications with confidence.',
    category: 'frontend',
    difficulty: 'intermediate',
    estimatedDuration: 2400, // 40 hours
    prerequisites: ['Basic JavaScript knowledge', 'HTML & CSS fundamentals'],
    tags: ['react', 'javascript', 'frontend', 'hooks', 'components', 'web-development'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    quizSettings: {
      questionsCount: 15,
      passingScore: 75,
      timeLimit: 45,
      allowRetakes: true,
      maxRetakes: 3,
      showCorrectAnswers: true
    },
    stats: {
      totalEnrollments: 1250,
      completionRate: 78,
      averageRating: 4.9,
      totalRatings: 892
    },
    modules: [
      {
        title: 'React Fundamentals',
        description: 'Learn JSX, components, props, and state management basics. Build your first React components and understand the core concepts.',
        order: 1,
        type: 'video',
        estimatedDuration: 180,
        content: {
          keyPoints: [
            'Understanding JSX syntax and its benefits',
            'Creating functional and class components',
            'Props: passing data between components',
            'State management with useState',
            'Event handling in React',
            'Conditional rendering techniques'
          ],
          videos: [{
            title: 'Introduction to React and JSX',
            duration: 1800,
            isRequired: true
          }],
          resources: [
            { title: 'React Official Documentation', url: 'https://reactjs.org/docs', type: 'reference' },
            { title: 'JSX Cheat Sheet', url: 'https://devhints.io/react', type: 'reference' }
          ]
        },
        completionCriteria: {
          videoWatchPercentage: 90,
          minimumTimeSpent: 150
        },
        aiMentor: {
          enabled: true,
          contextSummary: 'React fundamentals including JSX, components, props, and basic state management',
          suggestedQuestions: [
            'What is JSX and how is it different from HTML?',
            'How do I pass data between parent and child components?',
            'When should I use functional vs class components?'
          ],
          difficulty: 'beginner'
        }
      },
      {
        title: 'React Hooks Deep Dive',
        description: 'Master useState, useEffect, useContext, useReducer, and custom hooks. Learn modern React patterns and best practices.',
        order: 2,
        type: 'video',
        estimatedDuration: 240,
        content: {
          keyPoints: [
            'useState: managing component state',
            'useEffect: handling side effects and lifecycle',
            'useContext: consuming context values',
            'useReducer: complex state management',
            'Custom hooks: reusable stateful logic',
            'Hook rules and best practices'
          ],
          videos: [{
            title: 'Complete Guide to React Hooks',
            duration: 2400,
            isRequired: true
          }],
          resources: [
            { title: 'Hooks API Reference', url: 'https://reactjs.org/docs/hooks-reference.html', type: 'reference' },
            { title: 'Custom Hooks Examples', url: 'https://usehooks.com/', type: 'reference' }
          ]
        },
        completionCriteria: {
          videoWatchPercentage: 85,
          minimumTimeSpent: 200
        }
      },
      {
        title: 'Component Lifecycle & Effects',
        description: 'Understand component mounting, updating, unmounting and side effects. Master useEffect patterns and cleanup functions.',
        order: 3,
        type: 'video',
        estimatedDuration: 200,
        content: {
          keyPoints: [
            'Component lifecycle phases',
            'useEffect dependency arrays',
            'Cleanup functions and memory leaks',
            'Effect optimization techniques',
            'Conditional effects and performance'
          ]
        }
      },
      {
        title: 'State Management Patterns',
        description: 'Advanced state management with Context API, Redux, and Zustand. Learn when and how to use different state management solutions.',
        order: 4,
        type: 'video',
        estimatedDuration: 220,
        content: {
          keyPoints: [
            'Context API for prop drilling',
            'Redux Toolkit modern approach',
            'Zustand lightweight state management',
            'State patterns and architecture',
            'Global vs local state decisions'
          ]
        }
      },
      {
        title: 'React Router & Navigation',
        description: 'Client-side routing, nested routes, and navigation patterns. Build single-page applications with multiple views.',
        order: 5,
        type: 'video',
        estimatedDuration: 180,
        content: {
          keyPoints: [
            'React Router setup and configuration',
            'Nested routes and route parameters',
            'Navigation guards and protection',
            'Programmatic navigation',
            'Route-based code splitting'
          ]
        }
      }
      // Additional modules would continue here...
    ]
  },
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Machine Learning Fundamentals',
    description: 'Comprehensive introduction to ML algorithms, data preprocessing, model evaluation, and real-world applications. From theory to practice with Python.',
    category: 'datascience',
    difficulty: 'beginner',
    estimatedDuration: 3000, // 50 hours
    prerequisites: ['Basic Python programming', 'High school mathematics', 'Statistics basics'],
    tags: ['machine-learning', 'python', 'data-science', 'algorithms', 'ai', 'statistics'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    quizSettings: {
      questionsCount: 20,
      passingScore: 80,
      timeLimit: 60,
      allowRetakes: true,
      maxRetakes: 2,
      showCorrectAnswers: true
    },
    stats: {
      totalEnrollments: 2150,
      completionRate: 65,
      averageRating: 4.8,
      totalRatings: 1340
    },
    modules: [
      {
        title: 'Introduction to Machine Learning',
        description: 'ML concepts, types of learning, and problem identification. Understand the landscape of machine learning applications.',
        order: 1,
        type: 'video',
        estimatedDuration: 120,
        content: {
          keyPoints: [
            'What is Machine Learning and AI',
            'Types of learning: supervised, unsupervised, reinforcement',
            'ML pipeline and workflow',
            'Problem types: classification, regression, clustering',
            'Real-world ML applications',
            'Ethics and bias in ML'
          ],
          videos: [{
            title: 'Introduction to Machine Learning Concepts',
            duration: 1500,
            isRequired: true
          }],
          resources: [
            { title: 'ML Glossary', url: 'https://developers.google.com/machine-learning/glossary', type: 'reference' },
            { title: 'AI Ethics Guidelines', url: 'https://ai.google/principles/', type: 'reference' }
          ]
        },
        aiMentor: {
          enabled: true,
          contextSummary: 'Introduction to machine learning concepts, types, and applications',
          suggestedQuestions: [
            'What is the difference between supervised and unsupervised learning?',
            'How do I know which ML algorithm to use for my problem?',
            'What are the ethical considerations in machine learning?'
          ],
          difficulty: 'beginner'
        }
      },
      {
        title: 'Python for Data Science',
        description: 'NumPy, Pandas, Matplotlib fundamentals for data manipulation. Master the essential Python libraries for data science.',
        order: 2,
        type: 'video',
        estimatedDuration: 240,
        content: {
          keyPoints: [
            'NumPy arrays and mathematical operations',
            'Pandas DataFrames for data manipulation',
            'Data loading and saving techniques',
            'Basic data visualization with Matplotlib',
            'Data cleaning and preprocessing',
            'Working with different data formats'
          ]
        }
      },
      {
        title: 'Data Preprocessing & EDA',
        description: 'Data cleaning, feature engineering, and exploratory data analysis. Learn to prepare data for machine learning models.',
        order: 3,
        type: 'video',
        estimatedDuration: 220,
        content: {
          keyPoints: [
            'Data cleaning techniques and missing values',
            'Outlier detection and treatment',
            'Feature engineering and creation',
            'Exploratory data analysis (EDA) techniques',
            'Data visualization for insights',
            'Feature selection methods'
          ]
        }
      },
      {
        title: 'Statistics for ML',
        description: 'Descriptive statistics, probability, distributions, and hypothesis testing. Build the mathematical foundation for ML.',
        order: 4,
        type: 'video',
        estimatedDuration: 200,
        content: {
          keyPoints: [
            'Descriptive statistics and data summary',
            'Probability theory and distributions',
            'Central limit theorem',
            'Hypothesis testing and p-values',
            'Correlation vs causation',
            'Confidence intervals'
          ]
        }
      },
      {
        title: 'Linear Regression',
        description: 'Simple and multiple linear regression, assumptions, and evaluation. Your first machine learning algorithm.',
        order: 5,
        type: 'video',
        estimatedDuration: 180,
        content: {
          keyPoints: [
            'Simple linear regression concepts',
            'Multiple linear regression',
            'Linear regression assumptions',
            'R-squared and model evaluation',
            'Regularization: Ridge and Lasso',
            'Interpreting coefficients'
          ]
        }
      }
      // Additional modules would continue here...
    ]
  },
  // Additional courses
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Advanced JavaScript & ES6+',
    description: 'Master modern JavaScript features, async programming, and advanced concepts for professional web development.',
    category: 'javascript',
    difficulty: 'intermediate',
    estimatedDuration: 1800, // 30 hours
    prerequisites: ['Basic JavaScript knowledge', 'DOM manipulation experience'],
    tags: ['javascript', 'es6', 'async', 'promises', 'modern-js'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    stats: {
      totalEnrollments: 850,
      completionRate: 82,
      averageRating: 4.7,
      totalRatings: 623
    },
    modules: [
      {
        title: 'ES6+ Features',
        description: 'Arrow functions, destructuring, template literals, spread/rest operators and other modern JavaScript features.',
        order: 1,
        type: 'video',
        estimatedDuration: 180,
        content: {
          keyPoints: [
            'Arrow functions and lexical this',
            'Destructuring arrays and objects',
            'Template literals and string interpolation',
            'Spread and rest operators',
            'Default parameters',
            'Enhanced object literals'
          ]
        }
      }
    ]
  },
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Full-Stack Web Development',
    description: 'Complete web development with React, Node.js, Express, and MongoDB. Build and deploy full-stack applications.',
    category: 'fullstack',
    difficulty: 'advanced',
    estimatedDuration: 3600, // 60 hours
    prerequisites: ['HTML, CSS, JavaScript', 'React knowledge', 'Node.js basics'],
    tags: ['fullstack', 'react', 'nodejs', 'express', 'mongodb', 'web-development'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    stats: {
      totalEnrollments: 950,
      completionRate: 68,
      averageRating: 4.9,
      totalRatings: 712
    }
  },
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Data Structures & Algorithms',
    description: 'Master fundamental data structures and algorithmic problem solving for coding interviews and efficient programming.',
    category: 'algorithms',
    difficulty: 'intermediate',
    estimatedDuration: 2400, // 40 hours
    prerequisites: ['Programming fundamentals', 'Basic mathematics'],
    tags: ['algorithms', 'data-structures', 'problem-solving', 'coding-interviews'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    stats: {
      totalEnrollments: 1100,
      completionRate: 72,
      averageRating: 4.8,
      totalRatings: 856
    }
  },
  {
    _id: new mongoose.Types.ObjectId(),
    title: 'Python for Beginners',
    description: 'Learn Python programming from basics to intermediate concepts. Perfect starting point for programming newcomers.',
    category: 'python',
    difficulty: 'beginner',
    estimatedDuration: 1500, // 25 hours
    prerequisites: ['No prior programming experience required'],
    tags: ['python', 'programming', 'beginner', 'syntax', 'fundamentals'],
    status: 'published',
    createdBy: ADMIN_USER_ID,
    stats: {
      totalEnrollments: 1800,
      completionRate: 85,
      averageRating: 4.6,
      totalRatings: 1320
    }
  }
];

const categories = [
  'programming',
  'science', 
  'design',
  'business',
  'mathematics'
];

module.exports = {
  coursesData,
  categories,
  ADMIN_USER_ID
};
