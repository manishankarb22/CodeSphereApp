import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Animated,
  Dimensions,
  BackHandler,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, ProgressBar } from 'react-native-paper';
import elearningApi from '../api/elearningApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const QuizQuestionsScreen = ({ route, navigation }) => {
  const { topicId, attemptId, questions, timeLimit, topicTitle } = route.params;
  
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [markedForReview, setMarkedForReview] = useState(new Set());
  const [timeRemaining, setTimeRemaining] = useState(timeLimit ? timeLimit * 60 : null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReviewMode, setShowReviewMode] = useState(false);
  
  const slideAnim = useRef(new Animated.Value(0)).current;
  const timerInterval = useRef(null);

  useEffect(() => {
    // Initialize timer if there's a time limit
    if (timeRemaining !== null) {
      startTimer();
    }

    // Handle hardware back button
    const backHandler = BackHandler.addEventListener('hardwareBackPress', handleBackPress);

    // Slide in animation
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    return () => {
      backHandler.remove();
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }
    };
  }, []);

  const startTimer = () => {
    timerInterval.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(timerInterval.current);
          handleTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleTimeUp = () => {
    Alert.alert(
      'Time\'s Up!',
      'The time limit has been reached. Your quiz will be submitted automatically.',
      [{ text: 'OK', onPress: handleSubmitQuiz }]
    );
  };

  const handleBackPress = () => {
    Alert.alert(
      'Exit Quiz',
      'Are you sure you want to exit? Your progress will be saved.',
      [
        { text: 'Continue Quiz', style: 'cancel' },
        { text: 'Exit', onPress: () => navigation.goBack() }
      ]
    );
    return true;
  };

  const handleAnswerSelect = (questionIndex, optionIndex) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionIndex]: optionIndex
    }));

    // Auto-advance after short delay (optional)
    if (!showReviewMode && questionIndex < questions.length - 1) {
      setTimeout(() => {
        handleNextQuestion();
      }, 500);
    }
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      animateQuestionChange();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      animateQuestionChange();
    }
  };

  const handleQuestionNavigation = (index) => {
    setCurrentQuestionIndex(index);
    animateQuestionChange();
    setShowReviewMode(false);
  };

  const animateQuestionChange = () => {
    Animated.sequence([
      Animated.timing(slideAnim, {
        toValue: 0.8,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleMarkForReview = () => {
    const newMarkedForReview = new Set(markedForReview);
    if (newMarkedForReview.has(currentQuestionIndex)) {
      newMarkedForReview.delete(currentQuestionIndex);
    } else {
      newMarkedForReview.add(currentQuestionIndex);
    }
    setMarkedForReview(newMarkedForReview);
  };

  const handleReviewMode = () => {
    setShowReviewMode(!showReviewMode);
  };

  const handleSubmitQuiz = async () => {
    // Check if all questions are answered
    const unansweredQuestions = questions
      .map((_, index) => index)
      .filter(index => selectedAnswers[index] === undefined);

    if (unansweredQuestions.length > 0 && !showReviewMode) {
      Alert.alert(
        'Incomplete Quiz',
        `You have ${unansweredQuestions.length} unanswered question(s). Would you like to review them or submit anyway?`,
        [
          { text: 'Review', onPress: () => setShowReviewMode(true) },
          { text: 'Submit Anyway', onPress: () => submitQuizAnswers() }
        ]
      );
      return;
    }

    Alert.alert(
      'Submit Quiz',
      'Are you sure you want to submit your quiz? This cannot be undone.',
      [
        { text: 'Review More', style: 'cancel' },
        { text: 'Submit', onPress: submitQuizAnswers }
      ]
    );
  };

  const submitQuizAnswers = async () => {
    try {
      setIsSubmitting(true);

      // Stop the timer
      if (timerInterval.current) {
        clearInterval(timerInterval.current);
      }

      // Prepare answers in the format expected by the backend
      const answers = questions.map((question, index) => ({
        questionId: question._id,
        selectedOption: selectedAnswers[index] || 0, // Default to first option if not selected
        timeSpent: Math.floor(Math.random() * 30) + 10, // Mock time spent per question
      }));

      console.log('Submitting quiz answers:', {
        attemptId,
        answers: answers.length,
        topicId
      });

      const response = await elearningApi.submitQuizAnswers(attemptId, answers);

      console.log('Quiz submission response:', JSON.stringify(response, null, 2));
      console.log('Response success:', response.success);
      console.log('Response data:', JSON.stringify(response.data, null, 2));

      if (response.success) {
        // Navigate to results screen
        console.log('Navigating to QuizResults with data:', {
          topicId,
          attemptId,
          results: response.data,
          topicTitle
        });
        
        navigation.replace('QuizResults', {
          topicId,
          attemptId,
          results: response.data,
          topicTitle
        });
      } else {
        throw new Error(response.message || 'Failed to submit quiz');
      }
    } catch (error) {
      console.error('Error submitting quiz:', error);
      Alert.alert(
        'Submission Failed',
        'There was an error submitting your quiz. Please try again.',
        [
          { text: 'Retry', onPress: submitQuizAnswers },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    if (seconds === null) return '';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    return ((currentQuestionIndex + 1) / questions.length) * 100;
  };

  const getAnsweredCount = () => {
    return Object.keys(selectedAnswers).length;
  };

  const currentQuestion = questions[currentQuestionIndex];

  if (isSubmitting) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.submittingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.submittingText}>Submitting your quiz...</Text>
          <Text style={styles.submittingSubtext}>
            Please wait while we calculate your results
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (showReviewMode) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => setShowReviewMode(false)}>
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Review Answers</Text>
          {timeRemaining !== null && (
            <View style={styles.timerContainer}>
              <MaterialIcons name="timer" size={16} color="#FFFFFF" />
              <Text style={styles.timerText}>{formatTime(timeRemaining)}</Text>
            </View>
          )}
        </LinearGradient>

        <ScrollView style={styles.reviewContainer} showsVerticalScrollIndicator={false}>
          <View style={styles.reviewStats}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{getAnsweredCount()}</Text>
              <Text style={styles.statLabel}>Answered</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{questions.length - getAnsweredCount()}</Text>
              <Text style={styles.statLabel}>Remaining</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{markedForReview.size}</Text>
              <Text style={styles.statLabel}>Marked</Text>
            </View>
          </View>

          <View style={styles.questionGrid}>
            {questions.map((_, index) => {
              const isAnswered = selectedAnswers[index] !== undefined;
              const isMarked = markedForReview.has(index);
              const isCurrent = index === currentQuestionIndex;

              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.questionGridItem,
                    isAnswered && styles.questionAnswered,
                    isMarked && styles.questionMarked,
                    isCurrent && styles.questionCurrent,
                  ]}
                  onPress={() => handleQuestionNavigation(index)}
                >
                  <Text style={[
                    styles.questionGridText,
                    (isAnswered || isCurrent) && styles.questionGridTextLight
                  ]}>
                    {index + 1}
                  </Text>
                  {isMarked && (
                    <MaterialIcons
                      name="flag"
                      size={12}
                      color={isAnswered ? "#FFFFFF" : "#F59E0B"}
                      style={styles.flagIcon}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity style={styles.submitButton} onPress={handleSubmitQuiz}>
            <LinearGradient colors={['#10B981', '#059669']} style={styles.submitButtonGradient}>
              <MaterialIcons name="check-circle" size={24} color="#FFFFFF" />
              <Text style={styles.submitButtonText}>Submit Quiz</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBackPress}>
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Question {currentQuestionIndex + 1}</Text>
          <Text style={styles.headerSubtitle}>{topicTitle || 'Quiz'}</Text>
        </View>
        {timeRemaining !== null && (
          <View style={styles.timerContainer}>
            <MaterialIcons name="timer" size={16} color="#FFFFFF" />
            <Text style={styles.timerText}>{formatTime(timeRemaining)}</Text>
          </View>
        )}
      </LinearGradient>

      {/* Progress Bar */}
      <View style={styles.progressContainer}>
        <ProgressBar
          progress={getProgressPercentage() / 100}
          color="#10B981"
          style={styles.progressBar}
        />
        <Text style={styles.progressText}>
          {getAnsweredCount()} of {questions.length} answered
        </Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Question Card */}
        <Animated.View
          style={[
            styles.questionCard,
            {
              opacity: slideAnim,
              transform: [
                {
                  scale: slideAnim.interpolate({
                    inputRange: [0.8, 1],
                    outputRange: [0.95, 1],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        >
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.questionContent}>
            <View style={styles.questionHeader}>
              <View style={styles.questionNumber}>
                <Text style={styles.questionNumberText}>{currentQuestionIndex + 1}</Text>
              </View>
              <TouchableOpacity
                style={[
                  styles.markButton,
                  markedForReview.has(currentQuestionIndex) && styles.markButtonActive
                ]}
                onPress={handleMarkForReview}
              >
                <MaterialIcons
                  name="flag"
                  size={20}
                  color={markedForReview.has(currentQuestionIndex) ? "#FFFFFF" : "#F59E0B"}
                  style={{ opacity: markedForReview.has(currentQuestionIndex) ? 1 : 0.5 }}
                />
                <Text style={[
                  styles.markButtonText,
                  markedForReview.has(currentQuestionIndex) && styles.markButtonTextActive
                ]}>
                  {markedForReview.has(currentQuestionIndex) ? 'Marked' : 'Mark'}
                </Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.questionText}>{currentQuestion.question}</Text>

            {/* Options */}
            <View style={styles.optionsContainer}>
              {currentQuestion.options.map((option, optionIndex) => {
                const isSelected = selectedAnswers[currentQuestionIndex] === optionIndex;
                
                return (
                  <TouchableOpacity
                    key={optionIndex}
                    style={[styles.optionButton, isSelected && styles.optionSelected]}
                    onPress={() => handleAnswerSelect(currentQuestionIndex, optionIndex)}
                  >
                    <View style={[styles.optionRadio, isSelected && styles.optionRadioSelected]}>
                      {isSelected && <View style={styles.optionRadioInner} />}
                    </View>
                    <Text style={[styles.optionText, isSelected && styles.optionTextSelected]}>
                      {option}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Navigation Buttons */}
        <View style={styles.navigationContainer}>
          <TouchableOpacity
            style={[styles.navButton, currentQuestionIndex === 0 && styles.navButtonDisabled]}
            onPress={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
          >
            <MaterialIcons
              name="chevron-left"
              size={24}
              color={currentQuestionIndex === 0 ? "#9CA3AF" : "#6366F1"}
            />
            <Text style={[
              styles.navButtonText,
              currentQuestionIndex === 0 && styles.navButtonTextDisabled
            ]}>
              Previous
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.reviewButton} onPress={handleReviewMode}>
            <MaterialIcons name="list-alt" size={20} color="#6366F1" />
            <Text style={styles.reviewButtonText}>Review</Text>
          </TouchableOpacity>

          {currentQuestionIndex === questions.length - 1 ? (
            <TouchableOpacity style={styles.submitNavButton} onPress={handleSubmitQuiz}>
              <Text style={styles.submitNavButtonText}>Submit</Text>
              <MaterialIcons name="check" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity style={styles.navButton} onPress={handleNextQuestion}>
              <Text style={styles.navButtonText}>Next</Text>
              <MaterialIcons name="chevron-right" size={24} color="#6366F1" />
            </TouchableOpacity>
          )}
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
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#E0E7FF',
    opacity: 0.9,
  },
  timerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  timerText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 4,
  },
  progressContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
  },
  progressBar: {
    height: 6,
    borderRadius: 3,
    marginBottom: 8,
  },
  progressText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  content: {
    flex: 1,
  },
  questionCard: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  questionContent: {
    padding: 24,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  questionNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#6366F1',
    justifyContent: 'center',
    alignItems: 'center',
  },
  questionNumberText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  markButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  markButtonActive: {
    backgroundColor: '#F59E0B',
  },
  markButtonText: {
    color: '#F59E0B',
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  markButtonTextActive: {
    color: '#FFFFFF',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 26,
    marginBottom: 24,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  optionSelected: {
    borderColor: '#6366F1',
    backgroundColor: '#EEF2FF',
  },
  optionRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#D1D5DB',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optionRadioSelected: {
    borderColor: '#6366F1',
  },
  optionRadioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#6366F1',
  },
  optionText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
    lineHeight: 22,
  },
  optionTextSelected: {
    color: '#1E293B',
    fontWeight: '600',
  },
  navigationContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 12,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6366F1',
    backgroundColor: '#FFFFFF',
    flex: 1,
  },
  navButtonDisabled: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  navButtonText: {
    color: '#6366F1',
    fontSize: 16,
    fontWeight: '600',
  },
  navButtonTextDisabled: {
    color: '#9CA3AF',
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    gap: 4,
  },
  reviewButtonText: {
    color: '#6366F1',
    fontSize: 14,
    fontWeight: '600',
  },
  submitNavButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#10B981',
    flex: 1,
    justifyContent: 'center',
  },
  submitNavButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 4,
  },
  submittingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  submittingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
  },
  submittingSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
  reviewContainer: {
    flex: 1,
  },
  reviewStats: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1E293B',
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
  },
  questionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    gap: 12,
  },
  questionGridItem: {
    width: (SCREEN_WIDTH - 40 - 60) / 6, // 6 items per row with gaps
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  questionAnswered: {
    backgroundColor: '#10B981',
    borderColor: '#10B981',
  },
  questionMarked: {
    backgroundColor: '#F59E0B',
    borderColor: '#F59E0B',
  },
  questionCurrent: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  questionGridText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  questionGridTextLight: {
    color: '#FFFFFF',
  },
  flagIcon: {
    position: 'absolute',
    top: 2,
    right: 2,
  },
  submitButton: {
    margin: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  submitButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 24,
    gap: 8,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default QuizQuestionsScreen;
