import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  TextInput,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import interviewService from '../api/interviewService';
import VoiceToTextInput from '../components/VoiceToTextInput';

const InterviewQuestionsScreen = ({ route, navigation }) => {
  const { sessionId, questionId: initialQuestionId } = route.params;
  const [currentQuestionId, setCurrentQuestionId] = useState(initialQuestionId || 1);
  const [questionData, setQuestionData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [writtenAnswer, setWrittenAnswer] = useState('');
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [questionTimeSpent, setQuestionTimeSpent] = useState(0);
  const [totalTimeRemaining, setTotalTimeRemaining] = useState(0);
  
  const timerRef = useRef(null);
  const questionStartTime = useRef(Date.now());
  const progressAnimation = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    loadQuestion();
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [currentQuestionId]);

  useEffect(() => {
    if (questionData && timeRemaining > 0) {
      startTimer();
    }
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [questionData, timeRemaining]);

  const loadQuestion = async () => {
    try {
      setLoading(true);
      questionStartTime.current = Date.now();
      
      const response = await interviewService.getQuestion(sessionId, currentQuestionId);
      
      if (response.success) {
        setQuestionData(response.data);
        setTimeRemaining(response.data.question.time_limit_sec);
        setTotalTimeRemaining(response.data.timeRemaining);
        setSelectedAnswer('');
        setWrittenAnswer('');
        setQuestionTimeSpent(0);
        
        // Reset progress animation
        progressAnimation.setValue(1);
      }
    } catch (error) {
      console.error('Error loading question:', error);
      if (error.response?.status === 400 && error.response?.data?.message?.includes('expired')) {
        Alert.alert(
          'Time Expired',
          'Your interview time has expired. Let\'s see your results.',
          [{ text: 'View Results', onPress: () => handleCompleteInterview() }]
        );
      } else {
        Alert.alert('Error', 'Failed to load question. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const startTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    timerRef.current = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleTimeUp();
          return 0;
        }
        
        // Update progress animation
        const progress = prev / questionData.question.time_limit_sec;
        Animated.timing(progressAnimation, {
          toValue: progress,
          duration: 100,
          useNativeDriver: false,
        }).start();
        
        return prev - 1;
      });
      
      setQuestionTimeSpent(prev => prev + 1);
      setTotalTimeRemaining(prev => Math.max(0, prev - 1));
    }, 1000);
  };

  const handleTimeUp = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    Alert.alert(
      'Time Up!',
      'Time is up for this question. Your current answer will be submitted.',
      [{ text: 'OK', onPress: () => handleSubmitAnswer(true) }]
    );
  };

  const handleSubmitAnswer = async (isTimeUp = false) => {
    try {
      setSubmitting(true);
      
      const answer = questionData.question.type === 'mcq' ? selectedAnswer : writtenAnswer;
      
      if (!answer.trim() && !isTimeUp) {
        Alert.alert('Error', 'Please provide an answer before submitting.');
        return;
      }

      const timeSpent = Math.floor((Date.now() - questionStartTime.current) / 1000);
      
      const response = await interviewService.submitAnswer(
        sessionId,
        currentQuestionId,
        answer,
        timeSpent
      );
      
      if (response.success) {
        // Show feedback for MCQ
        if (questionData.question.type === 'mcq' && !isTimeUp) {
          const isCorrect = response.data.isCorrect;
          Alert.alert(
            isCorrect ? 'Correct!' : 'Incorrect',
            isCorrect 
              ? `Great job! You scored ${response.data.score} points.`
              : `The correct answer was: ${questionData.question.correct_answer}`,
            [{ text: 'Continue', onPress: () => handleNextQuestion() }]
          );
        } else {
          handleNextQuestion();
        }
      }
    } catch (error) {
      console.error('Error submitting answer:', error);
      Alert.alert('Error', 'Failed to submit answer. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }

    if (currentQuestionId < questionData.totalQuestions) {
      setCurrentQuestionId(currentQuestionId + 1);
    } else {
      handleCompleteInterview();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionId > 1) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
      setCurrentQuestionId(currentQuestionId - 1);
    }
  };

  const handleCompleteInterview = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
    }
    
    navigation.navigate('InterviewResults', { sessionId });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getTimerColor = () => {
    if (timeRemaining <= 10) return '#EF4444';
    if (timeRemaining <= 30) return '#F59E0B';
    return '#10B981';
  };

  const handleVoiceTranscription = (transcribedText) => {
    // Append to existing written answer with proper formatting
    const currentText = writtenAnswer.trim();
    const separator = currentText ? '\n\n' : '';
    setWrittenAnswer(currentText + separator + transcribedText);
  };

  if (loading || !questionData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Loading question...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const question = questionData.question;

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Question {currentQuestionId}</Text>
        <TouchableOpacity 
          onPress={handleCompleteInterview} 
          style={styles.finishButton}
        >
          <Text style={styles.finishButtonText}>Finish</Text>
        </TouchableOpacity>
      </View>

      {/* Progress and Timer */}
      <View style={styles.progressContainer}>
        <View style={styles.progressInfo}>
          <Text style={styles.progressText}>
            {currentQuestionId} of {questionData.totalQuestions}
          </Text>
          <Text style={[styles.timerText, { color: getTimerColor() }]}>
            {formatTime(timeRemaining)}
          </Text>
        </View>
        
        <View style={styles.progressBarContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${(currentQuestionId / questionData.totalQuestions) * 100}%` }
              ]} 
            />
          </View>
          <Animated.View 
            style={[
              styles.timerBar,
              { 
                width: progressAnimation.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%']
                }),
                backgroundColor: getTimerColor()
              }
            ]} 
          />
        </View>

        {/* Total time remaining */}
        <Text style={styles.totalTimeText}>
          Total time remaining: {formatTime(totalTimeRemaining)}
        </Text>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Question Card */}
        <View style={styles.questionCard}>
          <View style={styles.questionHeader}>
            <View style={styles.topicBadge}>
              <Text style={styles.topicText}>{question.topic}</Text>
            </View>
            <View style={styles.typeBadge}>
              <MaterialIcons 
                name={question.type === 'mcq' ? 'quiz' : 'edit'} 
                size={12} 
                color="#FFFFFF" 
              />
              <Text style={styles.typeText}>
                {question.type === 'mcq' ? 'Multiple Choice' : 'Written'}
              </Text>
            </View>
          </View>
          
          <Text style={styles.questionText}>{question.question}</Text>
        </View>

        {/* MCQ Options */}
        {question.type === 'mcq' && (
          <View style={styles.optionsContainer}>
            {question.options.map((option, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.optionCard,
                  selectedAnswer === option && styles.optionCardSelected
                ]}
                onPress={() => setSelectedAnswer(option)}
              >
                <View style={[
                  styles.optionRadio,
                  selectedAnswer === option && styles.optionRadioSelected
                ]}>
                  {selectedAnswer === option && (
                    <MaterialIcons name="check" size={16} color="#FFFFFF" />
                  )}
                </View>
                <Text style={[
                  styles.optionText,
                  selectedAnswer === option && styles.optionTextSelected
                ]}>
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Written Answer */}
        {question.type === 'written' && (
          <View style={styles.answerContainer}>
            <Text style={styles.answerLabel}>Your Answer:</Text>
            {question.evaluation_criteria && (
              <View style={styles.criteriaContainer}>
                <Text style={styles.criteriaLabel}>Evaluation Criteria:</Text>
                {question.evaluation_criteria.map((criteria, index) => (
                  <Text key={index} style={styles.criteriaText}>• {criteria}</Text>
                ))}
              </View>
            )}
            <TextInput
              style={styles.answerInput}
              value={writtenAnswer}
              onChangeText={setWrittenAnswer}
              placeholder="Type your detailed answer here..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={8}
              textAlignVertical="top"
            />
            <Text style={styles.characterCount}>
              {writtenAnswer.length} characters
            </Text>
            
            {/* Voice-to-Text Input */}
            <VoiceToTextInput 
              onTranscriptionComplete={handleVoiceTranscription}
              isDisabled={timeRemaining <= 0 || submitting}
            />
          </View>
        )}

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Navigation Footer */}
      <View style={styles.footer}>
        <View style={styles.navigationButtons}>
          <TouchableOpacity
            style={[
              styles.navButton,
              currentQuestionId === 1 && styles.navButtonDisabled
            ]}
            onPress={handlePreviousQuestion}
            disabled={currentQuestionId === 1}
          >
            <MaterialIcons 
              name="arrow-back" 
              size={20} 
              color={currentQuestionId === 1 ? "#9CA3AF" : "#4F46E5"} 
            />
            <Text style={[
              styles.navButtonText,
              currentQuestionId === 1 && styles.navButtonTextDisabled
            ]}>
              Previous
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.submitButton,
              submitting && styles.submitButtonDisabled,
              (!selectedAnswer && !writtenAnswer) && styles.submitButtonDisabled
            ]}
            onPress={() => handleSubmitAnswer(false)}
            disabled={submitting || (!selectedAnswer && !writtenAnswer)}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitButtonText}>
                  {currentQuestionId === questionData.totalQuestions ? 'Finish' : 'Submit & Next'}
                </Text>
                <MaterialIcons name="arrow-forward" size={20} color="#FFFFFF" />
              </>
            )}
          </TouchableOpacity>
        </View>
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
  finishButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  finishButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#EF4444',
  },
  progressContainer: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  progressInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  timerText: {
    fontSize: 16,
    fontWeight: '700',
  },
  progressBarContainer: {
    marginBottom: 8,
  },
  progressBar: {
    width: '100%',
    height: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 2,
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#4F46E5',
    borderRadius: 2,
  },
  timerBar: {
    height: 3,
    borderRadius: 2,
  },
  totalTimeText: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  topicBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4F46E5',
  },
  topicText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#4F46E5',
  },
  typeBadge: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  typeText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    lineHeight: 26,
  },
  optionsContainer: {
    marginHorizontal: 20,
    gap: 12,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  optionCardSelected: {
    borderColor: '#4F46E5',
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
    borderColor: '#4F46E5',
    backgroundColor: '#4F46E5',
  },
  optionText: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    lineHeight: 22,
  },
  optionTextSelected: {
    color: '#1F2937',
    fontWeight: '500',
  },
  answerContainer: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    borderRadius: 16,
    padding: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  answerLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  criteriaContainer: {
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  criteriaLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 8,
  },
  criteriaText: {
    fontSize: 13,
    color: '#B45309',
    marginBottom: 4,
  },
  answerInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
    backgroundColor: '#FFFFFF',
    minHeight: 120,
  },
  characterCount: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
    marginTop: 8,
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
  navigationButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  navButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4F46E5',
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  navButtonDisabled: {
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
  },
  navButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F46E5',
  },
  navButtonTextDisabled: {
    color: '#9CA3AF',
  },
  submitButton: {
    flex: 2,
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default InterviewQuestionsScreen;
