import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  FlatList,
  Alert,
  RefreshControl,
  Dimensions,
  Animated,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import aiMentorService from '../api/aiMentorService';

const { width, height } = Dimensions.get('window');

const ChatHistoryDashboard = ({ navigation }) => {
  const [conversations, setConversations] = useState([]);
  const [filteredConversations, setFilteredConversations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    totalConversations: 0,
    totalQuizzes: 0,
    totalStudyPlans: 0,
    avgScore: 0
  });

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(-50)).current;

  useEffect(() => {
    loadChatHistory();
    animateIn();
  }, []);

  useEffect(() => {
    filterConversations();
  }, [conversations, searchQuery, selectedFilter]);

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadChatHistory = async () => {
    try {
      setLoading(true);
      
      // In a real app, you would have an API endpoint to get all user's chat history
      // For now, we'll simulate this by getting all mentors and their conversations
      const response = await aiMentorService.getUserChatHistory();
      
      if (response.success) {
        const conversationsList = response.data.conversations || [];
        setConversations(conversationsList);
        calculateStats(conversationsList);
      } else {
        // Fallback: create sample data for demonstration
        createSampleData();
      }
    } catch (error) {
      console.error('Error loading chat history:', error);
      createSampleData();
    } finally {
      setLoading(false);
    }
  };

  const createSampleData = () => {
    const sampleConversations = [
      {
        id: '1',
        topicTitle: 'React Native Fundamentals',
        moduleTitle: 'State Management',
        lastMessage: 'Can you explain useState hook in React Native?',
        lastActivity: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
        messageCount: 15,
        hasQuiz: true,
        hasStudyPlan: false,
        quizScore: 85,
        duration: 45, // minutes
        type: 'learning'
      },
      {
        id: '2',
        topicTitle: 'JavaScript ES6+',
        moduleTitle: 'Arrow Functions',
        lastMessage: 'Generate a practice quiz for arrow functions',
        lastActivity: new Date(Date.now() - 24 * 60 * 60 * 1000), // 1 day ago
        messageCount: 8,
        hasQuiz: true,
        hasStudyPlan: true,
        quizScore: 92,
        duration: 30,
        type: 'practice'
      },
      {
        id: '3',
        topicTitle: 'Node.js Backend',
        moduleTitle: 'Express.js',
        lastMessage: 'How do I set up middleware in Express?',
        lastActivity: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
        messageCount: 22,
        hasQuiz: false,
        hasStudyPlan: true,
        quizScore: null,
        duration: 67,
        type: 'learning'
      },
      {
        id: '4',
        topicTitle: 'React Hooks',
        moduleTitle: 'useEffect',
        lastMessage: 'Create a study plan for learning React hooks',
        lastActivity: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 1 week ago
        messageCount: 12,
        hasQuiz: true,
        hasStudyPlan: true,
        quizScore: 78,
        duration: 52,
        type: 'comprehensive'
      }
    ];
    
    setConversations(sampleConversations);
    calculateStats(sampleConversations);
  };

  const calculateStats = (conversationsList) => {
    const totalConversations = conversationsList.length;
    const totalQuizzes = conversationsList.filter(c => c.hasQuiz).length;
    const totalStudyPlans = conversationsList.filter(c => c.hasStudyPlan).length;
    const quizScores = conversationsList.filter(c => c.quizScore !== null).map(c => c.quizScore);
    const avgScore = quizScores.length > 0 ? 
      Math.round(quizScores.reduce((sum, score) => sum + score, 0) / quizScores.length) : 0;

    setStats({
      totalConversations,
      totalQuizzes,
      totalStudyPlans,
      avgScore
    });
  };

  const filterConversations = () => {
    let filtered = [...conversations];

    // Apply text search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(conv => 
        conv.topicTitle.toLowerCase().includes(query) ||
        conv.moduleTitle.toLowerCase().includes(query) ||
        conv.lastMessage.toLowerCase().includes(query)
      );
    }

    // Apply filter
    switch (selectedFilter) {
      case 'quizzes':
        filtered = filtered.filter(conv => conv.hasQuiz);
        break;
      case 'study-plans':
        filtered = filtered.filter(conv => conv.hasStudyPlan);
        break;
      case 'recent':
        filtered = filtered.filter(conv => 
          Date.now() - conv.lastActivity.getTime() < 24 * 60 * 60 * 1000 // Last 24 hours
        );
        break;
      case 'high-score':
        filtered = filtered.filter(conv => conv.quizScore && conv.quizScore >= 80);
        break;
    }

    // Sort by last activity
    filtered.sort((a, b) => b.lastActivity.getTime() - a.lastActivity.getTime());

    setFilteredConversations(filtered);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadChatHistory();
    setRefreshing(false);
  };

  const formatTimeAgo = (date) => {
    const now = new Date();
    const diff = now - date;
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 60) {
      return `${minutes}m ago`;
    } else if (hours < 24) {
      return `${hours}h ago`;
    } else {
      return `${days}d ago`;
    }
  };

  const getTypeColor = (type) => {
    const colors = {
      learning: '#6366F1',
      practice: '#10B981',
      comprehensive: '#8B5CF6'
    };
    return colors[type] || '#6B7280';
  };

  const getTypeIcon = (conversation) => {
    if (conversation.hasQuiz && conversation.hasStudyPlan) {
      return 'school';
    } else if (conversation.hasQuiz) {
      return 'quiz';
    } else if (conversation.hasStudyPlan) {
      return 'schedule';
    } else {
      return 'chat';
    }
  };

  const handleConversationPress = (conversation) => {
    setSelectedConversation(conversation);
    setShowDetails(true);
  };

  const handleContinueConversation = (conversation) => {
    // Navigate back to the specific mentor chat
    navigation.navigate('AIMentorScreen', {
      topicId: conversation.topicId,
      moduleId: conversation.moduleId,
      mentorId: conversation.mentorId,
      resumeConversation: true
    });
  };

  const renderConversationCard = ({ item: conversation }) => (
    <TouchableOpacity
      style={styles.conversationCard}
      onPress={() => handleConversationPress(conversation)}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={[styles.typeIndicator, { backgroundColor: getTypeColor(conversation.type) }]}>
            <MaterialIcons 
              name={getTypeIcon(conversation)} 
              size={16} 
              color="#FFFFFF" 
            />
          </View>
          <View style={styles.cardTitleContainer}>
            <Text style={styles.cardTitle} numberOfLines={1}>
              {conversation.topicTitle}
            </Text>
            <Text style={styles.cardSubtitle} numberOfLines={1}>
              {conversation.moduleTitle}
            </Text>
          </View>
        </View>
        <Text style={styles.timeAgo}>
          {formatTimeAgo(conversation.lastActivity)}
        </Text>
      </View>

      <Text style={styles.lastMessage} numberOfLines={2}>
        {conversation.lastMessage}
      </Text>

      <View style={styles.cardFooter}>
        <View style={styles.cardStats}>
          <View style={styles.statChip}>
            <MaterialIcons name="message" size={12} color="#6B7280" />
            <Text style={styles.statText}>{conversation.messageCount}</Text>
          </View>
          <View style={styles.statChip}>
            <MaterialIcons name="schedule" size={12} color="#6B7280" />
            <Text style={styles.statText}>{conversation.duration}m</Text>
          </View>
          {conversation.hasQuiz && conversation.quizScore && (
            <View style={[styles.statChip, styles.scoreChip]}>
              <MaterialIcons name="grade" size={12} color="#F59E0B" />
              <Text style={styles.scoreText}>{conversation.quizScore}%</Text>
            </View>
          )}
        </View>

        <View style={styles.cardBadges}>
          {conversation.hasQuiz && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Quiz</Text>
            </View>
          )}
          {conversation.hasStudyPlan && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Plan</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderFilterButton = (filter, label, icon) => (
    <TouchableOpacity
      style={[
        styles.filterButton,
        selectedFilter === filter && styles.filterButtonActive
      ]}
      onPress={() => setSelectedFilter(filter)}
    >
      <MaterialIcons 
        name={icon} 
        size={16} 
        color={selectedFilter === filter ? '#FFFFFF' : '#6B7280'} 
      />
      <Text style={[
        styles.filterButtonText,
        selectedFilter === filter && styles.filterButtonTextActive
      ]}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#6366F1', '#8B5CF6']}
        style={styles.header}
      >
        <Animated.View 
          style={[
            styles.headerContent,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <View style={styles.headerTop}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Chat History</Text>
          </View>

          {/* Stats Cards */}
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalConversations}</Text>
              <Text style={styles.statLabel}>Conversations</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalQuizzes}</Text>
              <Text style={styles.statLabel}>Quizzes</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.totalStudyPlans}</Text>
              <Text style={styles.statLabel}>Study Plans</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statValue}>{stats.avgScore}%</Text>
              <Text style={styles.statLabel}>Avg Score</Text>
            </View>
          </View>
        </Animated.View>
      </LinearGradient>

      {/* Search and Filters */}
      <View style={styles.searchSection}>
        <View style={styles.searchContainer}>
          <MaterialIcons name="search" size={20} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search conversations..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <MaterialIcons name="clear" size={20} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>

        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filtersContainer}
        >
          {renderFilterButton('all', 'All', 'list')}
          {renderFilterButton('recent', 'Recent', 'schedule')}
          {renderFilterButton('quizzes', 'Quizzes', 'quiz')}
          {renderFilterButton('study-plans', 'Plans', 'school')}
          {renderFilterButton('high-score', 'High Score', 'grade')}
        </ScrollView>
      </View>

      {/* Conversations List */}
      <Animated.View 
        style={[
          styles.content,
          { opacity: fadeAnim }
        ]}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading your chat history...</Text>
          </View>
        ) : filteredConversations.length === 0 ? (
          <View style={styles.emptyContainer}>
            <MaterialIcons name="chat-bubble-outline" size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>
              {searchQuery || selectedFilter !== 'all' ? 'No matches found' : 'No conversations yet'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery || selectedFilter !== 'all' 
                ? 'Try adjusting your search or filters'
                : 'Start a conversation with an AI mentor to see your history here'
              }
            </Text>
          </View>
        ) : (
          <FlatList
            data={filteredConversations}
            renderItem={renderConversationCard}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            contentContainerStyle={styles.listContent}
          />
        )}
      </Animated.View>

      {/* Conversation Details Modal */}
      {selectedConversation && (
        <Modal
          visible={showDetails}
          animationType="slide"
          transparent={true}
          onRequestClose={() => setShowDetails(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.detailsModal}>
              <View style={styles.detailsHeader}>
                <Text style={styles.detailsTitle}>
                  {selectedConversation.topicTitle}
                </Text>
                <TouchableOpacity
                  style={styles.detailsClose}
                  onPress={() => setShowDetails(false)}
                >
                  <MaterialIcons name="close" size={24} color="#374151" />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.detailsContent}>
                <Text style={styles.detailsSubtitle}>
                  {selectedConversation.moduleTitle}
                </Text>
                
                <View style={styles.detailsStats}>
                  <View style={styles.detailsStatItem}>
                    <MaterialIcons name="message" size={20} color="#6366F1" />
                    <Text style={styles.detailsStatLabel}>Messages</Text>
                    <Text style={styles.detailsStatValue}>
                      {selectedConversation.messageCount}
                    </Text>
                  </View>
                  
                  <View style={styles.detailsStatItem}>
                    <MaterialIcons name="schedule" size={20} color="#8B5CF6" />
                    <Text style={styles.detailsStatLabel}>Duration</Text>
                    <Text style={styles.detailsStatValue}>
                      {selectedConversation.duration}m
                    </Text>
                  </View>

                  {selectedConversation.quizScore && (
                    <View style={styles.detailsStatItem}>
                      <MaterialIcons name="grade" size={20} color="#F59E0B" />
                      <Text style={styles.detailsStatLabel}>Quiz Score</Text>
                      <Text style={styles.detailsStatValue}>
                        {selectedConversation.quizScore}%
                      </Text>
                    </View>
                  )}
                </View>

                <View style={styles.detailsFeatures}>
                  {selectedConversation.hasQuiz && (
                    <View style={styles.featureCard}>
                      <MaterialIcons name="quiz" size={24} color="#10B981" />
                      <Text style={styles.featureTitle}>Practice Quiz</Text>
                      <Text style={styles.featureDescription}>
                        Completed interactive quiz session
                      </Text>
                    </View>
                  )}
                  
                  {selectedConversation.hasStudyPlan && (
                    <View style={styles.featureCard}>
                      <MaterialIcons name="school" size={24} color="#6366F1" />
                      <Text style={styles.featureTitle}>Study Plan</Text>
                      <Text style={styles.featureDescription}>
                        Personalized learning roadmap created
                      </Text>
                    </View>
                  )}
                </View>

                <Text style={styles.lastMessageLabel}>Last Message:</Text>
                <Text style={styles.lastMessageText}>
                  {selectedConversation.lastMessage}
                </Text>
              </ScrollView>

              <View style={styles.detailsActions}>
                <TouchableOpacity
                  style={styles.continueButton}
                  onPress={() => {
                    setShowDetails(false);
                    handleContinueConversation(selectedConversation);
                  }}
                >
                  <LinearGradient
                    colors={['#6366F1', '#8B5CF6']}
                    style={styles.continueButtonGradient}
                  >
                    <MaterialIcons name="chat" size={20} color="#FFFFFF" />
                    <Text style={styles.continueButtonText}>Continue Chat</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 24,
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  statCard: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  searchSection: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    marginLeft: 12,
  },
  filtersContainer: {
    flexDirection: 'row',
    marginHorizontal: -4,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonActive: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  filterButtonText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 6,
    fontWeight: '500',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 100,
  },
  conversationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIndicator: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  cardSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  timeAgo: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  lastMessage: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardStats: {
    flexDirection: 'row',
    flex: 1,
  },
  statChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 8,
  },
  scoreChip: {
    backgroundColor: '#FEF3C7',
  },
  statText: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 4,
    fontWeight: '500',
  },
  scoreText: {
    fontSize: 12,
    color: '#D97706',
    marginLeft: 4,
    fontWeight: '600',
  },
  cardBadges: {
    flexDirection: 'row',
  },
  badge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginLeft: 4,
  },
  badgeText: {
    fontSize: 10,
    color: '#6366F1',
    fontWeight: '600',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  detailsModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.8,
    overflow: 'hidden',
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  detailsTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  detailsClose: {
    padding: 4,
  },
  detailsContent: {
    flex: 1,
    padding: 20,
  },
  detailsSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
  },
  detailsStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 24,
  },
  detailsStatItem: {
    alignItems: 'center',
  },
  detailsStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  detailsStatValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 2,
  },
  detailsFeatures: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  featureCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  featureDescription: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  lastMessageLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  lastMessageText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  detailsActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  continueButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  continueButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default ChatHistoryDashboard;
