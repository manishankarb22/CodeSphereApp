const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Module = require('../models/Module');
const User = require('../models/User');
require('dotenv').config();

// Connect to MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/codesperhee', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ MongoDB connected successfully');
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error);
    process.exit(1);
  }
};

// Create or get admin user for course creation
const getOrCreateAdmin = async () => {
  let adminUser = await User.findOne({ email: 'admin@codesperhee.com' });
  
  if (!adminUser) {
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash('Admin@123', 12);
    
    adminUser = new User({
      name: 'Course Administrator',
      email: 'admin@codesperhee.com',
      password: hashedPassword,
      role: 'admin',
      isVerified: true,
      createdAt: new Date(),
      updatedAt: new Date()
    });
    
    await adminUser.save();
    console.log('✅ Admin user created');
  }
  
  return adminUser;
};

// React Native Course Data with Real Content
const createReactNativeCourse = async (adminUserId) => {
  console.log('🚀 Creating React Native Course...');

  // Check if course already exists
  const existingTopic = await Topic.findOne({ title: 'Complete React Native Development' });
  if (existingTopic) {
    console.log('⚠️ Course already exists. Deleting existing course...');
    await Module.deleteMany({ topicId: existingTopic._id });
    await Topic.findByIdAndDelete(existingTopic._id);
  }

  // Create the main topic/course
  const reactNativeTopic = new Topic({
    title: 'Complete React Native Development',
    description: 'Master React Native development from basics to advanced concepts. Build real-world mobile apps for iOS and Android using React Native, covering navigation, state management, APIs, animations, and deployment.',
    category: 'programming',
    difficulty: 'intermediate',
    estimatedDuration: 2400, // 40 hours
    prerequisites: ['Basic JavaScript knowledge', 'Understanding of React concepts', 'Mobile app development interest'],
    tags: ['React Native', 'Mobile Development', 'JavaScript', 'iOS', 'Android', 'Cross-platform'],
    status: 'published',
    createdBy: adminUserId,
    quizSettings: {
      questionsCount: 15,
      passingScore: 75,
      timeLimit: 45,
      allowRetakes: true,
      maxRetakes: 3,
      showCorrectAnswers: true
    },
    stats: {
      totalEnrollments: 0,
      completionRate: 0,
      averageRating: 4.8,
      totalRatings: 0
    }
  });

  await reactNativeTopic.save();
  console.log('✅ React Native topic created');

  // Course modules with real content
  const modules = [
    {
      order: 1,
      title: 'Introduction to React Native',
      description: 'Get started with React Native development. Understand what React Native is, its advantages, and set up your development environment.',
      type: 'intro',
      estimatedDuration: 60,
      content: {
        introText: 'Welcome to the Complete React Native Development course! React Native is a powerful framework that allows you to build native mobile applications using React and JavaScript. In this comprehensive course, you will learn everything from setting up your development environment to deploying production-ready apps to app stores.',
        keyPoints: [
          'What is React Native and how it works',
          'Advantages of cross-platform development',
          'Development environment setup',
          'Understanding the React Native ecosystem',
          'First React Native app creation'
        ],
        videos: [
          {
            title: 'React Native Tutorial for Beginners',
            url: 'https://www.youtube.com/watch?v=0-S5a0eXPoc',
            duration: 3600, // 1 hour
            thumbnail: 'https://img.youtube.com/vi/0-S5a0eXPoc/maxresdefault.jpg',
            transcript: 'Complete introduction to React Native covering setup, basic concepts, and first app creation',
            isRequired: true
          }
        ],
        resources: [
          {
            title: 'React Native Official Documentation - Getting Started',
            url: 'https://reactnative.dev/docs/getting-started',
            type: 'reference'
          },
          {
            title: 'React Native Environment Setup Guide',
            url: 'https://reactnative.dev/docs/environment-setup',
            type: 'reference'
          },
          {
            title: 'React Native GitHub Repository',
            url: 'https://github.com/facebook/react-native',
            type: 'reference'
          },
          {
            title: 'Expo Documentation',
            url: 'https://docs.expo.dev/',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 2,
        minimumTimeSpent: 45
      },
      aiMentor: {
        enabled: true,
        contextSummary: 'Introduction to React Native framework, development environment setup, and basic concepts',
        suggestedQuestions: [
          'What are the main advantages of React Native?',
          'How do I set up my development environment?',
          'What is the difference between React Native and React?'
        ],
        difficulty: 'beginner'
      }
    },
    {
      order: 2,
      title: 'Core Components and Styling',
      description: 'Learn about essential React Native components like View, Text, Image, ScrollView and master styling with Flexbox.',
      type: 'video',
      estimatedDuration: 90,
      content: {
        videos: [
          {
            title: 'React Native Core Components Tutorial',
            url: 'https://www.youtube.com/watch?v=qSRrxpdMpVc',
            duration: 2400, // 40 minutes
            thumbnail: 'https://img.youtube.com/vi/qSRrxpdMpVc/maxresdefault.jpg',
            transcript: 'Deep dive into React Native core components including View, Text, Image, ScrollView, and styling',
            isRequired: true
          },
          {
            title: 'Flexbox Layout in React Native',
            url: 'https://www.youtube.com/watch?v=R2eqAgR_KlU',
            duration: 1800, // 30 minutes
            thumbnail: 'https://img.youtube.com/vi/R2eqAgR_KlU/maxresdefault.jpg',
            transcript: 'Complete guide to Flexbox layout system in React Native',
            isRequired: true
          }
        ],
        keyPoints: [
          'Understanding View and Text components',
          'Working with Images and ScrollView',
          'Mastering Flexbox layout',
          'Styling components effectively',
          'Responsive design principles'
        ],
        resources: [
          {
            title: 'React Native Layout with Flexbox',
            url: 'https://reactnative.dev/docs/flexbox',
            type: 'reference'
          },
          {
            title: 'Style Reference Guide',
            url: 'https://reactnative.dev/docs/style',
            type: 'reference'
          },
          {
            title: 'React Native Elements UI Library',
            url: 'https://react-native-elements.github.io/react-native-elements/',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 85,
        documentsToRead: 0,
        minimumTimeSpent: 75
      }
    },
    {
      order: 3,
      title: 'Navigation and Routing',
      description: 'Implement navigation in React Native apps using React Navigation. Learn stack, tab, and drawer navigation patterns.',
      type: 'video',
      estimatedDuration: 120,
      content: {
        videos: [
          {
            title: 'React Navigation 6 Complete Tutorial',
            url: 'https://www.youtube.com/watch?v=nQVCkqvU1uE',
            duration: 3000, // 50 minutes
            thumbnail: 'https://img.youtube.com/vi/nQVCkqvU1uE/maxresdefault.jpg',
            transcript: 'Complete tutorial on React Navigation 6 covering all navigation patterns',
            isRequired: true
          },
          {
            title: 'Stack Navigator Tutorial',
            url: 'https://www.youtube.com/watch?v=8KI2jjnkgGc',
            duration: 1500, // 25 minutes
            thumbnail: 'https://img.youtube.com/vi/8KI2jjnkgGc/maxresdefault.jpg',
            transcript: 'Deep dive into Stack Navigator implementation',
            isRequired: true
          }
        ],
        keyPoints: [
          'Setting up React Navigation',
          'Stack Navigator implementation',
          'Tab Navigator patterns',
          'Drawer Navigation setup',
          'Passing parameters between screens',
          'Navigation lifecycle methods'
        ],
        resources: [
          {
            title: 'React Navigation Documentation',
            url: 'https://reactnavigation.org/docs/getting-started',
            type: 'reference'
          },
          {
            title: 'Navigation Patterns Guide',
            url: 'https://reactnavigation.org/docs/navigation-patterns',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 0,
        minimumTimeSpent: 90
      }
    },
    {
      order: 4,
      title: 'State Management with Context and Redux',
      description: 'Learn different approaches to state management in React Native including Context API, Redux, and Redux Toolkit.',
      type: 'video',
      estimatedDuration: 150,
      content: {
        videos: [
          {
            title: 'React Context API Tutorial',
            url: 'https://www.youtube.com/watch?v=5LrDIWkK_Bc',
            duration: 2100, // 35 minutes
            thumbnail: 'https://img.youtube.com/vi/5LrDIWkK_Bc/maxresdefault.jpg',
            transcript: 'Complete guide to React Context API for state management',
            isRequired: true
          },
          {
            title: 'Redux Toolkit in React Native',
            url: 'https://www.youtube.com/watch?v=bbkBuqC1rU4',
            duration: 2700, // 45 minutes
            thumbnail: 'https://img.youtube.com/vi/bbkBuqC1rU4/maxresdefault.jpg',
            transcript: 'Modern Redux with Redux Toolkit in React Native applications',
            isRequired: true
          }
        ],
        keyPoints: [
          'Understanding global state management',
          'Implementing Context API',
          'Setting up Redux Toolkit',
          'Creating slices and reducers',
          'Async actions with createAsyncThunk',
          'Performance optimization strategies'
        ],
        resources: [
          {
            title: 'Redux Toolkit Documentation',
            url: 'https://redux-toolkit.js.org/introduction/getting-started',
            type: 'reference'
          },
          {
            title: 'Context API Best Practices',
            url: 'https://react.dev/learn/passing-data-deeply-with-context',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 85,
        documentsToRead: 0,
        minimumTimeSpent: 120
      }
    },
    {
      order: 5,
      title: 'Working with APIs and Networking',
      description: 'Master API integration in React Native. Learn to fetch data, handle responses, implement authentication, and manage loading states.',
      type: 'video',
      estimatedDuration: 120,
      content: {
        videos: [
          {
            title: 'React Native API Integration Tutorial',
            url: 'https://www.youtube.com/watch?v=SSo8J3aHjU8',
            duration: 2400, // 40 minutes
            thumbnail: 'https://img.youtube.com/vi/SSo8J3aHjU8/maxresdefault.jpg',
            transcript: 'Complete guide to API integration including fetch, axios, and error handling',
            isRequired: true
          },
          {
            title: 'Authentication in React Native',
            url: 'https://www.youtube.com/watch?v=ALnJLbjI_SY',
            duration: 3000, // 50 minutes
            thumbnail: 'https://img.youtube.com/vi/ALnJLbjI_SY/maxresdefault.jpg',
            transcript: 'JWT authentication, token storage, and secure API calls',
            isRequired: true
          }
        ],
        keyPoints: [
          'Making HTTP requests with fetch and axios',
          'Handling API responses and errors',
          'Implementing loading states',
          'JWT authentication implementation',
          'Secure token storage',
          'API caching strategies'
        ],
        resources: [
          {
            title: 'Networking Guide',
            url: 'https://reactnative.dev/docs/networking',
            type: 'reference'
          },
          {
            title: 'Async Storage Documentation',
            url: 'https://react-native-async-storage.github.io/async-storage/',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 0,
        minimumTimeSpent: 100
      }
    },
    {
      order: 6,
      title: 'Native Device Features',
      description: 'Access device capabilities like camera, location, contacts, and storage. Learn to work with native modules and permissions.',
      type: 'video',
      estimatedDuration: 135,
      content: {
        videos: [
          {
            title: 'React Native Device Features',
            url: 'https://www.youtube.com/watch?v=uLHFPt9B2Os',
            duration: 2700, // 45 minutes
            thumbnail: 'https://img.youtube.com/vi/uLHFPt9B2Os/maxresdefault.jpg',
            transcript: 'Accessing camera, location, contacts, and other device features',
            isRequired: true
          },
          {
            title: 'Permissions in React Native',
            url: 'https://www.youtube.com/watch?v=AV78FqULcT0',
            duration: 1800, // 30 minutes
            thumbnail: 'https://img.youtube.com/vi/AV78FqULcT0/maxresdefault.jpg',
            transcript: 'Managing permissions for iOS and Android platforms',
            isRequired: true
          }
        ],
        keyPoints: [
          'Camera and photo library access',
          'Location services integration',
          'Device storage access',
          'Handling permissions properly',
          'Platform-specific implementations',
          'Native module integration'
        ],
        resources: [
          {
            title: 'Platform Specific Code',
            url: 'https://reactnative.dev/docs/platform-specific-code',
            type: 'reference'
          },
          {
            title: 'PermissionsAndroid API',
            url: 'https://reactnative.dev/docs/permissionsandroid',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 85,
        documentsToRead: 0,
        minimumTimeSpent: 110
      }
    },
    {
      order: 7,
      title: 'Animations and Gestures',
      description: 'Create smooth animations and handle gestures in React Native using Animated API, React Native Reanimated, and React Native Gesture Handler.',
      type: 'video',
      estimatedDuration: 140,
      content: {
        videos: [
          {
            title: 'React Native Animations Tutorial',
            url: 'https://www.youtube.com/watch?v=XcxBzVKBMUE',
            duration: 2100, // 35 minutes
            thumbnail: 'https://img.youtube.com/vi/XcxBzVKBMUE/maxresdefault.jpg',
            transcript: 'Complete guide to React Native Animated API and smooth animations',
            isRequired: true
          },
          {
            title: 'React Native Reanimated 3',
            url: 'https://www.youtube.com/watch?v=YjwqKpCnKhY',
            duration: 3300, // 55 minutes
            thumbnail: 'https://img.youtube.com/vi/YjwqKpCnKhY/maxresdefault.jpg',
            transcript: 'Advanced animations with React Native Reanimated 3',
            isRequired: true
          }
        ],
        keyPoints: [
          'Understanding Animated API',
          'Creating smooth transitions',
          'Gesture handling with PanGestureHandler',
          'Advanced animations with Reanimated',
          'Performance optimization for animations',
          'Custom animation components'
        ],
        resources: [
          {
            title: 'Animations Documentation',
            url: 'https://reactnative.dev/docs/animations',
            type: 'reference'
          },
          {
            title: 'React Native Reanimated Docs',
            url: 'https://docs.swmansion.com/react-native-reanimated/',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 0,
        minimumTimeSpent: 120
      }
    },
    {
      order: 8,
      title: 'Testing React Native Apps',
      description: 'Learn comprehensive testing strategies for React Native including unit testing, integration testing, and end-to-end testing.',
      type: 'video',
      estimatedDuration: 110,
      content: {
        videos: [
          {
            title: 'React Native Testing Tutorial',
            url: 'https://www.youtube.com/watch?v=Tvp1BHJGi3k',
            duration: 2400, // 40 minutes
            thumbnail: 'https://img.youtube.com/vi/Tvp1BHJGi3k/maxresdefault.jpg',
            transcript: 'Complete testing guide with Jest and React Native Testing Library',
            isRequired: true
          },
          {
            title: 'E2E Testing with Detox',
            url: 'https://www.youtube.com/watch?v=Ym4gC91PMAU',
            duration: 2100, // 35 minutes
            thumbnail: 'https://img.youtube.com/vi/Ym4gC91PMAU/maxresdefault.jpg',
            transcript: 'End-to-end testing setup and implementation with Detox',
            isRequired: false
          }
        ],
        keyPoints: [
          'Setting up Jest for React Native',
          'Writing unit tests for components',
          'Integration testing strategies',
          'Mocking native modules',
          'End-to-end testing with Detox',
          'Testing best practices and patterns'
        ],
        resources: [
          {
            title: 'Testing Documentation',
            url: 'https://reactnative.dev/docs/testing-overview',
            type: 'reference'
          },
          {
            title: 'React Native Testing Library',
            url: 'https://callstack.github.io/react-native-testing-library/',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 0,
        minimumTimeSpent: 90
      }
    },
    {
      order: 9,
      title: 'Performance Optimization',
      description: 'Optimize React Native app performance. Learn about memory management, rendering optimization, and debugging techniques.',
      type: 'video',
      estimatedDuration: 125,
      content: {
        videos: [
          {
            title: 'React Native Performance Optimization',
            url: 'https://www.youtube.com/watch?v=qjVkqcNvWFM',
            duration: 2700, // 45 minutes
            thumbnail: 'https://img.youtube.com/vi/qjVkqcNvWFM/maxresdefault.jpg',
            transcript: 'Complete guide to React Native performance optimization techniques',
            isRequired: true
          },
          {
            title: 'Debugging React Native Apps',
            url: 'https://www.youtube.com/watch?v=GE0vM4vwJws',
            duration: 1800, // 30 minutes
            thumbnail: 'https://img.youtube.com/vi/GE0vM4vwJws/maxresdefault.jpg',
            transcript: 'Debugging techniques and tools for React Native development',
            isRequired: true
          }
        ],
        keyPoints: [
          'Identifying performance bottlenecks',
          'Optimizing FlatList performance',
          'Memory management best practices',
          'Using React DevTools and Flipper',
          'Profiling React Native apps',
          'Bundle size optimization'
        ],
        resources: [
          {
            title: 'Performance Overview',
            url: 'https://reactnative.dev/docs/performance',
            type: 'reference'
          },
          {
            title: 'Debugging Guide',
            url: 'https://reactnative.dev/docs/debugging',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 85,
        documentsToRead: 0,
        minimumTimeSpent: 105
      }
    },
    {
      order: 10,
      title: 'Building and Deployment',
      description: 'Learn to build and deploy React Native apps to iOS App Store and Google Play Store. Understand code signing, release preparation, and CI/CD.',
      type: 'video',
      estimatedDuration: 160,
      content: {
        videos: [
          {
            title: 'React Native App Deployment Tutorial',
            url: 'https://www.youtube.com/watch?v=LE4Mgkk4n7c',
            duration: 3600, // 60 minutes
            thumbnail: 'https://img.youtube.com/vi/LE4Mgkk4n7c/maxresdefault.jpg',
            transcript: 'Complete guide to deploying React Native apps to both app stores',
            isRequired: true
          },
          {
            title: 'Code Push and OTA Updates',
            url: 'https://www.youtube.com/watch?v=f6I9y7V-Ibk',
            duration: 2400, // 40 minutes
            thumbnail: 'https://img.youtube.com/vi/f6I9y7V-Ibk/maxresdefault.jpg',
            transcript: 'Implementing over-the-air updates with CodePush',
            isRequired: false
          }
        ],
        keyPoints: [
          'Generating signed APK for Android',
          'iOS build and archive process',
          'App Store submission guidelines',
          'Code signing and certificates',
          'Continuous Integration setup',
          'Over-the-air updates implementation'
        ],
        resources: [
          {
            title: 'Publishing to Google Play Store',
            url: 'https://reactnative.dev/docs/signed-apk-android',
            type: 'reference'
          },
          {
            title: 'Publishing to Apple App Store',
            url: 'https://reactnative.dev/docs/publishing-to-app-store',
            type: 'reference'
          }
        ]
      },
      completionCriteria: {
        videoWatchPercentage: 80,
        documentsToRead: 0,
        minimumTimeSpent: 140
      }
    }
  ];

  // Create all modules
  console.log('📚 Creating course modules...');
  for (let i = 0; i < modules.length; i++) {
    const moduleData = {
      ...modules[i],
      topicId: reactNativeTopic._id,
      status: 'published',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const module = new Module(moduleData);
    await module.save();
    console.log(`✅ Module ${i + 1}: "${modules[i].title}" created`);
  }

  console.log('\n🎉 React Native course created successfully!');
  console.log(`📖 Course: ${reactNativeTopic.title}`);
  console.log(`📚 Modules: ${modules.length}`);
  console.log(`⏱️  Total Duration: ${reactNativeTopic.estimatedDuration} minutes (${Math.round(reactNativeTopic.estimatedDuration / 60)} hours)`);
  console.log(`🎯 Difficulty: ${reactNativeTopic.difficulty}`);
  
  return {
    topic: reactNativeTopic,
    modulesCount: modules.length
  };
};

// Main seeder function
const seedReactNativeCourse = async () => {
  try {
    console.log('🌱 Starting React Native Course Seeder...\n');
    
    await connectDB();
    
    const adminUser = await getOrCreateAdmin();
    
    const courseResult = await createReactNativeCourse(adminUser._id);
    
    console.log('\n✅ Database seeding completed successfully!');
    console.log('\n🚀 Your React Native course is now available in the app!');
    console.log('📱 Open your mobile app and go to the Learning tab to see the course.');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

// Run the seeder
if (require.main === module) {
  seedReactNativeCourse();
}

module.exports = { seedReactNativeCourse };
