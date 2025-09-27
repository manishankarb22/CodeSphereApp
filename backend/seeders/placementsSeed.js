const mongoose = require('mongoose');
const Company = require('../models/Company');
const Role = require('../models/Role');
const Review = require('../models/Review');
require('dotenv').config();

// Connect to MongoDB
const connectDB = require('../config/database');

const sampleCompanies = [
  {
    name: 'Google',
    industry: 'Technology',
    description: 'A multinational technology company that specializes in Internet-related services and products.',
    headquarters: 'Mountain View, CA',
    website: 'https://google.com',
    logoUrl: 'https://logo.clearbit.com/google.com',
    isVerified: true,
    isActive: true,
    totalEmployees: 150000,
    foundedYear: 1998
  },
  {
    name: 'Microsoft',
    industry: 'Technology', 
    description: 'A multinational technology corporation that produces computer software, consumer electronics, personal computers, and related services.',
    headquarters: 'Redmond, WA',
    website: 'https://microsoft.com',
    logoUrl: 'https://logo.clearbit.com/microsoft.com',
    isVerified: true,
    isActive: true,
    totalEmployees: 220000,
    foundedYear: 1975
  },
  {
    name: 'Amazon',
    industry: 'Technology',
    description: 'A multinational technology company which focuses on e-commerce, cloud computing, digital streaming, and artificial intelligence.',
    headquarters: 'Seattle, WA',
    website: 'https://amazon.com',
    logoUrl: 'https://logo.clearbit.com/amazon.com',
    isVerified: true,
    isActive: true,
    totalEmployees: 1600000,
    foundedYear: 1994
  },
  {
    name: 'Netflix',
    industry: 'Technology',
    description: 'A streaming entertainment service with over 200 million paid memberships in over 190 countries.',
    headquarters: 'Los Gatos, CA',
    website: 'https://netflix.com',
    logoUrl: 'https://logo.clearbit.com/netflix.com',
    isVerified: true,
    isActive: true,
    totalEmployees: 12000,
    foundedYear: 1997
  },
  {
    name: 'Apple',
    industry: 'Technology',
    description: 'A multinational technology company that designs, develops, and sells consumer electronics, computer software, and online services.',
    headquarters: 'Cupertino, CA',
    website: 'https://apple.com',
    logoUrl: 'https://logo.clearbit.com/apple.com',
    isVerified: true,
    isActive: true,
    totalEmployees: 164000,
    foundedYear: 1976
  }
];

const sampleRoles = [
  {
    title: 'Software Development Engineer',
    description: 'Join our team to build the next generation of software products that impact billions of users worldwide.',
    location: 'Bangalore, India',
    jobType: 'Full-time',
    difficultyLevel: 'Medium',
    eligibility: {
      degree: ['B.Tech', 'B.E'],
      branches: ['CSE', 'IT', 'ECE'],
      minimumCGPA: 7.0,
      passingYear: { from: 2022, to: 2025 },
      experience: { minimum: 0, maximum: 2 }
    },
    package: {
      currency: 'INR',
      base: { min: 1800000, max: 3000000 }
    },
    requiredSkills: [
      { skill: 'JavaScript', level: 'Advanced', mandatory: true },
      { skill: 'React', level: 'Intermediate', mandatory: true },
      { skill: 'Node.js', level: 'Intermediate', mandatory: false },
      { skill: 'Python', level: 'Beginner', mandatory: false }
    ],
    postedDate: new Date('2024-01-15'),
    applicationDeadline: new Date('2024-03-15'),
    isActive: true,
    successRate: 25,
    rounds: [
      {
        roundType: 'Online Test',
        format: 'Online',
        duration: 90,
        topics: ['Data Structures', 'Algorithms', 'System Design'],
        numberOfQuestions: 20
      },
      {
        roundType: 'Technical',
        format: 'Video Call',
        duration: 60,
        topics: ['Coding', 'Problem Solving'],
        numberOfQuestions: 3
      },
      {
        roundType: 'Technical',
        format: 'Video Call', 
        duration: 60,
        topics: ['System Design', 'Architecture'],
        numberOfQuestions: 2
      },
      {
        roundType: 'HR',
        format: 'Video Call',
        duration: 30,
        topics: ['Cultural Fit', 'Behavioral'],
        numberOfQuestions: 5
      }
    ],
    codingQuestions: [
      {
        title: 'Reverse Linked List',
        description: 'Implement a function to reverse a singly linked list. Input: head of linked list. Output: head of reversed linked list.',
        difficulty: 'Medium',
        category: 'Linked Lists',
        tags: ['Linked List', 'Recursion', 'Iterative'],
        sampleInput: '1->2->3->4->5->NULL',
        sampleOutput: '5->4->3->2->1->NULL',
        explanation: 'Use iterative approach with three pointers to reverse the links',
        frequency: 8
      },
      {
        title: 'Longest Substring Without Repeating Characters',
        description: 'Given a string, find the length of the longest substring without repeating characters.',
        difficulty: 'Medium', 
        category: 'Strings',
        tags: ['String', 'Sliding Window', 'Hash Set'],
        sampleInput: 'abcabcbb',
        sampleOutput: '3',
        explanation: 'Use sliding window technique with hash set to track unique characters',
        frequency: 9
      }
    ],
    hrQuestions: [
      {
        question: 'Tell me about yourself',
        category: 'Personal',
        difficulty: 'Easy',
        tips: 'Focus on relevant experience and skills'
      },
      {
        question: 'Why do you want to work at our company?',
        category: 'Company-specific',
        difficulty: 'Medium',
        tips: 'Research company values and culture'
      },
      {
        question: 'Describe a challenging project you worked on',
        category: 'Behavioral',
        difficulty: 'Medium',
        tips: 'Use STAR method - Situation, Task, Action, Result'
      }
    ]
  },
  {
    title: 'Frontend Developer',
    description: 'Build amazing user experiences for millions of users using modern web technologies.',
    location: 'Hyderabad, India',
    jobType: 'Full-time',
    difficultyLevel: 'Easy',
    eligibility: {
      degree: ['B.Tech', 'B.E', 'BCA'],
      branches: ['CSE', 'IT', 'ECE', 'MCA'],
      minimumCGPA: 6.5,
      passingYear: { from: 2023, to: 2025 },
      experience: { minimum: 0, maximum: 2 }
    },
    package: {
      currency: 'INR',
      base: { min: 1200000, max: 2000000 }
    },
    requiredSkills: [
      { skill: 'React', level: 'Advanced', mandatory: true },
      { skill: 'JavaScript', level: 'Advanced', mandatory: true },
      { skill: 'CSS', level: 'Intermediate', mandatory: true },
      { skill: 'TypeScript', level: 'Beginner', mandatory: false }
    ],
    postedDate: new Date('2024-01-20'),
    applicationDeadline: new Date('2024-03-20'),
    isActive: true,
    successRate: 40,
    rounds: [
      {
        roundType: 'Online Test',
        format: 'Online',
        duration: 120,
        topics: ['JavaScript', 'React', 'CSS'],
        numberOfQuestions: 15
      },
      {
        roundType: 'Technical',
        format: 'Video Call',
        duration: 45,
        topics: ['React Components', 'State Management'],
        numberOfQuestions: 2
      },
      {
        roundType: 'HR',
        format: 'Video Call',
        duration: 30,
        topics: ['Cultural Fit', 'Communication'],
        numberOfQuestions: 3
      }
    ]
  }
];

