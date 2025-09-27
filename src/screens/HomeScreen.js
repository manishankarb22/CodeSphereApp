import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  TextInput,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import LottieView from 'lottie-react-native';
import authService from '../api/authService';
import learningService from '../api/learningService';
import TokenMigration from '../utils/tokenMigration';

const HomeScreen = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // First ensure token migration
      await TokenMigration.migrateTokenIfNeeded();
      
      // Then load app data
      await Promise.all([
        loadUserData(),
        checkAuthStatus()
      ]);
    } catch (error) {
      console.error('❌ App initialization error:', error);
      // Continue with loading even if migration fails
      loadUserData();
      checkAuthStatus();
    }
  };

  const checkAuthStatus = async () => {
    try {
      console.log('🔐 Checking authentication status...');
      const authenticated = await authService.validateToken();
      console.log('🔐 Authentication result:', authenticated);
      setIsAuthenticated(authenticated);
      return authenticated;
    } catch (error) {
      console.error('❌ Error checking authentication:', error);
      setIsAuthenticated(false);
      return false;
    }
  };

  const loadUserData = async () => {
    try {
      const userData = await authService.getCurrentUser();
      setUser(userData);
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };


  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      loadUserData(),
      checkAuthStatus()
    ]);
    setRefreshing(false);
  };

  const handleProfilePress = () => {
    navigation.navigate('MainApp', {
      screen: 'Profile',
      params: { user }
    });
  };

  const modules = [
    {
      id: 1,
      title: 'AI Interview',
      description: 'Practice interviews with AI feedback',
      icon: 'mic',
      color: '#4F46E5',
      bgColor: '#EEF2FF',
      emoji: '🎤'
    },
    {
      id: 2,
      title: 'Resume Analyzer',
      description: 'Optimize your resume for ATS',
      icon: 'description',
      color: '#3B82F6',
      bgColor: '#EFF6FF',
      emoji: '📄'
    },
    {
      id: 3,
      title: 'Learning',
      description: 'Your personalized study buddy',
      icon: 'psychology',
      color: '#06B6D4',
      bgColor: '#ECFEFF',
      emoji: '📚'
    },
    {
      id: 4,
      title: 'Placement',
      description: 'Predict your placement chances',
      icon: 'trending-up',
      color: '#8B5CF6',
      bgColor: '#F3E8FF',
      emoji: '📈'
    }
  ];

  const trendingCourses = [
    {
      id: 1,
      title: 'Full Stack Development',
      subtitle: 'MERN Stack Bootcamp',
      rating: 4.8,
      students: '12k+ enrolled',
      price: 'Free',
      originalPrice: '₹2,999',
      discount: '100% OFF',
      duration: '8 weeks',
      level: 'Beginner',
      emoji: '⚛️',
      bgColor: '#EEF2FF'
    },
    {
      id: 2,
      title: 'Data Structures & Algorithms',
      subtitle: 'Master Problem Solving',
      rating: 4.9,
      students: '8k+ enrolled',
      price: 'Free',
      originalPrice: '₹3,999',
      discount: '100% OFF',
      duration: '12 weeks',
      level: 'Intermediate',
      emoji: '🧮',
      bgColor: '#F0F9FF'
    },
    {
      id: 3,
      title: 'System Design',
      subtitle: 'Scale Applications',
      rating: 4.7,
      students: '5k+ enrolled',
      price: 'Premium',
      originalPrice: '₹4,999',
      discount: '50% OFF',
      duration: '6 weeks',
      level: 'Advanced',
      emoji: '🏗️',
      bgColor: '#ECFDF5'
    },
    {
      id: 4,
      title: 'Machine Learning',
      subtitle: 'AI & ML Fundamentals',
      rating: 4.6,
      students: '6k+ enrolled',
      price: 'Premium',
      originalPrice: '₹5,999',
      discount: '40% OFF',
      duration: '10 weeks',
      level: 'Intermediate',
      emoji: '🤖',
      bgColor: '#FFFBEB'
    }
  ];

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      
      {/* Enhanced Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.locationContainer}>
            <LottieView
              source={require('../../assets/Icon Iteration Animation - Code.json')}
              style={styles.lottieAnimation}
              autoPlay
              loop
              speed={0.5}
            />
            <View style={styles.locationInfo}>
              <Text style={styles.appName}>CodersHub</Text>
              <Text style={styles.appLocation}>Learning Platform</Text>
            </View>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity style={styles.searchIcon} onPress={() => navigation.navigate('Search')}>
              <MaterialIcons name="search" size={24} color="#1F2937" />
            </TouchableOpacity>
            <TouchableOpacity style={styles.notificationIcon} onPress={() => navigation.navigate('Notifications')}>
              <MaterialIcons name="notifications-none" size={24} color="#1F2937" />
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>3</Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity style={styles.profileIcon} onPress={handleProfilePress}>
              <MaterialIcons name="person-outline" size={24} color="#1F2937" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Enhanced Search Bar */}
        <View style={styles.searchContainer}>
          <TouchableOpacity 
            style={styles.searchBar}
            onPress={() => navigation.navigate('Search', { initialQuery: searchQuery })}
          >
            <MaterialIcons name="search" size={20} color="#9CA3AF" />
            <Text style={styles.searchPlaceholder}>Search for courses, skills...</Text>
            <MaterialIcons name="tune" size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        {/* Promotional Banner - Swiggy Style */}
        <View style={styles.bannerContainer}>
          <TouchableOpacity style={styles.banner}>
            <View style={styles.bannerContent}>
              <View style={styles.bannerLeft}>
                <Text style={styles.bannerDiscount}>FREE</Text>
                <Text style={styles.bannerTitle}>First Month</Text>
                <Text style={styles.bannerSubtitle}>Premium access to all courses</Text>
                <Text style={styles.bannerOffer}>Limited time offer</Text>
              </View>
              <View style={styles.bannerRight}>
                <Text style={styles.bannerEmoji}>🎓</Text>
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* Quick Access Categories */}
        <View style={styles.sectionContainer}>
          <Text style={styles.sectionTitle}>Quick Access</Text>
          <View style={styles.quickAccessGrid}>
            {modules.map((module) => (
              <TouchableOpacity
                key={module.id}
                style={[styles.quickAccessCard, { backgroundColor: module.bgColor }]}
onPress={() => {
                  if (module.title === 'AI Interview') {
                    navigation.navigate('InterviewSetup');
                  } else if (module.title === 'Resume Analyzer') {
                    navigation.navigate('ResumeAnalysis');
                  } else if (module.title === 'Learning') {
                    // Navigate to the Learning tab
                    navigation.navigate('MainApp', {
                      screen: 'Learning'
                    });
                  } else if (module.title === 'Placement') {
                    // Navigate to the Placements tab
                    navigation.navigate('Placements');
                  } else {
                    console.log(`Navigate to ${module.title}`);
                  }
                }}
              >
                <View style={styles.quickAccessIcon}>
                  <Text style={styles.quickAccessEmoji}>{module.emoji}</Text>
                </View>
                <Text style={styles.quickAccessTitle}>{module.title}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Popular Courses Section */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>🔥 Popular Courses</Text>
          </View>
          
          <View style={styles.trendingTopicsGrid}>
            {trendingCourses.map((course) => (
              <TouchableOpacity 
                key={course.id} 
                style={[styles.courseCard, { backgroundColor: course.bgColor }]}
                onPress={() => navigation.navigate('CourseDetail', { course })}
              >
                {course.discount && (
                  <View style={styles.discountBadge}>
                    <Text style={styles.discountText}>{course.discount}</Text>
                  </View>
                )}
                
                <View style={styles.courseImageContainer}>
                  <Text style={styles.courseEmoji}>{course.emoji}</Text>
                </View>
                
                <View style={styles.courseInfo}>
                  <Text style={styles.courseTitle} numberOfLines={1}>{course.title}</Text>
                  <Text style={styles.courseSubtitle} numberOfLines={1}>{course.subtitle}</Text>
                  
                  <View style={styles.courseRating}>
                    <MaterialIcons name="star" size={14} color="#FFC107" />
                    <Text style={styles.ratingText}>{course.rating}</Text>
                    <Text style={styles.studentsText}>• {course.students}</Text>
                  </View>
                  
                  <View style={styles.courseMeta}>
                    <Text style={styles.durationText}>{course.duration}</Text>
                    <Text style={styles.levelText}>{course.level}</Text>
                  </View>
                  
                  <View style={styles.priceContainer}>
                    <Text style={styles.price}>{course.price}</Text>
                    {course.originalPrice && (
                      <Text style={styles.originalPrice}>{course.originalPrice}</Text>
                    )}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>


        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  lottieAnimation: {
    width: 42,
    height: 42,
  },
  locationInfo: {
    marginLeft: 12,
  },
  appName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  appLocation: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  searchIcon: {
    padding: 4,
  },
  notificationIcon: {
    padding: 4,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#FF4444',
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  profileIcon: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 15,
    color: '#9CA3AF',
  },
  bannerContainer: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  banner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  bannerContent: {
    flexDirection: 'row',
    padding: 20,
    backgroundColor: '#EEF2FF',
  },
  bannerLeft: {
    flex: 1,
  },
  bannerDiscount: {
    fontSize: 24,
    fontWeight: '800',
    color: '#4F46E5',
    marginBottom: 4,
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  bannerOffer: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '500',
  },
  bannerRight: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerEmoji: {
    fontSize: 48,
  },
  sectionContainer: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
  viewAllText: {
    fontSize: 14,
    color: '#4F46E5',
    fontWeight: '600',
  },
  quickAccessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  quickAccessCard: {
    width: '48%',
    minHeight: 120,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    paddingVertical: 20,
    paddingHorizontal: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  quickAccessIcon: {
    marginBottom: 12,
    position: 'relative',
    zIndex: 2,
  },
  quickAccessEmoji: {
    fontSize: 32,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  quickAccessTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    lineHeight: 16,
    position: 'relative',
    zIndex: 2,
  },
  trendingGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  courseCard: {
    width: '48%',
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  discountBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    zIndex: 1,
  },
  discountText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  courseImageContainer: {
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 12,
  },
  courseEmoji: {
    fontSize: 36,
  },
  courseInfo: {
    padding: 12,
  },
  courseTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  courseSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  courseRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  ratingText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
    marginLeft: 2,
  },
  studentsText: {
    fontSize: 11,
    color: '#6B7280',
    marginLeft: 4,
  },
  courseMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  durationText: {
    fontSize: 11,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  levelText: {
    fontSize: 11,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  price: {
    fontSize: 14,
    fontWeight: '700',
    color: '#10B981',
  },
  originalPrice: {
    fontSize: 12,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  statsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Trending Topics Styles
  trendingTopicsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  topicCard: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    minHeight: 140,
  },
  topicImageContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F0F9FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    alignSelf: 'flex-start',
  },
  topicEmoji: {
    fontSize: 20,
  },
  topicInfo: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 6,
    lineHeight: 18,
  },
  topicDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 16,
    flex: 1,
  },
  topicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  trendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 10,
  },
  trendingText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#10B981',
    marginLeft: 3,
  },
  topicDifficulty: {
    fontSize: 10,
    color: '#6B7280',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
    marginLeft: 6,
  },
  topicArrow: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  bottomSpace: {
    height: 40,
  },
  // Login prompt styles
  loginPrompt: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  loginPromptText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 12,
    marginBottom: 16,
    textAlign: 'center',
  },
  loginButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  // Progress bar styles
  progressBarContainer: {
    marginTop: 20,
  },
  progressBarBackground: {
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#4F46E5',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default HomeScreen;
