import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import interviewService from '../api/interviewService';
import authService from '../api/authService';

const InterviewSetupScreen = ({ navigation }) => {
  const [loading, setLoading] = useState(false);
  const [availableTopics, setAvailableTopics] = useState([]);
  const [selectedTopics, setSelectedTopics] = useState([]);
  const [difficulty, setDifficulty] = useState('medium');
  const [mode, setMode] = useState('mixed');
  const [timeLimit, setTimeLimit] = useState(45);
  const [loadingTopics, setLoadingTopics] = useState(true);

  useEffect(() => {
    loadAvailableTopics();
  }, []);

  const loadAvailableTopics = async () => {
    try {
      setLoadingTopics(true);
      const response = await interviewService.getAvailableTopics();
      setAvailableTopics(response.data.topics);
    } catch (error) {
      console.error('Error loading topics:', error);
      Alert.alert('Error', 'Failed to load available topics');
    } finally {
      setLoadingTopics(false);
    }
  };

  const toggleTopic = (topic) => {
    setSelectedTopics(prev => {
      if (prev.includes(topic)) {
        return prev.filter(t => t !== topic);
      } else {
        return [...prev, topic];
      }
    });
  };

  const handleCreateInterview = async () => {
    if (selectedTopics.length === 0) {
      Alert.alert('Error', 'Please select at least one topic');
      return;
    }

    if (selectedTopics.length > 5) {
      Alert.alert('Error', 'Please select maximum 5 topics for better focus');
      return;
    }

    try {
      setLoading(true);
      
      // Check if user is logged in and validate token
      const isLoggedIn = await authService.isLoggedIn();
      if (!isLoggedIn) {
        Alert.alert(
          'Authentication Required',
          'You need to log in to create an interview. Please log in and try again.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Go to Login', 
              onPress: () => navigation.navigate('Auth', { screen: 'Login' })
            }
          ]
        );
        return;
      }

      // Validate token with server
      const isValidToken = await authService.validateToken();
      if (!isValidToken) {
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please log in again to continue.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Go to Login', 
              onPress: () => navigation.navigate('Auth', { screen: 'Login' })
            }
          ]
        );
        return;
      }
      
      const preferences = {
        topics: selectedTopics,
        time_limit_minutes: timeLimit,
        mode,
        difficulty
      };

      console.log('Creating interview with preferences:', preferences);
      const response = await interviewService.createInterview(preferences);
      
      if (response.success) {
        navigation.navigate('InterviewWelcome', {
          sessionId: response.data.sessionId,
          interviewData: response.data.interview
        });
      }
    } catch (error) {
      console.error('Error creating interview:', error);
      
      let errorMessage = 'Failed to create interview. Please try again.';
      
      if (error.response?.status === 401) {
        errorMessage = 'Authentication failed. Please log in again.';
        Alert.alert(
          'Authentication Error',
          errorMessage,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Go to Login', 
              onPress: () => navigation.navigate('Auth', { screen: 'Login' })
            }
          ]
        );
      } else if (error.response?.status === 400) {
        errorMessage = error.response.data?.message || 'Invalid request. Please check your selections.';
        Alert.alert('Error', errorMessage);
      } else {
        errorMessage = error.response?.data?.message || errorMessage;
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const difficultyLevels = [
    { value: 'easy', label: 'Easy', color: '#10B981', description: 'Basic concepts' },
    { value: 'medium', label: 'Medium', color: '#F59E0B', description: 'Intermediate level' },
    { value: 'hard', label: 'Hard', color: '#EF4444', description: 'Advanced topics' }
  ];

  const modes = [
    { value: 'mcq', label: 'Multiple Choice', description: 'MCQ questions only', icon: 'quiz' },
    { value: 'written', label: 'Written', description: 'Text-based answers', icon: 'edit' },
    { value: 'mixed', label: 'Mixed', description: '60% MCQ + 40% Written', icon: 'shuffle' }
  ];

  const timeLimits = [
    { value: 30, label: '30 min', questions: '~12 questions' },
    { value: 45, label: '45 min', questions: '~18 questions' },
    { value: 60, label: '60 min', questions: '~24 questions' }
  ];

  if (loadingTopics) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading available topics...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Interview Setup</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Topics Selection */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Select Topics</Text>
          <Text style={styles.sectionSubtitle}>
            Choose 1-5 topics for your interview ({selectedTopics.length}/5)
          </Text>
          <View style={styles.topicsContainer}>
            {availableTopics.map((topic, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.topicChip,
                  selectedTopics.includes(topic) && styles.topicChipSelected
                ]}
                onPress={() => toggleTopic(topic)}
              >
                <Text style={[
                  styles.topicChipText,
                  selectedTopics.includes(topic) && styles.topicChipTextSelected
                ]}>
                  {topic}
                </Text>
                {selectedTopics.includes(topic) && (
                  <MaterialIcons name="check" size={16} color="#FFFFFF" style={styles.checkIcon} />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Difficulty Level */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Difficulty Level</Text>
          <View style={styles.optionsContainer}>
            {difficultyLevels.map((level) => (
              <TouchableOpacity
                key={level.value}
                style={[
                  styles.optionCard,
                  difficulty === level.value && { borderColor: level.color, borderWidth: 2 }
                ]}
                onPress={() => setDifficulty(level.value)}
              >
                <View style={[styles.difficultyIndicator, { backgroundColor: level.color }]} />
                <View style={styles.optionContent}>
                  <Text style={styles.optionLabel}>{level.label}</Text>
                  <Text style={styles.optionDescription}>{level.description}</Text>
                </View>
                {difficulty === level.value && (
                  <MaterialIcons name="radio-button-checked" size={20} color={level.color} />
                )}
                {difficulty !== level.value && (
                  <MaterialIcons name="radio-button-unchecked" size={20} color="#D1D5DB" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Question Mode */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Question Mode</Text>
          <View style={styles.optionsContainer}>
            {modes.map((modeOption) => (
              <TouchableOpacity
                key={modeOption.value}
                style={[
                  styles.optionCard,
                  mode === modeOption.value && styles.optionCardSelected
                ]}
                onPress={() => setMode(modeOption.value)}
              >
                <MaterialIcons 
                  name={modeOption.icon} 
                  size={24} 
                  color={mode === modeOption.value ? '#4F46E5' : '#6B7280'} 
                />
                <View style={styles.optionContent}>
                  <Text style={styles.optionLabel}>{modeOption.label}</Text>
                  <Text style={styles.optionDescription}>{modeOption.description}</Text>
                </View>
                {mode === modeOption.value && (
                  <MaterialIcons name="radio-button-checked" size={20} color="#4F46E5" />
                )}
                {mode !== modeOption.value && (
                  <MaterialIcons name="radio-button-unchecked" size={20} color="#D1D5DB" />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Time Limit */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Time Limit</Text>
          <View style={styles.timeLimitContainer}>
            {timeLimits.map((limit) => (
              <TouchableOpacity
                key={limit.value}
                style={[
                  styles.timeLimitCard,
                  timeLimit === limit.value && styles.timeLimitCardSelected
                ]}
                onPress={() => setTimeLimit(limit.value)}
              >
                <Text style={[
                  styles.timeLimitLabel,
                  timeLimit === limit.value && styles.timeLimitLabelSelected
                ]}>
                  {limit.label}
                </Text>
                <Text style={[
                  styles.timeLimitQuestions,
                  timeLimit === limit.value && styles.timeLimitQuestionsSelected
                ]}>
                  {limit.questions}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Summary Card */}
        <View style={styles.section}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Interview Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Topics:</Text>
              <Text style={styles.summaryValue}>
                {selectedTopics.length > 0 ? selectedTopics.join(', ') : 'None selected'}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Difficulty:</Text>
              <Text style={[styles.summaryValue, { color: interviewService.getDifficultyColor(difficulty) }]}>
                {difficulty.charAt(0).toUpperCase() + difficulty.slice(1)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Mode:</Text>
              <Text style={styles.summaryValue}>
                {interviewService.getModeDescription(mode)}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Duration:</Text>
              <Text style={styles.summaryValue}>{timeLimit} minutes</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Create Interview Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.createButton, loading && styles.createButtonDisabled]}
          onPress={handleCreateInterview}
          disabled={loading || selectedTopics.length === 0}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <MaterialIcons name="play-arrow" size={20} color="#FFFFFF" />
              <Text style={styles.createButtonText}>Create Interview</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  placeholder: {
    width: 32,
  },
  scrollView: {
    flex: 1,
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  topicsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topicChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  topicChipSelected: {
    backgroundColor: '#4F46E5',
  },
  topicChipText: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  topicChipTextSelected: {
    color: '#FFFFFF',
  },
  checkIcon: {
    marginLeft: 4,
  },
  optionsContainer: {
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionCardSelected: {
    borderColor: '#4F46E5',
    borderWidth: 2,
    backgroundColor: '#EEF2FF',
  },
  difficultyIndicator: {
    width: 4,
    height: 40,
    borderRadius: 2,
    marginRight: 12,
  },
  optionContent: {
    flex: 1,
    marginLeft: 12,
  },
  optionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  timeLimitContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  timeLimitCard: {
    flex: 1,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  timeLimitCardSelected: {
    borderColor: '#4F46E5',
    borderWidth: 2,
    backgroundColor: '#EEF2FF',
  },
  timeLimitLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  timeLimitLabelSelected: {
    color: '#4F46E5',
  },
  timeLimitQuestions: {
    fontSize: 12,
    color: '#6B7280',
  },
  timeLimitQuestionsSelected: {
    color: '#4F46E5',
  },
  summaryCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6B7280',
    flex: 1,
  },
  summaryValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 2,
    textAlign: 'right',
  },
  bottomSpace: {
    height: 100,
  },
  footer: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  createButton: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  createButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  createButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default InterviewSetupScreen;
