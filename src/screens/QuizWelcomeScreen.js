import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator } from 'react-native-paper';
import { LinearGradient } from 'expo-linear-gradient';
import elearningApi from '../api/elearningApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const QuizWelcomeScreen = ({ route, navigation }) => {
  const { topicId, topicTitle } = route.params;
  
  const [loading, setLoading] = useState(false);
  const [startingQuiz, setStartingQuiz] = useState(false);
  const [networkError, setNetworkError] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  
  const slideAnim = React.useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate entry
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  const handleNetworkRetry = () => {
    setNetworkError(false);
    // Simply reset the error state - let user try starting quiz again
  };



  const handleStartQuiz = async () => {
    if (!acceptedTerms) {
      Alert.alert(
        'Terms Required',
        'Please accept the quiz terms and conditions to continue.'
      );
      return;
    }

    try {
      setStartingQuiz(true);
      setNetworkError(false);
      console.log('🚀 Starting quiz for topic:', topicId);
      
      // Start a new quiz attempt
      const attemptResponse = await elearningApi.startQuizAttempt(topicId, {
        deviceInfo: {
          platform: 'mobile',
          os: 'android',
          version: '1.0.0'
        }
      });
      
      console.log('✅ Quiz attempt started:', attemptResponse.message);
      
      if (attemptResponse.success && attemptResponse.data) {
        // Handle both new attempts and resumed attempts
        const isExisting = attemptResponse.data.isExisting;
        const attemptData = isExisting ? attemptResponse.data.attempt : attemptResponse.data;
        const attemptId = attemptData.attemptId || attemptData._id;
        
        // Format questions from the attempt data
        let questions = [];
        if (isExisting && attemptData.questions) {
          // For resumed attempts, format the questions from the attempt object
          questions = attemptData.questions.map(q => ({
            _id: q.questionId,
            questionId: q.questionId,
            question: q.question,
            type: 'single_choice',
            options: q.options.map(opt => 
              typeof opt === 'string' ? opt : (opt.text || opt)
            ),
            points: q.points || 1
          }));
        } else {
          // For new attempts, use the formatted questions directly
          questions = attemptResponse.data.questions || [];
        }
        
        console.log('📱 Navigating to QuizQuestions with:', {
          attemptId,
          questionsCount: questions.length,
          isExisting
        });
        
        // Navigate directly to the quiz questions screen
        navigation.navigate('QuizQuestions', {
          topicId,
          attemptId,
          questions,
          timeLimit: attemptData.timeLimit || 45,
          topicTitle: topicTitle || 'Quiz'
        });
      } else {
        throw new Error(attemptResponse.message || 'Failed to start quiz attempt');
      }
    } catch (error) {
      console.error('❌ Error starting quiz:', {
        message: error.message,
        status: error.response?.status,
        isNetworkError: error.message === 'Network Error' || !error.response
      });
      
      // Handle different types of errors properly
      if (error.message === 'Network Error' || !error.response) {
        // True network error - no response from server
        setNetworkError(true);
      } else if (error.response?.status === 403) {
        // Maximum attempts reached or permission denied
        const errorData = error.response.data;
        const message = errorData?.message || 'Access denied';
        
        Alert.alert(
          'Quiz Attempts Completed',
          'You have completed your allowed quiz attempts for this topic. Contact support if you need assistance.',
          [{ text: 'OK' }]
        );
      } else {
        // Other API errors
        const message = error.response?.data?.message || 'Failed to start quiz';
        Alert.alert(
          'Failed to Start Quiz',
          message,
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Retry',
              onPress: handleStartQuiz
            }
          ]
        );
      }
    } finally {
      setStartingQuiz(false);
    }
  };


  // Show network error screen
  if (networkError) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quiz Instructions</Text>
        </LinearGradient>

        <View style={styles.errorContainer}>
          <MaterialIcons name="wifi-off" size={64} color="#DC2626" />
          <Text style={styles.errorTitle}>Network Connection Issue</Text>
          <Text style={styles.errorText}>
            Unable to connect to the server. Please check your internet connection and try again.
          </Text>
          <TouchableOpacity style={styles.retryButton} onPress={handleNetworkRetry}>
            <LinearGradient colors={['#6366F1', '#4F46E5']} style={styles.retryButtonGradient}>
              <MaterialIcons name="refresh" size={20} color="#FFFFFF" />
              <Text style={styles.retryButtonText}>Try Again</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }


  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Quiz Instructions</Text>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Welcome Section */}
        <Animated.View
          style={[
            styles.welcomeSection,
            {
              opacity: slideAnim,
              transform: [
                {
                  translateY: slideAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [50, 0],
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.welcomeCard}>
            <MaterialIcons name="quiz" size={32} color="#6366F1" />
            <Text style={styles.welcomeTitle}>Ready to Test Your Knowledge?</Text>
            <Text style={styles.welcomeText}>
              You've completed all modules for "{topicTitle}". Now it's time to take the quiz and earn your certificate!
            </Text>
            
            <View style={styles.quizStats}>
              <View style={styles.statItem}>
                <MaterialIcons name="help-outline" size={20} color="#6366F1" />
                <Text style={styles.statText}>AI-Generated Questions</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialIcons name="timer" size={20} color="#F59E0B" />
                <Text style={styles.statText}>45 Minutes</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialIcons name="stars" size={20} color="#059669" />
                <Text style={styles.statText}>70% to Pass</Text>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Instructions List */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.sectionTitle}>Quiz Instructions</Text>
          
          {[
            {
              icon: 'quiz',
              color: '#6366F1',
              title: 'AI-Powered Questions',
              description: 'Questions will be generated specifically for this topic using advanced AI.',
              details: [
                'Questions are created based on the modules you completed',
                'Each quiz has multiple-choice questions with 4 options',
                'Questions test your understanding of key concepts'
              ]
            },
            {
              icon: 'timer',
              color: '#F59E0B',
              title: 'Time Management',
              description: 'You have 45 minutes to complete the quiz.',
              details: [
                'A timer will be visible during the quiz',
                'You can navigate between questions freely',
                'Your progress is automatically saved'
              ]
            },
            {
              icon: 'school',
              color: '#059669',
              title: 'Passing Requirements',
              description: 'You need 70% or higher to pass and earn your certificate.',
              details: [
                'Your score will be calculated immediately after submission',
                'Passing the quiz unlocks your completion certificate',
                'You can retake the quiz if you don\'t pass the first time'
              ]
            },
            {
              icon: 'card-membership',
              color: '#DC2626',
              title: 'Certificate Generation',
              description: 'Earn your certificate upon successful completion.',
              details: [
                'Certificate is generated automatically upon passing',
                'Download your certificate immediately after completion',
                'Certificate can be shared on professional networks'
              ]
            }
          ].map((item, index) => (
            <Animated.View
              key={index}
              style={[
                styles.instructionCard,
                {
                  opacity: slideAnim,
                  transform: [
                    {
                      translateX: slideAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: [index % 2 === 0 ? -50 : 50, 0],
                      }),
                    },
                  ],
                },
              ]}
            >
              <LinearGradient colors={['#FFFFFF', '#FBFCFD']} style={styles.instructionContent}>
                <View style={styles.instructionHeader}>
                  <View style={[styles.iconContainer, { backgroundColor: `${item.color}20` }]}>
                    <MaterialIcons name={item.icon} size={24} color={item.color} />
                  </View>
                  <View style={styles.titleContainer}>
                    <Text style={styles.instructionTitle}>{item.title}</Text>
                    <Text style={styles.instructionDescription}>{item.description}</Text>
                  </View>
                </View>

                <View style={styles.detailsContainer}>
                  {item.details.map((detail, detailIndex) => (
                    <View key={detailIndex} style={styles.detailRow}>
                      <View style={[styles.bullet, { backgroundColor: item.color }]} />
                      <Text style={styles.detailText}>{detail}</Text>
                    </View>
                  ))}
                </View>
              </LinearGradient>
            </Animated.View>
          ))}
        </View>

        {/* Important Notes */}
        <View style={styles.notesSection}>
          <Text style={styles.notesTitle}>Important Notes</Text>
          
          <LinearGradient colors={['#FEF3C7', '#FDE68A']} style={styles.notesCard}>
            <MaterialIcons name="warning" size={20} color="#F59E0B" />
            <View style={styles.notesContent}>
              <Text style={styles.noteText}>
                • Ensure you have a stable internet connection
              </Text>
              <Text style={styles.noteText}>
                • Questions are generated using AI based on your completed modules
              </Text>
              <Text style={styles.noteText}>
                • Your progress is automatically saved as you answer
              </Text>
              <Text style={styles.noteText}>
                • You can retake the quiz if needed
              </Text>
            </View>
          </LinearGradient>
        </View>

        {/* Terms and Conditions */}
        <View style={styles.termsSection}>
          <TouchableOpacity
            style={styles.termsCheckbox}
            onPress={() => setAcceptedTerms(!acceptedTerms)}
          >
            <View style={[styles.checkbox, acceptedTerms && styles.checkboxChecked]}>
              {acceptedTerms && (
                <MaterialIcons name="check" size={16} color="#FFFFFF" />
              )}
            </View>
            <Text style={styles.termsText}>
              I have read and understand the quiz instructions. I am ready to begin the quiz and will complete it honestly to the best of my ability.
            </Text>
          </TouchableOpacity>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={[styles.startButton, !acceptedTerms && styles.startButtonDisabled]}
            onPress={handleStartQuiz}
            disabled={startingQuiz || !acceptedTerms}
          >
            <LinearGradient
              colors={
                acceptedTerms && !startingQuiz
                  ? ['#10B981', '#059669']
                  : ['#9CA3AF', '#6B7280']
              }
              style={styles.startButtonGradient}
            >
              {startingQuiz ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
              )}
              <Text style={styles.startButtonText}>
                {startingQuiz ? 'Generating AI Questions...' : 'Start Quiz'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.backToModulesButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.backToModulesText}>Back to Topic</Text>
          </TouchableOpacity>
        </View>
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
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  retryButton: {
    backgroundColor: '#6366F1',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  welcomeCard: {
    margin: 20,
    padding: 32,
    borderRadius: 20,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  iconContainer: {
    marginBottom: 16,
  },
  quizIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  welcomeTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 8,
  },
  welcomeSubtitle: {
    fontSize: 16,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 24,
  },
  infoSection: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  infoCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 16,
    color: '#374151',
    marginLeft: 12,
    flex: 1,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
  },
  successSection: {
    marginBottom: 24,
  },
  successCard: {
    marginHorizontal: 20,
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#065F46',
    marginTop: 8,
    marginBottom: 4,
  },
  successText: {
    fontSize: 14,
    color: '#047857',
    textAlign: 'center',
    marginBottom: 16,
  },
  viewResultsButton: {
    backgroundColor: '#10B981',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  viewResultsText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  instructionsSection: {
    marginBottom: 24,
  },
  instructionsCard: {
    marginHorizontal: 20,
    padding: 20,
    borderRadius: 16,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionNumber: {
    width: 24,
    height: 24,
    backgroundColor: '#F59E0B',
    color: '#FFFFFF',
    textAlign: 'center',
    lineHeight: 24,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '700',
    marginRight: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#92400E',
    flex: 1,
  },
  actionSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  startButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 12,
  },
  disclaimerText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  // New styles for redesigned UI
  welcomeSection: {
    margin: 20,
  },
  welcomeText: {
    fontSize: 14,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  quizStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#374151',
    marginTop: 4,
    textAlign: 'center',
  },
  instructionsContainer: {
    paddingHorizontal: 20,
  },
  instructionCard: {
    marginBottom: 16,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  instructionContent: {
    padding: 20,
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  titleContainer: {
    flex: 1,
  },
  instructionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  instructionDescription: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  detailsContainer: {
    paddingLeft: 12,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 8,
    marginRight: 12,
  },
  detailText: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
    flex: 1,
  },
  notesSection: {
    margin: 20,
  },
  notesTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  notesCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
  },
  notesContent: {
    marginLeft: 12,
    flex: 1,
  },
  noteText: {
    fontSize: 13,
    color: '#92400E',
    lineHeight: 18,
    marginBottom: 6,
  },
  termsSection: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  termsCheckbox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    borderRadius: 4,
    marginRight: 12,
    marginTop: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  termsText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    flex: 1,
  },
  startButtonDisabled: {
    shadowOpacity: 0,
    elevation: 0,
  },
  backToModulesButton: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  backToModulesText: {
    fontSize: 16,
    color: '#6366F1',
    fontWeight: '600',
  },
  retryButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
});

export default QuizWelcomeScreen;
