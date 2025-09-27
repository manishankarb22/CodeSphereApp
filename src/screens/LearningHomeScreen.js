import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import elearningApi from '../api/elearningApi';

const { width } = Dimensions.get('window');

const LearningHomeScreen = ({ navigation }) => {
  const [topics, setTopics] = useState([]);
  const [filteredTopics, setFilteredTopics] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterTopics();
  }, [topics, selectedCategory, searchQuery]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [topicsResponse, categoriesResponse] = await Promise.all([
        elearningApi.getTopics({ limit: 50 }), // Get more topics at once
        elearningApi.getCategories(),
      ]);

      if (topicsResponse.success) {
        // Extract topics from the paginated response structure
        const topicsData = topicsResponse.data.docs || topicsResponse.data;
        setTopics(topicsData);
      } else {
        throw new Error(topicsResponse.message || 'Failed to fetch topics');
      }

      if (categoriesResponse.success) {
        const categoriesData = categoriesResponse.data;
        setCategories(categoriesData);
        // Set first available category as default
        if (categoriesData.length > 0) {
          setSelectedCategory(categoriesData[0]);
        }
      } else {
        throw new Error(categoriesResponse.message || 'Failed to fetch categories');
      }
    } catch (error) {
      console.error('Error loading learning data:', error);
      Alert.alert('Error', 'Failed to load courses. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const filterTopics = () => {
    let filtered = topics;

    // Filter by category (no 'all' option anymore)
    if (selectedCategory) {
      filtered = filtered.filter((topic) => topic.category === selectedCategory);
    }

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((topic) =>
        topic.title.toLowerCase().includes(query) ||
        topic.description.toLowerCase().includes(query) ||
        topic.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    setFilteredTopics(filtered);
  };

  const getCategoryDisplayName = (category) => {
    return category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ');
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'beginner':
        return ['#34D399', '#10B981'];
      case 'intermediate':
        return ['#FBBF24', '#F59E0B'];
      case 'advanced':
        return ['#F87171', '#EF4444'];
      default:
        return ['#9CA3AF', '#6B7280'];
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const renderTopicCard = (topic) => {
    const progressPercentage = topic.progressPercentage || 0;
    const isCompleted = progressPercentage === 100;
    const difficultyColors = getDifficultyColor(topic.difficulty);

    return (
      <TouchableOpacity
        key={topic._id}
        style={[styles.topicCard, isCompleted && styles.completedCard]}
        onPress={() => navigation.navigate('TopicDetails', { topicId: topic._id })}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={['#FFFFFF', '#FBFCFD']}
          style={styles.cardGradient}
        >
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={styles.cardHeaderLeft}>
                <Text style={styles.topicTitle} numberOfLines={2}>
                  {topic.title}
                </Text>
                <View style={styles.topicMeta}>
                  <LinearGradient
                    colors={difficultyColors}
                    style={styles.difficultyBadge}
                  >
                    <Text style={styles.difficultyText}>{topic.difficulty}</Text>
                  </LinearGradient>
                  <View style={styles.categoryBadge}>
                    <Text style={styles.categoryText}>
                      {getCategoryDisplayName(topic.category)}
                    </Text>
                  </View>
                </View>
              </View>
              {isCompleted && (
                <View style={styles.completedBadge}>
                  <LinearGradient
                    colors={['#34D399', '#10B981']}
                    style={styles.completedIcon}
                  >
                    <MaterialIcons name="check" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </View>
              )}
            </View>

            <Text style={styles.topicDescription} numberOfLines={2}>
              {topic.description}
            </Text>

            <View style={styles.topicStats}>
              <View style={styles.statItem}>
                <View style={styles.statIcon}>
                  <MaterialIcons name="schedule" size={16} color="#6366F1" />
                </View>
                <Text style={styles.statText}>{formatDuration(topic.estimatedDuration)}</Text>
              </View>
              <View style={styles.statItem}>
                <View style={styles.statIcon}>
                  <MaterialIcons name="menu-book" size={16} color="#8B5CF6" />
                </View>
                <Text style={styles.statText}>
                  {topic.completedModules || 0}/{topic.totalModules || 0}
                </Text>
              </View>
              <View style={styles.statItem}>
                <View style={styles.statIcon}>
                  <MaterialIcons name="star" size={16} color="#F59E0B" />
                </View>
                <Text style={styles.statText}>
                  {topic.stats?.averageRating?.toFixed(1) || 'N/A'}
                </Text>
              </View>
            </View>

            {progressPercentage > 0 && (
              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <LinearGradient
                    colors={['#6366F1', '#8B5CF6']}
                    style={[styles.progressFill, { width: `${progressPercentage}%` }]}
                  />
                </View>
                <Text style={styles.progressText}>{progressPercentage}%</Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const renderCategoryFilter = () => (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.categoriesContainer}
      contentContainerStyle={styles.categoriesContent}
    >
      {categories.map((category) => (
        <TouchableOpacity
          key={category}
          style={[
            styles.categoryChip,
            selectedCategory === category && styles.selectedCategoryChip,
          ]}
          onPress={() => setSelectedCategory(category)}
          activeOpacity={0.8}
        >
          {selectedCategory === category ? (
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              style={styles.categoryChipGradient}
            >
              <Text style={styles.selectedCategoryChipText}>
                {getCategoryDisplayName(category)}
              </Text>
            </LinearGradient>
          ) : (
            <Text style={styles.categoryChipText}>
              {getCategoryDisplayName(category)}
            </Text>
          )}
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  if (loading) {
    return (
      <LinearGradient colors={['#F8FAFC', '#F1F5F9']} style={styles.loadingContainer}>
        <View style={styles.loadingContent}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading your courses...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#6366F1', '#8B5CF6', '#EC4899']}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Learn & Grow</Text>
          <Text style={styles.headerSubtitle}>
            Enhance your skills with expert-designed courses
          </Text>
        </View>
      </LinearGradient>

      <View style={styles.searchContainer}>
        <View style={styles.searchWrapper}>
          <MaterialIcons name="search" size={20} color="#9CA3AF" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search courses..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholderTextColor="#9CA3AF"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearButton}>
              <MaterialIcons name="clear" size={20} color="#9CA3AF" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category filter removed to save space - can be re-enabled if needed */}

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh}
            colors={['#6366F1']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsContainer}>
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.statCard}>
            <Text style={styles.statNumber}>{topics.length}</Text>
            <Text style={styles.statLabel}>Total Courses</Text>
          </LinearGradient>
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#10B981' }]}>
              {topics.filter((t) => t.progressPercentage === 100).length}
            </Text>
            <Text style={styles.statLabel}>Completed</Text>
          </LinearGradient>
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.statCard}>
            <Text style={[styles.statNumber, { color: '#F59E0B' }]}>
              {topics.filter((t) => t.progressPercentage > 0 && t.progressPercentage < 100).length}
            </Text>
            <Text style={styles.statLabel}>In Progress</Text>
          </LinearGradient>
        </View>

        <View style={styles.topicsHeader}>
          <Text style={styles.sectionTitle}>
            {selectedCategory ? `${getCategoryDisplayName(selectedCategory)} Courses` : 'Courses'}
          </Text>
          <View style={styles.topicsCountBadge}>
            <Text style={styles.topicsCount}>
              {filteredTopics.length}
            </Text>
          </View>
        </View>

        {filteredTopics.length === 0 ? (
          <View style={styles.emptyState}>
            <LinearGradient
              colors={['#F3F4F6', '#E5E7EB']}
              style={styles.emptyStateIcon}
            >
              <MaterialIcons name="school" size={48} color="#9CA3AF" />
            </LinearGradient>
            <Text style={styles.emptyStateTitle}>No courses found</Text>
            <Text style={styles.emptyStateText}>
              {searchQuery
                ? 'Try adjusting your search terms'
                : 'No courses available in this category'}
            </Text>
          </View>
        ) : (
          <View style={styles.topicsList}>
            {filteredTopics.map(renderTopicCard)}
          </View>
        )}
      </ScrollView>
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
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: 40,
  },
  headerContent: {
    paddingTop: 10,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 8,
    letterSpacing: -1,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '400',
    lineHeight: 24,
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginTop: -20,
    marginBottom: 12, // Further reduced from 16
    zIndex: 10,
  },
  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 20,
    height: 56,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 8,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
    fontWeight: '400',
  },
  clearButton: {
    padding: 8,
  },
  categoriesContainer: {
    height: 44, // Fixed height to prevent extra space
    marginBottom: 8, // Reduced margin
  },
  categoriesContent: {
    paddingHorizontal: 24,
    alignItems: 'center', // Center chips vertically
    height: 44, // Match container height
  },
  categoryChip: {
    backgroundColor: '#FFFFFF',
    borderRadius: 25,
    marginRight: 12,
    // Prevent stretching on Android within horizontal ScrollView
    alignSelf: 'flex-start',
    // Lighter shadow to avoid container height glitches
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 0,
  },
  selectedCategoryChip: {
    shadowColor: '#6366F1',
    shadowOpacity: 0.3,
    elevation: 6,
  },
  categoryChipGradient: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    alignSelf: 'flex-start',
  },
  categoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignSelf: 'flex-start',
  },
  selectedCategoryChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    marginBottom: 20, // Further reduced from 24
    marginTop: 4, // Added small top margin
    gap: 16,
  },
  statCard: {
    flex: 1,
    padding: 20,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 4,
  },
  statNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#6366F1',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
  },
  topicsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
  },
  topicsCountBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  topicsCount: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '700',
  },
  topicsList: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  topicCard: {
    marginBottom: 20,
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 6,
  },
  completedCard: {
    shadowColor: '#10B981',
    shadowOpacity: 0.2,
  },
  cardGradient: {
    borderRadius: 24,
  },
  cardContent: {
    padding: 24,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 16,
  },
  topicTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 12,
    lineHeight: 28,
  },
  topicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  difficultyBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  categoryBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  categoryText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '600',
  },
  completedBadge: {
    marginLeft: 8,
  },
  completedIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  topicDescription: {
    fontSize: 15,
    color: '#64748B',
    lineHeight: 24,
    marginBottom: 20,
  },
  topicStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  statText: {
    fontSize: 13,
    color: '#475569',
    fontWeight: '600',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: 16,
  },
  progressBar: {
    flex: 1,
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    marginRight: 12,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366F1',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyStateIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyStateTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#374151',
    marginBottom: 12,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
  },
});

export default LearningHomeScreen;
