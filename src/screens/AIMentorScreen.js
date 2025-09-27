import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Dimensions,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator } from 'react-native-paper';
import aiMentorService from '../api/aiMentorService';
import AIMentorChat from '../components/AIMentorChat';

const { width } = Dimensions.get('window');

const AIMentorScreen = ({ route, navigation }) => {
  const { topicId, moduleId, topicTitle, moduleTitle } = route.params || {};
  
  const [mentor, setMentor] = useState(null);
  const [dashboard, setDashboard] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [chatVisible, setChatVisible] = useState(false);
  const [selectedTab, setSelectedTab] = useState('dashboard');
  
  // Ref for AI Mentor Chat component
  const chatRef = useRef(null);

  useEffect(() => {
    initializeMentor();
  }, []);

  const initializeMentor = async () => {
    try {
      setLoading(true);
      
      // Initialize mentor if not exists
      const initResponse = await aiMentorService.initializeMentor(topicId, moduleId);
      if (!initResponse.success) {
        throw new Error(initResponse.error);
      }

      const mentorId = initResponse.data.mentorId;
      
      // Load mentor data and dashboard
      const [mentorResponse, dashboardResponse, suggestionsResponse] = await Promise.all([
        aiMentorService.getMentor(mentorId),
        aiMentorService.getDashboard(mentorId),
        aiMentorService.getSmartSuggestions(mentorId, 6)
      ]);

      if (mentorResponse.success) {
        setMentor(mentorResponse.data.mentor);
      }

      if (dashboardResponse.success) {
        setDashboard(dashboardResponse.data);
      }

      if (suggestionsResponse.success) {
        setSuggestions(suggestionsResponse.data.suggestions || []);
      }

    } catch (error) {
      console.error('Error initializing mentor:', error);
      Alert.alert('Error', 'Failed to initialize AI Mentor. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await initializeMentor();
    setRefreshing(false);
  };

  const handleQuickAction = async (action) => {
    if (!mentor) return;

    setChatVisible(true);
    
    // Small delay to ensure chat is visible
    setTimeout(() => {
      const chatComponent = chatRef.current;
      if (chatComponent) {
        switch (action) {
          case 'quiz':
            chatComponent.generateQuiz();
            break;
          case 'study-plan':
            chatComponent.sendMessage('Create a personalized study plan');
            break;
          case 'explain':
            chatComponent.sendMessage('Explain the key concepts of this topic');
            break;
          case 'progress':
            chatComponent.sendMessage('Show me my learning progress and analytics');
            break;
        }
      }
    }, 500);
  };

  const renderDashboard = () => {
    if (!dashboard) return null;

    return (
      <ScrollView 
        style={styles.tabContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Overview Cards */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning Overview</Text>
          <View style={styles.overviewGrid}>
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              style={styles.overviewCard}
            >
              <MaterialIcons name="trending-up" size={28} color="#FFFFFF" />
              <Text style={styles.overviewNumber}>{dashboard.overview.learningStreak}</Text>
              <Text style={styles.overviewLabel}>Day Streak</Text>
            </LinearGradient>

            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.overviewCard}
            >
              <MaterialIcons name="school" size={28} color="#FFFFFF" />
              <Text style={styles.overviewNumber}>{dashboard.overview.overallProgress}%</Text>
              <Text style={styles.overviewLabel}>Progress</Text>
            </LinearGradient>

            <LinearGradient
              colors={['#F59E0B', '#D97706']}
              style={styles.overviewCard}
            >
              <MaterialIcons name="chat" size={28} color="#FFFFFF" />
              <Text style={styles.overviewNumber}>{dashboard.statistics.questionsAsked}</Text>
              <Text style={styles.overviewLabel}>Questions</Text>
            </LinearGradient>

            <LinearGradient
              colors={['#EC4899', '#DB2777']}
              style={styles.overviewCard}
            >
              <MaterialIcons name="quiz" size={28} color="#FFFFFF" />
              <Text style={styles.overviewNumber}>{dashboard.statistics.quizzesGenerated}</Text>
              <Text style={styles.overviewLabel}>Quizzes</Text>
            </LinearGradient>
          </View>
        </View>

        {/* Weekly Goals */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Weekly Goals</Text>
          <View style={styles.goalsCard}>
            {Object.entries(dashboard.weeklyGoals.completion || {}).map(([key, value]) => {
              const goalNames = {
                questions: 'Questions Asked',
                concepts: 'Concepts Learned',
                quizzes: 'Quizzes Completed'
              };
              
              return (
                <View key={key} style={styles.goalItem}>
                  <View style={styles.goalHeader}>
                    <Text style={styles.goalName}>{goalNames[key]}</Text>
                    <Text style={styles.goalPercentage}>{value}%</Text>
                  </View>
                  <View style={styles.goalProgress}>
                    <View 
                      style={[styles.goalProgressFill, { width: `${Math.min(value, 100)}%` }]}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Learning Path */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Learning Path</Text>
          <View style={styles.learningPathCard}>
            {dashboard.learningPath.conceptsMastered?.length > 0 && (
              <View style={styles.pathSection}>
                <Text style={styles.pathSectionTitle}>✅ Mastered Concepts</Text>
                <View style={styles.conceptsList}>
                  {dashboard.learningPath.conceptsMastered.slice(0, 5).map((concept, index) => (
                    <View key={index} style={[styles.conceptChip, styles.masteredChip]}>
                      <Text style={styles.masteredChipText}>{concept}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {dashboard.learningPath.conceptsStruggling?.length > 0 && (
              <View style={styles.pathSection}>
                <Text style={styles.pathSectionTitle}>🎯 Focus Areas</Text>
                <View style={styles.conceptsList}>
                  {dashboard.learningPath.conceptsStruggling.slice(0, 5).map((concept, index) => (
                    <View key={index} style={[styles.conceptChip, styles.strugglingChip]}>
                      <Text style={styles.strugglingChipText}>{concept}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {dashboard.learningPath.recommendations?.length > 0 && (
              <View style={styles.pathSection}>
                <Text style={styles.pathSectionTitle}>💡 Recommendations</Text>
                {dashboard.learningPath.recommendations.slice(0, 3).map((rec, index) => (
                  <Text key={index} style={styles.recommendationText}>
                    • {rec}
                  </Text>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Quality Metrics */}
        {dashboard.quality && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>AI Quality</Text>
            <View style={styles.qualityGrid}>
              <View style={styles.qualityItem}>
                <Text style={styles.qualityValue}>
                  {dashboard.quality.userSatisfactionRating?.toFixed(1) || 'N/A'}
                </Text>
                <Text style={styles.qualityLabel}>Satisfaction</Text>
              </View>
              <View style={styles.qualityItem}>
                <Text style={styles.qualityValue}>
                  {dashboard.quality.resolvedQuestions || 0}
                </Text>
                <Text style={styles.qualityLabel}>Resolved</Text>
              </View>
              <View style={styles.qualityItem}>
                <Text style={styles.qualityValue}>
                  {dashboard.quality.helpfulnessScore?.toFixed(1) || 'N/A'}
                </Text>
                <Text style={styles.qualityLabel}>Helpful</Text>
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    );
  };

  const renderSuggestions = () => (
    <ScrollView 
      style={styles.tabContent}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Smart Suggestions</Text>
        <Text style={styles.sectionSubtitle}>
          Personalized recommendations based on your learning progress
        </Text>
        
        <View style={styles.suggestionsList}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={[
                styles.suggestionCard,
                suggestion.priority === 'high' && styles.highPriorityCard
              ]}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <View style={styles.suggestionHeader}>
                <View style={[
                  styles.suggestionIcon,
                  { backgroundColor: getSuggestionColor(suggestion.type) }
                ]}>
                  <MaterialIcons 
                    name={getSuggestionIcon(suggestion.type)} 
                    size={20} 
                    color="#FFFFFF" 
                  />
                </View>
                <View style={styles.suggestionContent}>
                  <Text style={styles.suggestionTitle}>{suggestion.title}</Text>
                  <Text style={styles.suggestionType}>{suggestion.type.replace('-', ' ')}</Text>
                </View>
                <View style={[
                  styles.priorityBadge,
                  { backgroundColor: getPriorityColor(suggestion.priority) }
                ]}>
                  <Text style={styles.priorityText}>{suggestion.priority}</Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => handleQuickAction('quiz')}
          >
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              style={styles.quickActionGradient}
            >
              <MaterialIcons name="quiz" size={32} color="#FFFFFF" />
              <Text style={styles.quickActionText}>Generate Quiz</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => handleQuickAction('study-plan')}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.quickActionGradient}
            >
              <MaterialIcons name="schedule" size={32} color="#FFFFFF" />
              <Text style={styles.quickActionText}>Study Plan</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => handleQuickAction('explain')}
          >
            <LinearGradient
              colors={['#F59E0B', '#D97706']}
              style={styles.quickActionGradient}
            >
              <MaterialIcons name="lightbulb" size={32} color="#FFFFFF" />
              <Text style={styles.quickActionText}>Explain Topics</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickActionCard}
            onPress={() => handleQuickAction('progress')}
          >
            <LinearGradient
              colors={['#EC4899', '#DB2777']}
              style={styles.quickActionGradient}
            >
              <MaterialIcons name="analytics" size={32} color="#FFFFFF" />
              <Text style={styles.quickActionText}>View Progress</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );

  const handleSuggestionPress = (suggestion) => {
    // Handle suggestion actions
    handleQuickAction(suggestion.action?.split('-')[0] || 'quiz');
  };

  const getSuggestionIcon = (type) => {
    const icons = {
      'concept-review': 'book',
      'practice-questions': 'quiz',
      'study-tips': 'lightbulb',
      'doubt-resolution': 'help',
      'progress-analysis': 'analytics',
      'related-topics': 'explore',
      'motivation': 'emoji-emotions'
    };
    return icons[type] || 'help';
  };

  const getSuggestionColor = (type) => {
    const colors = {
      'concept-review': '#6366F1',
      'practice-questions': '#10B981',
      'study-tips': '#F59E0B',
      'doubt-resolution': '#EC4899',
      'progress-analysis': '#8B5CF6',
      'related-topics': '#06B6D4',
      'motivation': '#EF4444'
    };
    return colors[type] || '#6B7280';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      'high': '#EF4444',
      'medium': '#F59E0B',
      'low': '#10B981'
    };
    return colors[priority] || '#6B7280';
  };

  if (loading) {
    return (
      <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Initializing AI Mentor...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#6366F1', '#8B5CF6', '#EC4899']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>AI Mentor</Text>
            <Text style={styles.headerSubtitle}>
              {mentor?.personality?.name || 'Learning Assistant'}
            </Text>
          </View>

          <TouchableOpacity
            style={styles.chatButton}
            onPress={() => setChatVisible(true)}
          >
            <MaterialIcons name="chat" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Mentor Info */}
        {mentor && (
          <View style={styles.mentorInfo}>
            <View style={styles.mentorAvatar}>
              <MaterialIcons name="psychology" size={32} color="#FFFFFF" />
            </View>
            <View style={styles.mentorDetails}>
              <Text style={styles.mentorName}>{mentor.personality.name}</Text>
              <Text style={styles.mentorTopic}>
                {dashboard?.overview?.moduleTitle || dashboard?.overview?.topicTitle || topicTitle}
              </Text>
            </View>
            <View style={styles.mentorStats}>
              <View style={styles.mentorStat}>
                <Text style={styles.mentorStatValue}>{mentor.totalSessions}</Text>
                <Text style={styles.mentorStatLabel}>Sessions</Text>
              </View>
              <View style={styles.mentorStat}>
                <Text style={styles.mentorStatValue}>{mentor.analytics.questionsAsked || 0}</Text>
                <Text style={styles.mentorStatLabel}>Questions</Text>
              </View>
            </View>
          </View>
        )}

        {/* Tab Navigation */}
        <View style={styles.tabNavigation}>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'dashboard' && styles.activeTab]}
            onPress={() => setSelectedTab('dashboard')}
          >
            <MaterialIcons 
              name="dashboard" 
              size={20} 
              color={selectedTab === 'dashboard' ? '#FFFFFF' : 'rgba(255,255,255,0.7)'} 
            />
            <Text style={[
              styles.tabText,
              selectedTab === 'dashboard' && styles.activeTabText
            ]}>
              Dashboard
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, selectedTab === 'suggestions' && styles.activeTab]}
            onPress={() => setSelectedTab('suggestions')}
          >
            <MaterialIcons 
              name="lightbulb" 
              size={20} 
              color={selectedTab === 'suggestions' ? '#FFFFFF' : 'rgba(255,255,255,0.7)'} 
            />
            <Text style={[
              styles.tabText,
              selectedTab === 'suggestions' && styles.activeTabText
            ]}>
              Suggestions
            </Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Content */}
      <View style={styles.content}>
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          colors={['#6366F1']}
        />
        {selectedTab === 'dashboard' ? renderDashboard() : renderSuggestions()}
      </View>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setChatVisible(true)}
      >
        <LinearGradient
          colors={['#6366F1', '#8B5CF6']}
          style={styles.fabGradient}
        >
          <MaterialIcons name="psychology" size={28} color="#FFFFFF" />
        </LinearGradient>
      </TouchableOpacity>

      {/* AI Mentor Chat Modal */}
      {mentor && (
        <AIMentorChat
          ref={chatRef}
          visible={chatVisible}
          onClose={() => setChatVisible(false)}
          mentorId={mentor.id}
          topicTitle={topicTitle}
          moduleTitle={moduleTitle}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContent: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 40,
    borderRadius: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  chatButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mentorInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 16,
    padding: 16,
  },
  mentorAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  mentorDetails: {
    flex: 1,
  },
  mentorName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  mentorTopic: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
  },
  mentorStats: {
    flexDirection: 'row',
    gap: 20,
  },
  mentorStat: {
    alignItems: 'center',
  },
  mentorStatValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  mentorStatLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
  },
  tabNavigation: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 12,
    padding: 4,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  activeTab: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.7)',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
  },
  overviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  overviewCard: {
    width: (width - 56) / 2,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  overviewNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 8,
  },
  overviewLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.9)',
    marginTop: 4,
  },
  goalsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  goalItem: {
    marginBottom: 16,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  goalName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  goalPercentage: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366F1',
  },
  goalProgress: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
  },
  goalProgressFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 3,
  },
  learningPathCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  pathSection: {
    marginBottom: 20,
  },
  pathSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  conceptsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  conceptChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  masteredChip: {
    backgroundColor: '#DCFCE7',
  },
  masteredChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#166534',
  },
  strugglingChip: {
    backgroundColor: '#FEF3C7',
  },
  strugglingChipText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#92400E',
  },
  recommendationText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  qualityGrid: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  qualityItem: {
    flex: 1,
    alignItems: 'center',
  },
  qualityValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#6366F1',
    marginBottom: 4,
  },
  qualityLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  suggestionsList: {
    gap: 12,
  },
  suggestionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  highPriorityCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#EF4444',
  },
  suggestionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  suggestionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  suggestionContent: {
    flex: 1,
  },
  suggestionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 2,
  },
  suggestionType: {
    fontSize: 12,
    color: '#6B7280',
    textTransform: 'capitalize',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'uppercase',
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickActionCard: {
    width: (width - 56) / 2,
    borderRadius: 16,
    overflow: 'hidden',
  },
  quickActionGradient: {
    padding: 20,
    alignItems: 'center',
  },
  quickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginTop: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 60,
    height: 60,
    borderRadius: 30,
    elevation: 8,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  fabGradient: {
    width: '100%',
    height: '100%',
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default AIMentorScreen;
