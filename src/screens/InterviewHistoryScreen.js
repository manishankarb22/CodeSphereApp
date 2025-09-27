import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
  RefreshControl,
  FlatList,
  ActivityIndicator,
  StatusBar,
  Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context'; // Install: npm install react-native-safe-area-context
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LinearGradient } from 'expo-linear-gradient';
import interviewService from '../api/interviewService';
import InterviewStatusBadge from '../components/InterviewStatusBadge';

const { width, height } = Dimensions.get('window');

const InterviewHistoryScreen = ({ navigation }) => {
  const [interviewHistory, setInterviewHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadInterviewHistory();
  }, []);

  const loadInterviewHistory = async () => {
    try {
      setLoading(true);
      const response = await interviewService.getUserInterviews(1, 50);
      
      if (response.success && response.data && response.data.interviews) {
        setInterviewHistory(response.data.interviews);
      } else {
        const mockInterviewData = [
          {
            sessionId: 'mock-1',
            status: 'completed',
            overallScore: 85,
            topics: ['React', 'JavaScript', 'Node.js'],
            difficulty: 'medium',
            mode: 'mixed',
            timeLimit: 60,
            totalQuestions: 10,
            answeredQuestions: 10,
            createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            sessionId: 'mock-2',
            status: 'abandoned',
            topics: ['Python', 'Django', 'Database'],
            difficulty: 'hard',
            mode: 'written',
            timeLimit: 90,
            totalQuestions: 8,
            answeredQuestions: 5,
            createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
            abandonmentDetails: {
              reason: 'user_quit'
            }
          },
          {
            sessionId: 'mock-3',
            status: 'in_progress',
            topics: ['Java', 'Spring Boot'],
            difficulty: 'easy',
            mode: 'mcq',
            timeLimit: 45,
            totalQuestions: 15,
            answeredQuestions: 8,
            createdAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          },
          {
            sessionId: 'mock-4',
            status: 'quit_midway',
            topics: ['C++', 'Data Structures'],
            difficulty: 'hard',
            mode: 'mixed',
            timeLimit: 120,
            totalQuestions: 12,
            answeredQuestions: 3,
            createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
            abandonmentDetails: {
              reason: 'technical_error'
            }
          }
        ];
        setInterviewHistory(mockInterviewData);
        
        if (response.error) {
          setTimeout(() => {
            Alert.alert(
              'Demo Mode',
              'Showing sample interview history. The interview history feature is currently being set up on the server.',
              [{ text: 'OK' }],
              { cancelable: true }
            );
          }, 500);
        }
      }
    } catch (error) {
      console.error('Unexpected error loading interview history:', error);
      setInterviewHistory([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadInterviewHistory();
    setRefreshing(false);
  };

  const handleInterviewPress = (interview) => {
    if (interview.status === 'completed') {
      navigation.navigate('InterviewResults', { sessionId: interview.sessionId });
    } else if (interview.status === 'in_progress') {
      navigation.navigate('InterviewFlow', { sessionId: interview.sessionId });
    } else {
      Alert.alert(
        'Interview Status',
        `This interview is ${interview.status}`,
        [{ text: 'OK' }]
      );
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#10B981';
      case 'in_progress':
        return '#3B82F6';
      case 'abandoned':
      case 'quit_midway':
        return '#F59E0B';
      default:
        return '#6B7280';
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'easy':
        return '#10B981';
      case 'medium':
        return '#F59E0B';
      case 'hard':
        return '#EF4444';
      default:
        return '#6B7280';
    }
  };

  // Enhanced Interview History Item Component
  const InterviewHistoryItem = ({ item, index }) => {
    const completionRate = interviewService.calculateProgress(
      item.answeredQuestions,
      item.totalQuestions
    );

    return (
      <TouchableOpacity
        style={[styles.historyItem, { 
          opacity: 1,
          transform: [{ translateY: 0 }] 
        }]}
        onPress={() => handleInterviewPress(item)}
        activeOpacity={0.7}
        accessibilityLabel={`Interview ${index + 1}, ${item.status}, ${item.topics.join(', ')}`}
        accessibilityRole="button"
      >
        <View style={styles.card}>
          {/* Status Stripe */}
          <View style={[styles.statusStripe, { backgroundColor: getStatusColor(item.status) }]} />
          
          {/* Card Header */}
          <View style={styles.cardHeader}>
            <View style={styles.cardHeaderLeft}>
              <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(item.status) }]} />
              <Text style={styles.statusText}>
                {item.status.charAt(0).toUpperCase() + item.status.slice(1).replace('_', ' ')}
              </Text>
            </View>
            
            {item.overallScore !== undefined && item.status === 'completed' && (
              <View style={[
                styles.scoreBadge,
                { 
                  backgroundColor: item.overallScore >= 70 ? '#DCFCE7' : item.overallScore >= 50 ? '#FEF3C7' : '#FEE2E2',
                }
              ]}>
                <Text style={[
                  styles.scoreText,
                  { 
                    color: item.overallScore >= 70 ? '#16A34A' : item.overallScore >= 50 ? '#CA8A04' : '#DC2626'
                  }
                ]}>
                  {item.overallScore}%
                </Text>
              </View>
            )}
          </View>

          {/* Date */}
          <Text style={styles.dateText}>
            {interviewService.formatDate(item.createdAt)}
          </Text>

          {/* Topics */}
          <View style={styles.topicsContainer}>
            {item.topics.slice(0, 3).map((topic, index) => (
              <View key={index} style={styles.topicChip}>
                <Text style={styles.topicText}>{topic}</Text>
              </View>
            ))}
            {item.topics.length > 3 && (
              <View style={styles.moreTopicsChip}>
                <Text style={styles.moreTopicsText}>+{item.topics.length - 3}</Text>
              </View>
            )}
          </View>

          {/* Interview Details */}
          <View style={styles.detailsGrid}>
            <View style={styles.detailItem}>
              <Icon name="schedule" size={18} color="#8B5CF6" />
              <Text style={styles.detailText}>{item.timeLimit} min</Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="quiz" size={18} color="#8B5CF6" />
              <Text style={styles.detailText}>{item.totalQuestions} questions</Text>
            </View>
            <View style={styles.detailItem}>
              <View style={[styles.difficultyDot, { backgroundColor: getDifficultyColor(item.difficulty) }]} />
              <Text style={styles.detailText}>{item.difficulty.charAt(0).toUpperCase() + item.difficulty.slice(1)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Icon name="mode-edit" size={18} color="#8B5CF6" />
              <Text style={styles.detailText}>{interviewService.getModeDescription(item.mode)}</Text>
            </View>
          </View>

          {/* Progress Bar for Incomplete Interviews */}
          {(item.status === 'abandoned' || item.status === 'quit_midway' || item.status === 'in_progress') && (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Progress</Text>
                <Text style={styles.progressPercentage}>{completionRate}%</Text>
              </View>
              <View style={styles.progressBarContainer}>
                <View 
                  style={[
                    styles.progressBarFill, 
                    { 
                      width: `${completionRate}%`,
                      backgroundColor: completionRate > 70 ? '#10B981' : completionRate > 40 ? '#F59E0B' : '#EF4444'
                    }
                  ]} 
                />
              </View>
              {item.abandonmentDetails && (
                <Text style={styles.abandonReason}>
                  {interviewService.getAbandonReasonDescription(item.abandonmentDetails.reason)}
                </Text>
              )}
            </View>
          )}

          {/* Action Indicator */}
          <View style={styles.actionIndicator}>
            <Icon name="chevron-right" size={20} color="#C7D2FE" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <StatusBar barStyle="light-content" backgroundColor="#6366F1" translucent={false} />
        <View style={styles.loadingContainer}>
          <View style={styles.loadingContent}>
            <ActivityIndicator size="large" color="#6366F1" />
            <Text style={styles.loadingText}>Loading interview history...</Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <StatusBar barStyle="light-content" backgroundColor="#6366F1" translucent={false} />
      
      {/* Enhanced Header */}
      <LinearGradient
        colors={['#6366F1', '#8B5CF6']}
        style={styles.header}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            accessibilityLabel="Go back"
            accessibilityRole="button"
          >
            <Icon name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Interview History</Text>
            <Text style={styles.headerSubtitle}>
              {interviewHistory.length} {interviewHistory.length === 1 ? 'interview' : 'interviews'}
            </Text>
          </View>
          
          <TouchableOpacity
            style={styles.refreshButton}
            onPress={onRefresh}
            disabled={refreshing}
            accessibilityLabel="Refresh history"
            accessibilityRole="button"
          >
            <Icon name="refresh" size={24} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Interview History List */}
      <FlatList
        data={interviewHistory}
        keyExtractor={(item) => item.sessionId}
        renderItem={({ item, index }) => <InterviewHistoryItem item={item} index={index} />}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6366F1']}
            tintColor="#6366F1"
            progressBackgroundColor="#FFFFFF"
          />
        }
        contentContainerStyle={[
          styles.historyList,
          interviewHistory.length === 0 && styles.emptyListContainer
        ]}
        ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
        ListEmptyComponent={() => (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <LinearGradient
                colors={['#F3F4F6', '#E5E7EB']}
                style={styles.emptyIconGradient}
              >
                <Icon name="history" size={48} color="#9CA3AF" />
              </LinearGradient>
            </View>
            <Text style={styles.emptyTitle}>No Interview History</Text>
            <Text style={styles.emptySubtitle}>
              Start your first interview to see your progress and results here
            </Text>
            <TouchableOpacity
              style={styles.startButton}
              onPress={() => navigation.navigate('InterviewSetup')}
              accessibilityLabel="Start new interview"
              accessibilityRole="button"
            >
              <LinearGradient
                colors={['#6366F1', '#8B5CF6']}
                style={styles.startButtonGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
              >
                <Icon name="play-arrow" size={20} color="#FFFFFF" style={styles.startButtonIcon} />
                <Text style={styles.startButtonText}>Start Interview</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      />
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
    backgroundColor: '#F8FAFC',
  },
  loadingContent: {
    alignItems: 'center',
    padding: 32,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
  },
  header: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
    fontWeight: '500',
  },
  refreshButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  historyList: {
    padding: 20,
    paddingBottom: 100,
  },
  emptyListContainer: {
    flexGrow: 1,
  },
  itemSeparator: {
    height: 12,
  },
  historyItem: {
    marginBottom: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    position: 'relative',
    overflow: 'hidden',
  },
  statusStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 4,
    height: '100%',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  statusText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#374151',
  },
  scoreBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  scoreText: {
    fontSize: 14,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 14,
    fontWeight: '500',
  },
  topicsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18,
  },
  topicChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  topicText: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '600',
  },
  moreTopicsChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  moreTopicsText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
  },
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: '45%',
    marginBottom: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#6B7280',
    marginLeft: 8,
    fontWeight: '500',
  },
  difficultyDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  progressSection: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  progressLabel: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  progressPercentage: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '700',
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  abandonReason: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 10,
    fontStyle: 'italic',
    fontWeight: '500',
  },
  actionIndicator: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: height * 0.1,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    marginBottom: 32,
  },
  emptyIconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#374151',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  startButton: {
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 8,
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 18,
    paddingHorizontal: 36,
  },
  startButtonIcon: {
    marginRight: 8,
  },
  startButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});

export default InterviewHistoryScreen;
