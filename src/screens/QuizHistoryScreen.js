import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
  StatusBar,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialIcons, Ionicons, Feather } from '@expo/vector-icons';
import { ActivityIndicator, Chip, Searchbar } from 'react-native-paper';
import profileService from '../api/profileService';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const QuizHistoryScreen = ({ navigation }) => {
  const [quizHistory, setQuizHistory] = useState([]);
  const [examinations, setExaminations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // all, passed, failed
  const [sortBy, setSortBy] = useState('date'); // date, score, topic
  const [viewMode, setViewMode] = useState('combined'); // combined, quizzes, examinations

  const fadeAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    loadData();
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [quizResponse, examResponse] = await Promise.allSettled([
        profileService.getQuizHistory(),
        profileService.getExaminationHistory()
      ]);

      // Set quiz history
      if (quizResponse.status === 'fulfilled' && quizResponse.value.success) {
        setQuizHistory(quizResponse.value.data || []);
      } else {
        console.warn('Failed to load quiz history:', quizResponse.reason);
        setQuizHistory([]);
      }

      // Set examination history
      if (examResponse.status === 'fulfilled' && examResponse.value.success) {
        setExaminations(examResponse.value.data || []);
      } else {
        console.warn('Failed to load examination history:', examResponse.reason);
        setExaminations([]);
      }

    } catch (error) {
      console.error('Error loading quiz data:', error);
      Alert.alert('Error', 'Failed to load quiz history');
      setQuizHistory([]);
      setExaminations([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  // Combine and filter data based on current view mode and filters
  const filteredData = useMemo(() => {
    let data = [];
    
    if (viewMode === 'combined' || viewMode === 'quizzes') {
      data = [...data, ...quizHistory.map(item => ({ ...item, type: 'quiz' }))];
    }
    
    if (viewMode === 'combined' || viewMode === 'examinations') {
      data = [...data, ...examinations.map(item => ({ ...item, type: 'examination' }))];
    }

    // Apply search filter
    if (searchQuery.trim()) {
      data = data.filter(item => 
        item.topicTitle?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.topic?.title?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Apply status filter
    if (filterStatus !== 'all') {
      data = data.filter(item => {
        const passed = item.results?.passed || item.passed;
        return filterStatus === 'passed' ? passed : !passed;
      });
    }

    // Apply sorting
    data.sort((a, b) => {
      switch (sortBy) {
        case 'score':
          const scoreA = a.results?.percentage || a.percentage || 0;
          const scoreB = b.results?.percentage || b.percentage || 0;
          return scoreB - scoreA;
        case 'topic':
          const topicA = a.topicTitle || a.topic?.title || '';
          const topicB = b.topicTitle || b.topic?.title || '';
          return topicA.localeCompare(topicB);
        case 'date':
        default:
          const dateA = new Date(a.completedAt || a.submittedAt || 0);
          const dateB = new Date(b.completedAt || b.submittedAt || 0);
          return dateB - dateA;
      }
    });

    return data;
  }, [quizHistory, examinations, searchQuery, filterStatus, sortBy, viewMode]);

  const getStatusColor = (passed) => {
    return passed ? '#10B981' : '#EF4444';
  };

  const getScoreColor = (percentage) => {
    if (percentage >= 90) return '#059669';
    if (percentage >= 70) return '#10B981';
    if (percentage >= 50) return '#F59E0B';
    return '#DC2626';
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleItemPress = (item) => {
    if (item.type === 'examination') {
      // Navigate to quiz results screen
      navigation.navigate('QuizResults', {
        attemptId: item._id,
        results: item,
        topicTitle: item.topic?.title || 'Quiz Results'
      });
    } else {
      // Handle quiz history item
      Alert.alert(
        'Quiz Details',
        `Topic: ${item.topicTitle}\nScore: ${item.results?.percentage || 0}%\nStatus: ${item.results?.passed ? 'Passed' : 'Failed'}`,
        [{ text: 'OK' }]
      );
    }
  };

  const renderQuizItem = ({ item, index }) => (
    <Animated.View
      style={[
        styles.quizItem,
        {
          opacity: fadeAnim,
          transform: [{
            translateY: fadeAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [50, 0]
            })
          }]
        }
      ]}
      key={`${item.type}-${item._id || item.attemptId || index}`}
    >
      <TouchableOpacity
        style={styles.itemContainer}
        onPress={() => handleItemPress(item)}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={['#FFFFFF', '#F8FAFC']}
          style={styles.itemGradient}
        >
          {/* Header */}
          <View style={styles.itemHeader}>
            <View style={styles.headerLeft}>
              <View style={[styles.typeIndicator, { 
                backgroundColor: item.type === 'quiz' ? '#667EEA15' : '#10B98115' 
              }]}>
                <Ionicons 
                  name={item.type === 'quiz' ? 'school' : 'document-text'} 
                  size={16} 
                  color={item.type === 'quiz' ? '#667EEA' : '#10B981'} 
                />
              </View>
              <View style={styles.headerText}>
                <Text style={styles.topicTitle} numberOfLines={1}>
                  {item.topicTitle || item.topic?.title || 'Unknown Topic'}
                </Text>
                <Text style={styles.itemType}>
                  {item.type === 'quiz' ? 'Completed Quiz' : 'Examination Attempt'}
                </Text>
              </View>
            </View>
            <View style={[styles.statusBadge, { 
              backgroundColor: getStatusColor(item.results?.passed || item.passed) + '15' 
            }]}>
              <Ionicons 
                name={item.results?.passed || item.passed ? 'checkmark-circle' : 'close-circle'} 
                size={16} 
                color={getStatusColor(item.results?.passed || item.passed)} 
              />
              <Text style={[styles.statusText, { 
                color: getStatusColor(item.results?.passed || item.passed) 
              }]}>
                {item.results?.passed || item.passed ? 'Passed' : 'Failed'}
              </Text>
            </View>
          </View>

          {/* Score and Details */}
          <View style={styles.scoreSection}>
            <View style={styles.scoreDisplay}>
              <Text style={[styles.scoreValue, { 
                color: getScoreColor(item.results?.percentage || item.percentage || 0) 
              }]}>
                {item.results?.percentage || item.percentage || 0}%
              </Text>
              <Text style={styles.scoreLabel}>
                {item.results?.correctAnswers || item.correctAnswers || 0}/{item.results?.totalQuestions || item.totalQuestions || 0} correct
              </Text>
            </View>
            <View style={styles.detailsSection}>
              <View style={styles.detailItem}>
                <Ionicons name="calendar-outline" size={14} color="#64748B" />
                <Text style={styles.detailText}>
                  {formatDate(item.completedAt || item.submittedAt)}
                </Text>
              </View>
              {(item.timeSpent || item.results?.timeSpent) && (
                <View style={styles.detailItem}>
                  <Ionicons name="time-outline" size={14} color="#64748B" />
                  <Text style={styles.detailText}>
                    {Math.floor((item.timeSpent || item.results?.timeSpent || 0) / 60)}m
                  </Text>
                </View>
              )}
              <View style={styles.detailItem}>
                <Ionicons name="repeat-outline" size={14} color="#64748B" />
                <Text style={styles.detailText}>
                  Attempt #{item.attemptNumber || 1}
                </Text>
              </View>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBackground}>
              <Animated.View
                style={[
                  styles.progressFill,
                  {
                    width: `${item.results?.percentage || item.percentage || 0}%`,
                    backgroundColor: getScoreColor(item.results?.percentage || item.percentage || 0),
                  }
                ]}
              />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <LinearGradient
          colors={['#667EEA', '#764BA2']}
          style={styles.emptyIconGradient}
        >
          <Ionicons name="school" size={32} color="#FFFFFF" />
        </LinearGradient>
      </View>
      <Text style={styles.emptyTitle}>No Quiz History</Text>
      <Text style={styles.emptyText}>
        You haven't completed any quizzes yet. Start learning to see your progress here!
      </Text>
      <TouchableOpacity
        style={styles.startLearningButton}
        onPress={() => navigation.navigate('Topics')}
      >
        <LinearGradient
          colors={['#667EEA', '#764BA2']}
          style={styles.buttonGradient}
        >
          <Ionicons name="add" size={20} color="#FFFFFF" />
          <Text style={styles.buttonText}>Start Learning</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  if (loading && filteredData.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#667EEA', '#764BA2']} style={styles.header}>
          <View style={styles.headerContent}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Quiz History</Text>
          </View>
        </LinearGradient>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#667EEA" />
          <Text style={styles.loadingText}>Loading your quiz history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#667EEA', '#764BA2']} style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quiz History</Text>
          <View style={styles.headerStats}>
            <Text style={styles.statsText}>{filteredData.length} items</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Search and Filters */}
      <View style={styles.filtersContainer}>
        <Searchbar
          placeholder="Search by topic..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchBar}
          inputStyle={styles.searchInput}
          iconColor="#667EEA"
        />
        
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterChips}
          contentContainerStyle={styles.filterChipsContent}
        >
          {/* View Mode Chips */}
          <Chip
            selected={viewMode === 'combined'}
            onPress={() => setViewMode('combined')}
            style={[styles.filterChip, viewMode === 'combined' && styles.selectedChip]}
            textStyle={[styles.chipText, viewMode === 'combined' && styles.selectedChipText]}
          >
            All Items
          </Chip>
          <Chip
            selected={viewMode === 'quizzes'}
            onPress={() => setViewMode('quizzes')}
            style={[styles.filterChip, viewMode === 'quizzes' && styles.selectedChip]}
            textStyle={[styles.chipText, viewMode === 'quizzes' && styles.selectedChipText]}
          >
            Completed Quizzes
          </Chip>
          <Chip
            selected={viewMode === 'examinations'}
            onPress={() => setViewMode('examinations')}
            style={[styles.filterChip, viewMode === 'examinations' && styles.selectedChip]}
            textStyle={[styles.chipText, viewMode === 'examinations' && styles.selectedChipText]}
          >
            Examinations
          </Chip>

          {/* Status Filter */}
          <View style={styles.filterSeparator} />
          <Chip
            selected={filterStatus === 'all'}
            onPress={() => setFilterStatus('all')}
            style={[styles.filterChip, filterStatus === 'all' && styles.selectedChip]}
            textStyle={[styles.chipText, filterStatus === 'all' && styles.selectedChipText]}
          >
            All Status
          </Chip>
          <Chip
            selected={filterStatus === 'passed'}
            onPress={() => setFilterStatus('passed')}
            style={[styles.filterChip, filterStatus === 'passed' && styles.selectedChip]}
            textStyle={[styles.chipText, filterStatus === 'passed' && styles.selectedChipText]}
          >
            Passed
          </Chip>
          <Chip
            selected={filterStatus === 'failed'}
            onPress={() => setFilterStatus('failed')}
            style={[styles.filterChip, filterStatus === 'failed' && styles.selectedChip]}
            textStyle={[styles.chipText, filterStatus === 'failed' && styles.selectedChipText]}
          >
            Failed
          </Chip>

          {/* Sort Options */}
          <View style={styles.filterSeparator} />
          <Chip
            selected={sortBy === 'date'}
            onPress={() => setSortBy('date')}
            style={[styles.filterChip, sortBy === 'date' && styles.selectedChip]}
            textStyle={[styles.chipText, sortBy === 'date' && styles.selectedChipText]}
          >
            Latest First
          </Chip>
          <Chip
            selected={sortBy === 'score'}
            onPress={() => setSortBy('score')}
            style={[styles.filterChip, sortBy === 'score' && styles.selectedChip]}
            textStyle={[styles.chipText, sortBy === 'score' && styles.selectedChipText]}
          >
            Best Score
          </Chip>
          <Chip
            selected={sortBy === 'topic'}
            onPress={() => setSortBy('topic')}
            style={[styles.filterChip, sortBy === 'topic' && styles.selectedChip]}
            textStyle={[styles.chipText, sortBy === 'topic' && styles.selectedChipText]}
          >
            Topic A-Z
          </Chip>
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#667EEA']}
            tintColor="#667EEA"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {filteredData.length === 0 ? (
          renderEmptyState()
        ) : (
          <View style={styles.listContainer}>
            {filteredData.map((item, index) => renderQuizItem({ item, index }))}
          </View>
        )}
        
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingTop: StatusBar.currentHeight || 44,
    paddingBottom: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  headerStats: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statsText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#64748B',
  },
  filtersContainer: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  searchBar: {
    marginHorizontal: 20,
    marginBottom: 16,
    elevation: 0,
    backgroundColor: '#F1F5F9',
  },
  searchInput: {
    fontSize: 14,
  },
  filterChips: {
    paddingLeft: 20,
  },
  filterChipsContent: {
    paddingRight: 20,
  },
  filterChip: {
    marginRight: 8,
    backgroundColor: '#F1F5F9',
    height: 32,
  },
  selectedChip: {
    backgroundColor: '#667EEA',
  },
  chipText: {
    fontSize: 12,
    color: '#64748B',
  },
  selectedChipText: {
    color: '#FFFFFF',
  },
  filterSeparator: {
    width: 1,
    height: 20,
    backgroundColor: '#E2E8F0',
    marginHorizontal: 12,
    alignSelf: 'center',
  },
  content: {
    flex: 1,
  },
  listContainer: {
    padding: 20,
  },
  quizItem: {
    marginBottom: 16,
  },
  itemContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  itemGradient: {
    padding: 20,
  },
  itemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  typeIndicator: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 2,
  },
  itemType: {
    fontSize: 12,
    color: '#64748B',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  scoreSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  scoreDisplay: {
    alignItems: 'flex-start',
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 2,
  },
  scoreLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  detailsSection: {
    alignItems: 'flex-end',
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 2,
  },
  detailText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 4,
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBackground: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyIconContainer: {
    marginBottom: 24,
  },
  emptyIconGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  startLearningButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  bottomSpace: {
    height: 40,
  },
});

export default QuizHistoryScreen;
