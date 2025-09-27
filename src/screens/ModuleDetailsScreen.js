import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, ProgressBar } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import elearningApi from '../api/elearningApi';
import aiMentorService from '../api/aiMentorService';
import AIMentorChat from '../components/AIMentorChat';

const { width } = Dimensions.get('window');

const ModuleDetailsScreen = ({ route, navigation }) => {
  const { topicId, moduleId, module } = route.params;
  
  const [moduleData, setModuleData] = useState(module);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [completionStatus, setCompletionStatus] = useState({
    videosWatched: 0,
    documentsRead: 0,
    timeSpent: 0,
    isCompleted: false
  });
  const [aiMentorVisible, setAiMentorVisible] = useState(false);
  const [mentorId, setMentorId] = useState(null);

  useEffect(() => {
    loadModuleProgress();
    initializeAIMentor();
  }, []);

  const initializeAIMentor = async () => {
    try {
      console.log('Initializing AI Mentor for module:', { topicId, moduleId });
      const response = await aiMentorService.initializeMentor(topicId, moduleId);
      
      console.log('AI Mentor initialization response:', response);
      
      if (response.success && response.data) {
        // Ensure we have a valid mentorId before setting it
        if (response.data.mentorId) {
          console.log('AI Mentor initialized with ID:', response.data.mentorId);
          setMentorId(response.data.mentorId);
        } else {
          console.warn('AI Mentor initialized but no mentorId in response:', response.data);
          // Optionally set a default mentor ID or handle this case appropriately
        }
      } else {
        console.error('Failed to initialize AI Mentor:', response.error || 'Unknown error');
        // Optionally show an error message to the user
        Alert.alert(
          'AI Mentor Unavailable',
          'We couldn\'t initialize the AI Mentor at this time. Please try again later.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Exception initializing AI Mentor:', {
        error: error.message,
        stack: error.stack
      });
      console.error('Error initializing AI mentor:', error);
    }
  };

  const handleAIMentorPress = () => {
    setAiMentorVisible(true);
  };

  const handleFullMentorPress = () => {
    navigation.navigate('AIMentor', {
      topicId,
      moduleId,
      topicTitle: moduleData?.title || 'Topic',
      moduleTitle: moduleData?.title
    });
  };

  const loadModuleProgress = async () => {
    try {
      setLoading(true);
      const response = await elearningApi.getModuleProgress(topicId, moduleId);
      if (response.success) {
        setProgress(response.data.progress);
        setCompletionStatus(response.data.completionStatus || completionStatus);
      }
    } catch (error) {
      console.error('Error loading module progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadModuleProgress();
    setRefreshing(false);
  };

  const handleVideoPress = async (video) => {
    try {
      if (video.url) {
        await Linking.openURL(video.url);
        // Track video progress here if needed
        await elearningApi.updateVideoProgress(topicId, moduleId, video._id, { watched: true });
        setCompletionStatus(prev => ({
          ...prev,
          videosWatched: prev.videosWatched + 1
        }));
      }
    } catch (error) {
      console.error('Error opening video:', error);
      Alert.alert('Error', 'Could not open video. Please try again.');
    }
  };

  const handleResourcePress = async (resource) => {
    try {
      if (resource.url) {
        await Linking.openURL(resource.url);
        // Track resource access if needed
        await elearningApi.updateResourceProgress(topicId, moduleId, resource._id, { accessed: true });
      }
    } catch (error) {
      console.error('Error opening resource:', error);
      Alert.alert('Error', 'Could not open resource. Please try again.');
    }
  };

  const markModuleComplete = async () => {
    try {
      const response = await elearningApi.markModuleComplete(topicId, moduleId);
      if (response.success) {
        // Update local module data to reflect completion
        setModuleData(prev => ({
          ...prev,
          userProgress: {
            ...prev.userProgress,
            isCompleted: true,
            status: 'completed',
            completionPercentage: 100
          }
        }));
        
        Alert.alert(
          'Success', 
          response.data.topicCompleted ? 
            'Congratulations! Module completed and topic finished!' :
            'Module completed successfully! The next module is now unlocked.',
          [{ 
            text: 'Continue', 
            onPress: () => {
              // Navigate back to topic details which will refresh and show unlocked modules
              // Set a flag to force refresh when returning to TopicDetailsScreen
              navigation.navigate('TopicDetails', {
                topicId,
                refreshData: true, // This will trigger a refresh
                timestamp: Date.now() // Force re-render
              });
            }
          }]
        );
      }
    } catch (error) {
      console.error('Error marking module complete:', error);
      Alert.alert('Error', 'Could not mark module as complete. Please try again.');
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

  const renderVideo = (video, index) => (
    <TouchableOpacity
      key={video._id || index}
      style={styles.contentItem}
      onPress={() => handleVideoPress(video)}
    >
      <LinearGradient
        colors={['#FF6B6B', '#FF8E8E']}
        style={styles.contentIcon}
      >
        <MaterialIcons name="play-circle-outline" size={24} color="#FFFFFF" />
      </LinearGradient>
      <View style={styles.contentInfo}>
        <Text style={styles.contentTitle}>{video.title}</Text>
        <View style={styles.contentMeta}>
          <MaterialIcons name="schedule" size={14} color="#757575" />
          <Text style={styles.contentMetaText}>{formatDuration(video.duration / 60)}</Text>
          {video.isRequired && (
            <>
              <Text style={styles.metaDot}>•</Text>
              <Text style={[styles.contentMetaText, { color: '#FF6B6B' }]}>Required</Text>
            </>
          )}
        </View>
      </View>
      <MaterialIcons name="open-in-new" size={20} color="#757575" />
    </TouchableOpacity>
  );

  const renderResource = (resource, index) => (
    <TouchableOpacity
      key={resource._id || index}
      style={styles.contentItem}
      onPress={() => handleResourcePress(resource)}
    >
      <LinearGradient
        colors={['#4ECDC4', '#44A08D']}
        style={styles.contentIcon}
      >
        <MaterialIcons 
          name={resource.type === 'reference' ? 'link' : 'description'} 
          size={24} 
          color="#FFFFFF" 
        />
      </LinearGradient>
      <View style={styles.contentInfo}>
        <Text style={styles.contentTitle}>{resource.title}</Text>
        <View style={styles.contentMeta}>
          <Text style={styles.resourceType}>{resource.type}</Text>
        </View>
      </View>
      <MaterialIcons name="open-in-new" size={20} color="#757575" />
    </TouchableOpacity>
  );

  const renderKeyPoint = (point, index) => (
    <View key={index} style={styles.keyPointItem}>
      <View style={styles.keyPointBullet}>
        <Text style={styles.keyPointNumber}>{index + 1}</Text>
      </View>
      <Text style={styles.keyPointText}>{point}</Text>
    </View>
  );

  if (loading && !moduleData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#6366F1" />
        <Text style={styles.loadingText}>Loading module...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient
        colors={['#6366F1', '#8B5CF6']}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{moduleData?.title || 'Module Details'}</Text>
      </LinearGradient>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Module Info */}
        <LinearGradient
          colors={['#FFFFFF', '#F8FAFC']}
          style={styles.moduleInfo}
        >
          <View style={styles.moduleHeader}>
            <Text style={styles.moduleTitle}>{moduleData?.title}</Text>
            <View style={styles.moduleMeta}>
              <View style={styles.moduleTypeChip}>
                <Text style={styles.moduleTypeText}>
                  {moduleData?.type?.charAt(0).toUpperCase() + moduleData?.type?.slice(1)}
                </Text>
              </View>
              <Text style={styles.metaDot}>•</Text>
              <Text style={styles.durationText}>
                {formatDuration(moduleData?.estimatedDuration)}
              </Text>
            </View>
          </View>

          {moduleData?.description && (
            <Text style={styles.moduleDescription}>{moduleData.description}</Text>
          )}

          {progress && (
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Progress</Text>
                <Text style={styles.progressPercentage}>{progress.completionPercentage}%</Text>
              </View>
              <ProgressBar
                progress={progress.completionPercentage / 100}
                color="#6366F1"
                style={styles.progressBar}
              />
            </View>
          )}
        </LinearGradient>

        {/* Introduction */}
        {moduleData?.content?.introText && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Introduction</Text>
            <View style={styles.sectionContent}>
              <Text style={styles.introText}>{moduleData.content.introText}</Text>
            </View>
          </View>
        )}

        {/* Key Points */}
        {moduleData?.content?.keyPoints?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Key Learning Points</Text>
            <View style={styles.sectionContent}>
              {moduleData.content.keyPoints.map(renderKeyPoint)}
            </View>
          </View>
        )}

        {/* Videos */}
        {moduleData?.content?.videos?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Videos ({moduleData.content.videos.length})
            </Text>
            <View style={styles.sectionContent}>
              {moduleData.content.videos.map(renderVideo)}
            </View>
          </View>
        )}

        {/* Resources */}
        {moduleData?.content?.resources?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>
              Resources ({moduleData.content.resources.length})
            </Text>
            <View style={styles.sectionContent}>
              {moduleData.content.resources.map(renderResource)}
            </View>
          </View>
        )}

        {/* Prerequisites */}
        {moduleData?.content?.prerequisites?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Prerequisites</Text>
            <View style={styles.sectionContent}>
              {moduleData.content.prerequisites.map((prereq, index) => (
                <View key={index} style={styles.prerequisiteItem}>
                  <MaterialIcons name="check-circle" size={16} color="#10B981" />
                  <Text style={styles.prerequisiteText}>{prereq}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* AI Mentor Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🧠 AI Learning Mentor</Text>
          <LinearGradient
            colors={['#6366F1', '#8B5CF6', '#EC4899']}
            style={styles.aiMentorMainCard}
          >
            <View style={styles.aiMentorMainHeader}>
              <View style={styles.aiMentorMainIcon}>
                <MaterialIcons name="psychology" size={32} color="#FFFFFF" />
              </View>
              <View style={styles.aiMentorMainContent}>
                <Text style={styles.aiMentorMainTitle}>Your AI Learning Assistant</Text>
                <Text style={styles.aiMentorMainSubtitle}>
                  Get personalized help, explanations, and guidance for this module
                </Text>
              </View>
            </View>

            <View style={styles.aiMentorQuickActions}>
              <TouchableOpacity
                style={styles.aiMentorQuickAction}
                onPress={handleAIMentorPress}
              >
                <MaterialIcons name="chat" size={20} color="#FFFFFF" />
                <Text style={styles.aiMentorQuickActionText}>Quick Chat</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.aiMentorQuickAction}
                onPress={handleFullMentorPress}
              >
                <MaterialIcons name="dashboard" size={20} color="#FFFFFF" />
                <Text style={styles.aiMentorQuickActionText}>Full Dashboard</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.aiMentorFeatures}>
              <View style={styles.aiMentorFeature}>
                <MaterialIcons name="quiz" size={16} color="rgba(255,255,255,0.9)" />
                <Text style={styles.aiMentorFeatureText}>Generate Practice Quizzes</Text>
              </View>
              <View style={styles.aiMentorFeature}>
                <MaterialIcons name="lightbulb" size={16} color="rgba(255,255,255,0.9)" />
                <Text style={styles.aiMentorFeatureText}>Explain Complex Concepts</Text>
              </View>
              <View style={styles.aiMentorFeature}>
                <MaterialIcons name="schedule" size={16} color="rgba(255,255,255,0.9)" />
                <Text style={styles.aiMentorFeatureText}>Create Study Plans</Text>
              </View>
              <View style={styles.aiMentorFeature}>
                <MaterialIcons name="analytics" size={16} color="rgba(255,255,255,0.9)" />
                <Text style={styles.aiMentorFeatureText}>Track Your Progress</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Complete Module Button */}
        <View style={styles.completeSection}>
          <TouchableOpacity
            style={styles.completeButton}
            onPress={markModuleComplete}
          >
            <LinearGradient
              colors={['#10B981', '#059669']}
              style={styles.completeButtonGradient}
            >
              <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
              <Text style={styles.completeButtonText}>Mark as Complete</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* AI Mentor Chat Modal */}
      {mentorId && (
        <AIMentorChat
          visible={aiMentorVisible}
          onClose={() => setAiMentorVisible(false)}
          mentorId={mentorId}
          topicId={topicId}
          moduleId={moduleId}
          topicTitle={moduleData?.title || 'Topic'}
          moduleTitle={moduleData?.title}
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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#64748B',
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    marginRight: 16,
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  content: {
    flex: 1,
  },
  moduleInfo: {
    margin: 20,
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  moduleHeader: {
    marginBottom: 16,
  },
  moduleTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 8,
    lineHeight: 32,
  },
  moduleMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moduleTypeChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  moduleTypeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6366F1',
  },
  metaDot: {
    fontSize: 14,
    color: '#94A3B8',
    marginHorizontal: 8,
  },
  durationText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  moduleDescription: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 24,
    marginBottom: 20,
  },
  progressSection: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  progressPercentage: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366F1',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1E293B',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionContent: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  introText: {
    fontSize: 16,
    color: '#475569',
    lineHeight: 24,
  },
  keyPointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  keyPointBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    marginTop: 2,
  },
  keyPointNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  keyPointText: {
    fontSize: 15,
    color: '#374151',
    lineHeight: 22,
    flex: 1,
  },
  contentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  contentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  contentInfo: {
    flex: 1,
  },
  contentTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  contentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contentMetaText: {
    fontSize: 12,
    color: '#64748B',
    marginLeft: 4,
  },
  resourceType: {
    fontSize: 12,
    color: '#4ECDC4',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  prerequisiteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  prerequisiteText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 8,
  },
  aiMentorCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
  },
  aiMentorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiMentorIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  aiMentorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  aiMentorDescription: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 16,
  },
  suggestedQuestions: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    padding: 12,
    borderRadius: 8,
  },
  suggestedQuestionsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  suggestedQuestion: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 4,
  },
  aiMentorMainCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  aiMentorMainHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  aiMentorMainIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  aiMentorMainContent: {
    flex: 1,
  },
  aiMentorMainTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  aiMentorMainSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    lineHeight: 20,
  },
  aiMentorQuickActions: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12,
  },
  aiMentorQuickAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  aiMentorQuickActionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  aiMentorFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  aiMentorFeature: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '48%',
    marginBottom: 12,
  },
  aiMentorFeatureText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginLeft: 8,
    fontWeight: '500',
  },
  completeSection: {
    padding: 20,
    paddingBottom: 40,
  },
  completeButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  completeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
  },
  completeButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
  },
});

export default ModuleDetailsScreen;
