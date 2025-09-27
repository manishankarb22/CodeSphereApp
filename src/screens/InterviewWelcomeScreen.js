import React, { useState } from 'react';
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

const InterviewWelcomeScreen = ({ route, navigation }) => {
  const { sessionId, interviewData } = route.params;
  const [loading, setLoading] = useState(false);

  const handleStartInterview = async () => {
    try {
      setLoading(true);
      const response = await interviewService.startInterview(sessionId);
      
      if (response.success) {
        navigation.navigate('InterviewFlow', {
          sessionId,
          stage: 'tech_check'
        });
      }
    } catch (error) {
      console.error('Error starting interview:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to start interview. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const instructions = [
    'Read each question carefully before answering',
    'Manage your time wisely - you can see the time limit for each question',
    'For multiple choice questions, select the best answer',
    'For written questions, provide detailed explanations',
    'You can navigate between questions, but the timer continues',
    'Your progress is automatically saved'
  ];

  const tips = [
    'Stay calm and focused throughout the interview',
    'If you\'re unsure about a question, make your best educated guess',
    'For coding questions, think about edge cases',
    'Explain your thought process clearly for written answers'
  ];

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Interview</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Welcome Card */}
        <View style={styles.welcomeCard}>
          <View style={styles.welcomeIcon}>
            <Text style={styles.welcomeEmoji}>🎤</Text>
          </View>
          <Text style={styles.welcomeTitle}>Welcome to Your AI Interview!</Text>
          <Text style={styles.welcomeSubtitle}>
            You're about to start a comprehensive technical interview powered by AI. 
            Take your time to read through the instructions below.
          </Text>
        </View>

        {/* Interview Details */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interview Details</Text>
          <View style={styles.detailsGrid}>
            <View style={styles.detailCard}>
              <MaterialIcons name="schedule" size={24} color="#4F46E5" />
              <Text style={styles.detailLabel}>Duration</Text>
              <Text style={styles.detailValue}>{interviewData.time_limit_minutes} minutes</Text>
            </View>
            <View style={styles.detailCard}>
              <MaterialIcons name="quiz" size={24} color="#10B981" />
              <Text style={styles.detailLabel}>Questions</Text>
              <Text style={styles.detailValue}>{interviewData.questions?.length || 0} total</Text>
            </View>
            <View style={styles.detailCard}>
              <MaterialIcons name="trending-up" size={24} color="#F59E0B" />
              <Text style={styles.detailLabel}>Difficulty</Text>
              <Text style={[styles.detailValue, { color: interviewService.getDifficultyColor(interviewData.difficulty || 'medium') }]}>
                {interviewData.difficulty ? interviewData.difficulty.charAt(0).toUpperCase() + interviewData.difficulty.slice(1) : 'Medium'}
              </Text>
            </View>
            <View style={styles.detailCard}>
              <MaterialIcons name="psychology" size={24} color="#8B5CF6" />
              <Text style={styles.detailLabel}>Mode</Text>
              <Text style={styles.detailValue}>
                {interviewService.getModeDescription(interviewData.mode)}
              </Text>
            </View>
          </View>
        </View>

        {/* Topics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interview Topics</Text>
          <View style={styles.topicsContainer}>
            {(interviewData.topics || []).map((topic, index) => (
              <View key={index} style={styles.topicChip}>
                <Text style={styles.topicText}>{topic}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <Text style={styles.sectionSubtitle}>
            Please read these instructions carefully before starting
          </Text>
          <View style={styles.instructionsList}>
            {instructions.map((instruction, index) => (
              <View key={index} style={styles.instructionItem}>
                <View style={styles.instructionBullet}>
                  <Text style={styles.instructionBulletText}>{index + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Tips */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pro Tips</Text>
          <View style={styles.tipsList}>
            {tips.map((tip, index) => (
              <View key={index} style={styles.tipItem}>
                <MaterialIcons name="lightbulb" size={16} color="#F59E0B" />
                <Text style={styles.tipText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Interview Flow */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Interview Flow</Text>
          <View style={styles.flowContainer}>
            <View style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: '#EEF2FF' }]}>
                <MaterialIcons name="waving-hand" size={20} color="#4F46E5" />
              </View>
              <Text style={styles.flowTitle}>Welcome</Text>
              <Text style={styles.flowDescription}>Interview overview and setup</Text>
            </View>
            <MaterialIcons name="arrow-right" size={16} color="#D1D5DB" />
            <View style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: '#F0F9FF' }]}>
                <MaterialIcons name="settings" size={20} color="#0EA5E9" />
              </View>
              <Text style={styles.flowTitle}>Tech Check</Text>
              <Text style={styles.flowDescription}>Environment verification</Text>
            </View>
            <MaterialIcons name="arrow-right" size={16} color="#D1D5DB" />
            <View style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: '#ECFDF5' }]}>
                <MaterialIcons name="sports-handball" size={20} color="#10B981" />
              </View>
              <Text style={styles.flowTitle}>Warm-up</Text>
              <Text style={styles.flowDescription}>Get comfortable questions</Text>
            </View>
            <MaterialIcons name="arrow-right" size={16} color="#D1D5DB" />
            <View style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: '#FEF3C7' }]}>
                <MaterialIcons name="quiz" size={20} color="#F59E0B" />
              </View>
              <Text style={styles.flowTitle}>Interview</Text>
              <Text style={styles.flowDescription}>Main technical questions</Text>
            </View>
            <MaterialIcons name="arrow-right" size={16} color="#D1D5DB" />
            <View style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: '#FDF2F8' }]}>
                <MaterialIcons name="celebration" size={20} color="#EC4899" />
              </View>
              <Text style={styles.flowTitle}>Results</Text>
              <Text style={styles.flowDescription}>Performance summary</Text>
            </View>
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Start Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.startButton, loading && styles.startButtonDisabled]}
          onPress={handleStartInterview}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <MaterialIcons name="play-arrow" size={20} color="#FFFFFF" />
              <Text style={styles.startButtonText}>Start Interview</Text>
            </>
          )}
        </TouchableOpacity>
        <Text style={styles.footerText}>
          Once started, the timer will begin. Make sure you're ready!
        </Text>
      </View>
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
  welcomeCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  welcomeIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  welcomeEmoji: {
    fontSize: 36,
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  section: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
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
  detailsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  detailCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
  },
  topicsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  topicChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4F46E5',
  },
  topicText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4F46E5',
  },
  instructionsList: {
    gap: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  instructionBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionBulletText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  tipsList: {
    gap: 12,
  },
  tipItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  tipText: {
    flex: 1,
    fontSize: 14,
    color: '#92400E',
    marginLeft: 8,
    lineHeight: 20,
  },
  flowContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
  },
  flowItem: {
    alignItems: 'center',
    flex: 1,
    minWidth: 60,
  },
  flowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  flowTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  flowDescription: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
  },
  bottomSpace: {
    height: 120,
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
  startButton: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 8,
  },
  startButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  startButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  footerText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
});

export default InterviewWelcomeScreen;
