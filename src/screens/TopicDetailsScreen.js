import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, ProgressBar } from 'react-native-paper';
import { useFocusEffect } from '@react-navigation/native';
import elearningApi from '../api/elearningApi';

const TopicDetailsScreen = ({ route, navigation }) => {
  const { topicId, refreshData } = route.params;
  
  const [topic, setTopic] = useState(null);
  const [modules, setModules] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadTopicDetails();
  }, []);

  // Handle refresh when returning from ModuleDetails
  useEffect(() => {
    if (refreshData) {
      console.log('🔄 Refreshing due to refreshData parameter');
      setShouldRefresh(true);
      loadTopicDetails().then(() => {
        setLastRefreshTime(Date.now());
        setShouldRefresh(false);
      });
    }
  }, [refreshData]);

  // Refresh data when screen comes into focus (when returning from ModuleDetails)
  // but only if data is stale or potentially changed
  const [lastRefreshTime, setLastRefreshTime] = useState(Date.now());
  const [shouldRefresh, setShouldRefresh] = useState(false);
  
  useFocusEffect(
    useCallback(() => {
      // Only refresh if:
      // 1. We have existing data (not initial load)
      // 2. It's been more than 30 seconds since last refresh OR shouldRefresh is true
      // 3. We're not currently loading
      const timeSinceLastRefresh = Date.now() - lastRefreshTime;
      const shouldRefreshData = (shouldRefresh || timeSinceLastRefresh > 30000) && 
                               topic && modules.length > 0 && !loading && !refreshing;
      
      if (shouldRefreshData) {
        console.log('🔄 Refreshing topic details due to focus change');
        loadTopicDetails().then(() => {
          setLastRefreshTime(Date.now());
          setShouldRefresh(false);
        });
      }
    }, [topic, modules, loading, refreshing, lastRefreshTime, shouldRefresh])
  );

  const loadTopicDetails = async () => {
    try {
      setLoading(true);
      const [topicResponse, progressResponse] = await Promise.all([
        elearningApi.getTopic(topicId),
        elearningApi.getTopicProgress(topicId)
      ]);

      if (topicResponse.success) {
        setTopic(topicResponse.data.topic);
        setModules(topicResponse.data.modules);
      }

      if (progressResponse.success) {
        setProgress(progressResponse.data.progress);
      }
    } catch (error) {
      console.error('Error loading topic details:', error);
      Alert.alert('Error', 'Failed to load topic details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTopicDetails();
    setRefreshing(false);
  };

  const handleModulePress = (module) => {
    if (module.userProgress?.isCompleted || module.order === 1 || isModuleUnlocked(module)) {
      navigation.navigate('ModuleDetails', {
        topicId,
        moduleId: module._id,
        module
      });
    } else {
      Alert.alert(
        'Module Locked',
        'Complete the previous modules to unlock this one.',
        [{ text: 'OK' }]
      );
    }
  };

  const isModuleUnlocked = (module) => {
    if (module.order === 1) return true;
    
    // Find previous module by order
    const previousModule = modules.find(m => m.order === module.order - 1);
    if (!previousModule) return false;
    
    // Check if previous module is completed
    // We need to look at both userProgress.isCompleted and userProgress.status
    const isCompleted = previousModule.userProgress?.isCompleted || 
                       previousModule.userProgress?.status === 'completed';
    
    return isCompleted;
  };

  const handleStartQuiz = async () => {
    if (progress?.canTakeQuiz) {
      navigation.navigate('QuizWelcome', { topicId });
    } else {
      Alert.alert(
        'Quiz Locked',
        'Complete all modules to unlock the quiz.',
        [{ text: 'OK' }]
      );
    }
  };

  const getDifficultyColor = (difficulty) => {
    switch (difficulty) {
      case 'beginner': return '#4CAF50';
      case 'intermediate': return '#FF9800';
      case 'advanced': return '#F44336';
      default: return '#757575';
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

  const renderModuleCard = (module, index) => {
    const isUnlocked = isModuleUnlocked(module);
    const isCompleted = module.userProgress?.isCompleted || false;
    const progressPercentage = module.userProgress?.completionPercentage || 0;

    return (
      <TouchableOpacity
        key={module._id}
        style={[
          styles.moduleCard,
          !isUnlocked && styles.lockedCard,
          isCompleted && styles.completedCard
        ]}
        onPress={() => handleModulePress(module)}
        disabled={!isUnlocked}
      >
        <View style={styles.moduleHeader}>
          <View style={styles.moduleLeft}>
            <View style={[styles.moduleNumber, isCompleted && styles.completedNumber]}>
              {isCompleted ? (
                <MaterialIcons name="check" size={16} color="#fff" />
              ) : (
                <Text style={styles.moduleNumberText}>{module.order}</Text>
              )}
            </View>
            <View style={styles.moduleInfo}>
              <Text style={[styles.moduleTitle, !isUnlocked && styles.lockedText]}>
                {module.title}
              </Text>
              <View style={styles.moduleMeta}>
                <MaterialIcons 
                  name={getModuleIcon(module.type)} 
                  size={14} 
                  color={isUnlocked ? "#757575" : "#BDBDBD"} 
                />
                <Text style={[styles.moduleType, !isUnlocked && styles.lockedText]}>
                  {module.type.charAt(0).toUpperCase() + module.type.slice(1)}
                </Text>
                <Text style={[styles.moduleDot, !isUnlocked && styles.lockedText]}>•</Text>
                <Text style={[styles.moduleDuration, !isUnlocked && styles.lockedText]}>
                  {formatDuration(module.estimatedDuration)}
                </Text>
              </View>
            </View>
          </View>
          
          <View style={styles.moduleRight}>
            {!isUnlocked && (
              <MaterialIcons name="lock" size={20} color="#BDBDBD" />
            )}
            {isUnlocked && !isCompleted && progressPercentage > 0 && (
              <View style={styles.progressIndicator}>
                <Text style={styles.progressText}>{progressPercentage}%</Text>
              </View>
            )}
          </View>
        </View>

        {isUnlocked && progressPercentage > 0 && progressPercentage < 100 && (
          <View style={styles.moduleProgressBar}>
            <ProgressBar 
              progress={progressPercentage / 100} 
              color="#6200ee" 
              style={styles.progressBar}
            />
          </View>
        )}

        <Text style={[styles.moduleDescription, !isUnlocked && styles.lockedText]} numberOfLines={2}>
          {module.description}
        </Text>
      </TouchableOpacity>
    );
  };

  const getModuleIcon = (type) => {
    switch (type) {
      case 'video': return 'play-circle-outline';
      case 'document': return 'description';
      case 'quiz': return 'quiz';
      case 'assignment': return 'assignment';
      case 'interactive': return 'touch-app';
      default: return 'menu-book';
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6200ee" />
        <Text style={styles.loadingText}>Loading topic details...</Text>
      </View>
    );
  }

  if (!topic) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={64} color="#E0E0E0" />
          <Text style={styles.errorTitle}>Topic Not Found</Text>
          <Text style={styles.errorText}>The requested topic could not be loaded.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadTopicDetails}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Course Details</Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.topicHeader}>
          <View style={styles.topicHeaderContent}>
            <Text style={styles.topicTitle}>{topic.title}</Text>
            <View style={styles.topicMeta}>
              <View style={[styles.difficultyBadge, { backgroundColor: getDifficultyColor(topic.difficulty) }]}>
                <Text style={styles.difficultyText}>{topic.difficulty}</Text>
              </View>
              <Text style={styles.categoryText}>{topic.category}</Text>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.durationText}>{formatDuration(topic.estimatedDuration)}</Text>
            </View>
            <Text style={styles.topicDescription}>{topic.description}</Text>
          </View>
        </View>

        {progress && (
          <View style={styles.progressSection}>
            <Text style={styles.sectionTitle}>Your Progress</Text>
            <View style={styles.progressCard}>
              <View style={styles.progressStats}>
                <View style={styles.progressStat}>
                  <Text style={styles.progressNumber}>{progress.completedModules}</Text>
                  <Text style={styles.progressLabel}>Completed</Text>
                </View>
                <View style={styles.progressStat}>
                  <Text style={styles.progressNumber}>{progress.totalModules}</Text>
                  <Text style={styles.progressLabel}>Total Modules</Text>
                </View>
                <View style={styles.progressStat}>
                  <Text style={styles.progressNumber}>{progress.progressPercentage}%</Text>
                  <Text style={styles.progressLabel}>Progress</Text>
                </View>
              </View>
              
              <ProgressBar 
                progress={progress.progressPercentage / 100} 
                color="#6200ee" 
                style={styles.overallProgressBar}
              />
              
              {progress.canTakeQuiz && (
                <TouchableOpacity style={styles.quizButton} onPress={handleStartQuiz}>
                  <MaterialIcons name="quiz" size={20} color="#fff" />
                  <Text style={styles.quizButtonText}>Take Final Quiz</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        <View style={styles.modulesSection}>
          <Text style={styles.sectionTitle}>Course Modules</Text>
          <Text style={styles.sectionSubtitle}>
            Complete modules in order to unlock the next one
          </Text>
          
          <View style={styles.modulesList}>
            {modules.map(renderModuleCard)}
          </View>
        </View>

        <View style={styles.topicStats}>
          <Text style={styles.sectionTitle}>Course Information</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <MaterialIcons name="people" size={24} color="#6200ee" />
              <Text style={styles.statNumber}>{topic.stats?.totalEnrollments || 0}</Text>
              <Text style={styles.statLabel}>Students</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="star" size={24} color="#FFC107" />
              <Text style={styles.statNumber}>
                {topic.stats?.averageRating?.toFixed(1) || 'N/A'}
              </Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="trending-up" size={24} color="#4CAF50" />
              <Text style={styles.statNumber}>{topic.stats?.completionRate || 0}%</Text>
              <Text style={styles.statLabel}>Completion</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#757575',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#757575',
    textAlign: 'center',
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#6200ee',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#6200ee',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  content: {
    flex: 1,
  },
  topicHeader: {
    backgroundColor: '#fff',
    padding: 20,
    marginBottom: 16,
  },
  topicTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 12,
  },
  topicMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  difficultyBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginRight: 12,
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#fff',
  },
  categoryText: {
    fontSize: 14,
    color: '#757575',
  },
  metaDot: {
    fontSize: 14,
    color: '#757575',
    marginHorizontal: 8,
  },
  durationText: {
    fontSize: 14,
    color: '#757575',
  },
  topicDescription: {
    fontSize: 16,
    color: '#666',
    lineHeight: 24,
  },
  progressSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#757575',
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  progressCard: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 12,
    elevation: 2,
  },
  progressStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  progressStat: {
    alignItems: 'center',
  },
  progressNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#6200ee',
    marginBottom: 4,
  },
  progressLabel: {
    fontSize: 12,
    color: '#757575',
  },
  overallProgressBar: {
    height: 8,
    borderRadius: 4,
    marginBottom: 20,
  },
  quizButton: {
    backgroundColor: '#6200ee',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
  },
  quizButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  modulesSection: {
    marginBottom: 16,
  },
  modulesList: {
    paddingHorizontal: 20,
  },
  moduleCard: {
    backgroundColor: '#fff',
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    elevation: 1,
  },
  lockedCard: {
    opacity: 0.6,
  },
  completedCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#4CAF50',
  },
  moduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  moduleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  moduleNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#6200ee',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  completedNumber: {
    backgroundColor: '#4CAF50',
  },
  moduleNumberText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: 'bold',
  },
  moduleInfo: {
    flex: 1,
  },
  moduleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 4,
  },
  lockedText: {
    color: '#BDBDBD',
  },
  moduleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moduleType: {
    fontSize: 12,
    color: '#757575',
    marginLeft: 4,
  },
  moduleDot: {
    fontSize: 12,
    color: '#757575',
    marginHorizontal: 8,
  },
  moduleDuration: {
    fontSize: 12,
    color: '#757575',
  },
  moduleRight: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressIndicator: {
    backgroundColor: '#E8EAF6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6200ee',
  },
  moduleProgressBar: {
    marginVertical: 8,
  },
  progressBar: {
    height: 4,
    borderRadius: 2,
  },
  moduleDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  topicStats: {
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    padding: 16,
    marginRight: 12,
    borderRadius: 12,
    elevation: 1,
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
    textAlign: 'center',
  },
});

export default TopicDetailsScreen;
