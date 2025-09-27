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

const InterviewFlowScreen = ({ route, navigation }) => {
  const { sessionId, stage: initialStage } = route.params;
  const [currentStage, setCurrentStage] = useState(initialStage || 'tech_check');
  const [loading, setLoading] = useState(false);
  const [stageContent, setStageContent] = useState(null);

  useEffect(() => {
    loadStageContent();
  }, [currentStage]);

  const loadStageContent = async () => {
    try {
      const content = getStageContent(currentStage);
      setStageContent(content);
    } catch (error) {
      console.error('Error loading stage content:', error);
    }
  };

  const handleNextStage = async () => {
    try {
      setLoading(true);
      
      if (currentStage === 'core_interview') {
        // Navigate to the actual interview questions
        navigation.navigate('InterviewQuestions', {
          sessionId,
          questionId: 1
        });
        return;
      }
      
      const response = await interviewService.proceedToNextStage(sessionId, currentStage);
      
      if (response.success) {
        const nextStage = getNextStage(currentStage);
        if (nextStage) {
          setCurrentStage(nextStage);
        }
      }
    } catch (error) {
      console.error('Error proceeding to next stage:', error);
      Alert.alert(
        'Error',
        error.response?.data?.message || 'Failed to proceed to next stage.'
      );
    } finally {
      setLoading(false);
    }
  };

  const getNextStage = (stage) => {
    const stageFlow = ['tech_check', 'warmup', 'core_interview', 'wrapup'];
    const currentIndex = stageFlow.indexOf(stage);
    return currentIndex < stageFlow.length - 1 ? stageFlow[currentIndex + 1] : null;
  };

  const getStageContent = (stage) => {
    switch (stage) {
      case 'tech_check':
        return {
          title: 'Technical Environment Check',
          emoji: '⚙️',
          description: 'Let\'s ensure your technical setup is working properly for the best interview experience.',
          checks: [
            { item: 'Internet Connection', status: 'checking', required: true, icon: 'wifi' },
            { item: 'Camera Access', status: 'checking', required: false, icon: 'videocam' },
            { item: 'Microphone Access', status: 'checking', required: false, icon: 'mic' },
            { item: 'Screen Sharing', status: 'checking', required: false, icon: 'screen-share' }
          ],
          instructions: [
            'We\'ll check your technical setup automatically',
            'Camera and microphone are optional for this interview',
            'Ensure you have a stable internet connection',
            'Close unnecessary applications to improve performance'
          ],
          buttonText: 'Continue to Warm-up'
        };

      case 'warmup':
        return {
          title: 'Warm-up Questions',
          emoji: '🤝',
          description: 'Let\'s start with some friendly questions to help you feel comfortable and get into the interview mindset.',
          warmupQuestions: [
            'Tell me about your experience with the technologies we\'ll be discussing today.',
            'What interests you most about working with these technologies?',
            'How do you typically approach learning new technical concepts?'
          ],
          instructions: [
            'These questions help us understand your background',
            'Take your time to think about your responses',
            'There are no right or wrong answers',
            'This is your chance to get comfortable with the format'
          ],
          buttonText: 'Start Technical Interview'
        };

      case 'core_interview':
        return {
          title: 'Ready for Technical Interview',
          emoji: '🚀',
          description: 'You\'re all set! The main technical interview is about to begin.',
          instructions: [
            'You\'ll be presented with technical questions one by one',
            'Each question has a time limit - use it wisely',
            'You can navigate between questions if needed',
            'Your answers are saved automatically'
          ],
          buttonText: 'Begin Interview Questions'
        };

      default:
        return {
          title: 'Interview Stage',
          emoji: '📝',
          description: 'Continue with your interview.',
          buttonText: 'Continue'
        };
    }
  };

  if (!stageContent) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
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
        <Text style={styles.headerTitle}>{interviewService.getStageTitle(currentStage)}</Text>
        <View style={styles.placeholder} />
      </View>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${getProgressPercentage(currentStage)}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          Step {getCurrentStepNumber(currentStage)} of 4
        </Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Stage Header */}
        <View style={styles.stageHeader}>
          <View style={styles.stageIcon}>
            <Text style={styles.stageEmoji}>{stageContent.emoji}</Text>
          </View>
          <Text style={styles.stageTitle}>{stageContent.title}</Text>
          <Text style={styles.stageDescription}>{stageContent.description}</Text>
        </View>

        {/* Tech Check Content */}
        {currentStage === 'tech_check' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>System Check</Text>
            <View style={styles.checksContainer}>
              {(stageContent.checks || []).map((check, index) => (
                <View key={index} style={styles.checkItem}>
                  <MaterialIcons name={check.icon} size={24} color="#4F46E5" />
                  <View style={styles.checkContent}>
                    <Text style={styles.checkTitle}>{check.item}</Text>
                    <Text style={[styles.checkStatus, check.required && styles.checkRequired]}>
                      {check.required ? 'Required' : 'Optional'}
                    </Text>
                  </View>
                  <MaterialIcons name="check-circle" size={20} color="#10B981" />
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Warmup Questions */}
        {currentStage === 'warmup' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Sample Questions</Text>
            <Text style={styles.sectionSubtitle}>
              Here are some examples of what we might discuss:
            </Text>
            <View style={styles.questionsContainer}>
              {(stageContent.warmupQuestions || []).map((question, index) => (
                <View key={index} style={styles.questionCard}>
                  <View style={styles.questionNumber}>
                    <Text style={styles.questionNumberText}>{index + 1}</Text>
                  </View>
                  <Text style={styles.questionText}>{question}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Core Interview Ready */}
        {currentStage === 'core_interview' && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>What to Expect</Text>
            <View style={styles.expectationsList}>
              <View style={styles.expectationItem}>
                <MaterialIcons name="timer" size={20} color="#F59E0B" />
                <Text style={styles.expectationText}>Timed questions with clear time limits</Text>
              </View>
              <View style={styles.expectationItem}>
                <MaterialIcons name="quiz" size={20} color="#4F46E5" />
                <Text style={styles.expectationText}>Mix of multiple choice and written questions</Text>
              </View>
              <View style={styles.expectationItem}>
                <MaterialIcons name="save" size={20} color="#10B981" />
                <Text style={styles.expectationText}>Automatic saving of your progress</Text>
              </View>
              <View style={styles.expectationItem}>
                <MaterialIcons name="psychology" size={20} color="#8B5CF6" />
                <Text style={styles.expectationText}>AI-powered evaluation and feedback</Text>
              </View>
            </View>
          </View>
        )}

        {/* Instructions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Instructions</Text>
          <View style={styles.instructionsList}>
            {(stageContent.instructions || []).map((instruction, index) => (
              <View key={index} style={styles.instructionItem}>
                <View style={styles.instructionBullet}>
                  <Text style={styles.instructionBulletText}>{index + 1}</Text>
                </View>
                <Text style={styles.instructionText}>{instruction}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Continue Button */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueButton, loading && styles.continueButtonDisabled]}
          onPress={handleNextStage}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.continueButtonText}>{stageContent.buttonText}</Text>
              <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const getCurrentStepNumber = (stage) => {
  const stages = ['tech_check', 'warmup', 'core_interview', 'wrapup'];
  return stages.indexOf(stage) + 1;
};

const getProgressPercentage = (stage) => {
  const stages = ['tech_check', 'warmup', 'core_interview', 'wrapup'];
  const currentIndex = stages.indexOf(stage);
  return ((currentIndex + 1) / stages.length) * 100;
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
  progressContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingBottom: 16,
    alignItems: 'center',
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4F46E5',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
  },
  scrollView: {
    flex: 1,
  },
  stageHeader: {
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
  stageIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#EEF2FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  stageEmoji: {
    fontSize: 36,
  },
  stageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 8,
  },
  stageDescription: {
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
  checksContainer: {
    gap: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  checkContent: {
    flex: 1,
    marginLeft: 12,
  },
  checkTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  checkStatus: {
    fontSize: 12,
    color: '#6B7280',
  },
  checkRequired: {
    color: '#EF4444',
    fontWeight: '500',
  },
  questionsContainer: {
    gap: 12,
  },
  questionCard: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#4F46E5',
  },
  questionNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  questionNumberText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  questionText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  expectationsList: {
    gap: 12,
  },
  expectationItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  expectationText: {
    fontSize: 14,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
  },
  instructionsList: {
    gap: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  instructionBullet: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#4F46E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  instructionBulletText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  instructionText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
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
  continueButton: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default InterviewFlowScreen;