const seedDatabase = async () => {
  try {
    await connectDB();
    console.log('Connected to database');

    // Clear existing data
    await Company.deleteMany({});
    await Role.deleteMany({});
    await Review.deleteMany({});
    console.log('Cleared existing data');

    // Create companies
    console.log('Creating companies...');
    const createdCompanies = await Company.insertMany(sampleCompanies);
    console.log(`Created ${createdCompanies.length} companies`);

    // Create roles for each company
    console.log('Creating roles...');
    const roles = [];
    for (let i = 0; i < createdCompanies.length && i < sampleRoles.length; i++) {
      const role = {
        ...sampleRoles[i],
        companyId: createdCompanies[i]._id
      };
      roles.push(role);
    }

    const createdRoles = await Role.insertMany(roles);
    console.log(`Created ${createdRoles.length} roles`);

    // Create some sample reviews
    console.log('Creating sample reviews...');
    const sampleReviews = [
      {
        roleId: createdRoles[0]._id,
        submittedByEmail: 'student1@example.com',
        submittedByName: 'Anonymous Student 1',
        rating: 4,
        reviewText: 'Great interview experience! The interviewers were friendly and the process was well-structured. Learned a lot even though I didn\'t get selected.',
        batch: '2024',
        passingYear: 2024,
        branch: 'CSE',
        college: 'Example University',
        interviewExperience: {
          difficulty: 'Medium',
          overallExperience: 'Good',
          interviewerBehavior: 'Friendly',
          processClarity: 'Clear'
        },
        result: {
          status: 'Rejected',
          finalRound: 'Technical'
        },
        preparationDetails: {
          preparationTime: 8,
          resourcesUsed: ['LeetCode', 'GeeksforGeeks', 'System Design Primer'],
          tips: 'Focus on data structures and algorithms. Practice system design basics.'
        }
      },
      {
        roleId: createdRoles[1]._id,
        submittedByEmail: 'student2@example.com',
        submittedByName: 'Anonymous Student 2',
        rating: 5,
        reviewText: 'Amazing experience! Got selected for the Frontend Developer role. The interview was challenging but fair.',
        batch: '2024',
        passingYear: 2024,
        branch: 'IT',
        college: 'Tech Institute',
        interviewExperience: {
          difficulty: 'Easy',
          overallExperience: 'Excellent',
          interviewerBehavior: 'Very Friendly',
          processClarity: 'Clear'
        },
        result: {
          status: 'Selected',
          offerDetails: {
            package: 15,
            location: 'Hyderabad'
          }
        },
        preparationDetails: {
          preparationTime: 4,
          resourcesUsed: ['React Documentation', 'JavaScript30', 'Frontend Mentor'],
          tips: 'Build projects and focus on practical implementation. Know React hooks well.'
        }
      }
    ];

    const createdReviews = await Review.insertMany(sampleReviews);
    console.log(`Created ${createdReviews.length} reviews`);

    console.log('✅ Database seeded successfully!');
    console.log('\nSample data created:');
    console.log(`- ${createdCompanies.length} companies`);
    console.log(`- ${createdRoles.length} roles`);
    console.log(`- ${createdReviews.length} reviews`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error seeding database:', error);
    process.exit(1);
  }
};

// Run seeder
seedDatabase();
