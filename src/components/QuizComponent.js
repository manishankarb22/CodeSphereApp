import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Dimensions,
  Alert,
  Modal,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

const QuizComponent = ({ 
  quiz, 
  onQuizComplete, 
  onQuizClose, 
  style 
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [showExplanation, setShowExplanation] = useState(false);
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const scoreAnim = useRef(new Animated.Value(0)).current;
  
  // Timer ref
  const timerRef = useRef(null);

  useEffect(() => {
    if (quiz) {
      animateIn();
      if (quizStarted) {
        startTimer();
      }
    }
    
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [quiz, quizStarted]);

  useEffect(() => {
    // Update progress animation
    const progress = (currentQuestionIndex + 1) / quiz?.questions?.length || 0;
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [currentQuestionIndex]);

  const animateIn = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const startTimer = () => {
    timerRef.current = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartQuiz = () => {
    setQuizStarted(true);
  };

  const handleAnswerSelect = (questionId, answerId) => {
    setSelectedAnswers(prev => ({
      ...prev,
      [questionId]: answerId
    }));
  };

  const handleNextQuestion = () => {
    const currentQuestion = quiz.questions[currentQuestionIndex];
    const selectedAnswer = selectedAnswers[currentQuestion.id];
    
    if (!selectedAnswer) {
      Alert.alert('Please select an answer', 'You need to choose an option before proceeding.');
      return;
    }

    if (currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setShowExplanation(false);
    } else {
      completeQuiz();
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setShowExplanation(false);
    }
  };

  const completeQuiz = () => {
    stopTimer();
    
    // Calculate score
    let correctAnswers = 0;
    quiz.questions.forEach(question => {
      if (selectedAnswers[question.id] === question.correctAnswer) {
        correctAnswers++;
      }
    });
    
    const finalScore = Math.round((correctAnswers / quiz.questions.length) * 100);
    setScore(finalScore);
    setQuizCompleted(true);
    
    // Animate score
    Animated.timing(scoreAnim, {
      toValue: finalScore,
      duration: 1000,
      useNativeDriver: false,
    }).start();
    
    // Show results after a brief delay
    setTimeout(() => {
      setShowResults(true);
      if (onQuizComplete) {
        onQuizComplete({
          score: finalScore,
          correctAnswers,
          totalQuestions: quiz.questions.length,
          timeElapsed,
          answers: selectedAnswers
        });
      }
    }, 500);
  };

  const handleShowExplanation = () => {
    setShowExplanation(true);
  };

  const getDifficultyColor = (difficulty) => {
    const colors = {
      easy: ['#10B981', '#059669'],
      intermediate: ['#F59E0B', '#D97706'],
      hard: ['#EF4444', '#DC2626']
    };
    return colors[difficulty] || colors.intermediate;
  };

  const getScoreColor = (score) => {
    if (score >= 80) return ['#10B981', '#059669']; // Green
    if (score >= 60) return ['#F59E0B', '#D97706']; // Yellow
    return ['#EF4444', '#DC2626']; // Red
  };

  if (!quiz) return null;

  const currentQuestion = quiz.questions?.[currentQuestionIndex];
  const selectedAnswer = selectedAnswers[currentQuestion?.id];
  const isCorrect = selectedAnswer === currentQuestion?.correctAnswer;

  return (
    <Animated.View 
      style={[
        styles.container, 
        style,
        {
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }]
        }
      ]}
    >
      {/* Quiz Header */}
      <LinearGradient
        colors={getDifficultyColor(quiz.difficulty)}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <MaterialIcons name="quiz" size={24} color="#FFFFFF" />
            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle}>{quiz.title}</Text>
              <Text style={styles.headerSubtitle}>
                {quiz.difficulty} • {quiz.totalQuestions} questions
              </Text>
            </View>
          </View>
          
          {quizStarted && (
            <View style={styles.headerRight}>
              <Text style={styles.timer}>{formatTime(timeElapsed)}</Text>
            </View>
          )}
        </View>
        
        {quizStarted && !quizCompleted && (
          <View style={styles.progressContainer}>
            <View style={styles.progressBar}>
              <Animated.View 
                style={[
                  styles.progressFill,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%'],
                    }),
                  }
                ]} 
              />
            </View>
            <Text style={styles.progressText}>
              Question {currentQuestionIndex + 1} of {quiz.questions.length}
            </Text>
          </View>
        )}
      </LinearGradient>

      {/* Quiz Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {!quizStarted ? (
          // Quiz Introduction
          <View style={styles.introContainer}>
            <MaterialIcons name="quiz" size={64} color="#6366F1" />
            <Text style={styles.introTitle}>Ready to Test Your Knowledge?</Text>
            <Text style={styles.introDescription}>
              This quiz contains {quiz.totalQuestions} multiple choice questions.
              Estimated time: {quiz.estimatedTime} minutes.
            </Text>
            
            <View style={styles.conceptsContainer}>
              <Text style={styles.conceptsTitle}>Topics Covered:</Text>
              {quiz.concepts?.map((concept, index) => (
                <View key={index} style={styles.conceptChip}>
                  <Text style={styles.conceptText}>{concept}</Text>
                </View>
              ))}
            </View>
            
            <TouchableOpacity
              style={styles.startButton}
              onPress={handleStartQuiz}
            >
              <LinearGradient
                colors={['#6366F1', '#8B5CF6']}
                style={styles.startButtonGradient}
              >
                <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
                <Text style={styles.startButtonText}>Start Quiz</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        ) : showResults ? (
          // Quiz Results
          <View style={styles.resultsContainer}>
            <View style={styles.scoreCircle}>
              <LinearGradient
                colors={getScoreColor(score)}
                style={styles.scoreGradient}
              >
                <Animated.Text style={[styles.scoreText, {
                  // Animate score counting up
                  // This would need a custom implementation for the counting effect
                }]}>
                  {score}%
                </Animated.Text>
              </LinearGradient>
            </View>
            
            <Text style={styles.resultsTitle}>
              {score >= 80 ? 'Excellent!' : score >= 60 ? 'Good Job!' : 'Keep Practicing!'}
            </Text>
            
            <View style={styles.resultsStats}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>
                  {Object.values(selectedAnswers).filter((answer, index) => 
                    answer === quiz.questions[index]?.correctAnswer
                  ).length}
                </Text>
                <Text style={styles.statLabel}>Correct</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{quiz.totalQuestions}</Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>
              
              <View style={styles.statItem}>
                <Text style={styles.statValue}>{formatTime(timeElapsed)}</Text>
                <Text style={styles.statLabel}>Time</Text>
              </View>
            </View>
            
            <View style={styles.resultsActions}>
              <TouchableOpacity
                style={styles.reviewButton}
                onPress={() => {
                  setShowResults(false);
                  setCurrentQuestionIndex(0);
                }}
              >
                <MaterialIcons name="replay" size={20} color="#6366F1" />
                <Text style={styles.reviewButtonText}>Review Answers</Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.closeButton}
                onPress={onQuizClose}
              >
                <Text style={styles.closeButtonText}>Close Quiz</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          // Current Question
          <View style={styles.questionContainer}>
            <View style={styles.questionHeader}>
              <Text style={styles.questionNumber}>
                Question {currentQuestionIndex + 1}
              </Text>
              {currentQuestion?.concept && (
                <View style={styles.conceptTag}>
                  <Text style={styles.conceptTagText}>{currentQuestion.concept}</Text>
                </View>
              )}
            </View>
            
            <Text style={styles.questionText}>{currentQuestion?.question}</Text>
            
            <View style={styles.optionsContainer}>
              {currentQuestion?.options?.map((option) => {
                const isSelected = selectedAnswer === option.id;
                const isCorrectOption = option.id === currentQuestion.correctAnswer;
                const showCorrectness = quizCompleted || showExplanation;
                
                let optionStyle = [styles.option];
                let optionTextStyle = [styles.optionText];
                
                if (isSelected) {
                  if (showCorrectness) {
                    if (isCorrect) {
                      optionStyle.push(styles.correctOption);
                      optionTextStyle.push(styles.correctOptionText);
                    } else {
                      optionStyle.push(styles.incorrectOption);
                      optionTextStyle.push(styles.incorrectOptionText);
                    }
                  } else {
                    optionStyle.push(styles.selectedOption);
                    optionTextStyle.push(styles.selectedOptionText);
                  }
                } else if (showCorrectness && isCorrectOption) {
                  optionStyle.push(styles.correctOption);
                  optionTextStyle.push(styles.correctOptionText);
                }
                
                return (
                  <TouchableOpacity
                    key={option.id}
                    style={optionStyle}
                    onPress={() => handleAnswerSelect(currentQuestion.id, option.id)}
                    disabled={quizCompleted}
                  >
                    <View style={styles.optionContent}>
                      <View style={styles.optionId}>
                        <Text style={[styles.optionIdText, optionTextStyle]}>
                          {option.id}
                        </Text>
                      </View>
                      <Text style={optionTextStyle}>{option.text}</Text>
                    </View>
                    
                    {showCorrectness && isCorrectOption && (
                      <MaterialIcons name="check-circle" size={20} color="#10B981" />
                    )}
                    {showCorrectness && isSelected && !isCorrect && (
                      <MaterialIcons name="cancel" size={20} color="#EF4444" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
            
            {showExplanation && currentQuestion?.explanation && (
              <View style={styles.explanationContainer}>
                <View style={styles.explanationHeader}>
                  <MaterialIcons name="info" size={20} color="#6366F1" />
                  <Text style={styles.explanationTitle}>Explanation</Text>
                </View>
                <Text style={styles.explanationText}>
                  {currentQuestion.explanation}
                </Text>
              </View>
            )}
            
            {/* Question Navigation */}
            <View style={styles.navigationContainer}>
              <TouchableOpacity
                style={[styles.navButton, currentQuestionIndex === 0 && styles.navButtonDisabled]}
                onPress={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
              >
                <MaterialIcons name="chevron-left" size={20} color="#6366F1" />
                <Text style={styles.navButtonText}>Previous</Text>
              </TouchableOpacity>
              
              {selectedAnswer && !showExplanation && !quizCompleted && (
                <TouchableOpacity
                  style={styles.explanationButton}
                  onPress={handleShowExplanation}
                >
                  <MaterialIcons name="help-outline" size={16} color="#6366F1" />
                  <Text style={styles.explanationButtonText}>Show Explanation</Text>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity
                style={[
                  styles.navButton,
                  styles.nextButton,
                  !selectedAnswer && styles.navButtonDisabled
                ]}
                onPress={handleNextQuestion}
                disabled={!selectedAnswer}
              >
                <Text style={styles.nextButtonText}>
                  {currentQuestionIndex === quiz.questions.length - 1 ? 'Finish' : 'Next'}
                </Text>
                <MaterialIcons name="chevron-right" size={20} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        )}
      </ScrollView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginVertical: 8,
    marginHorizontal: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
    overflow: 'hidden',
    maxWidth: width * 0.9,
  },
  header: {
    padding: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerInfo: {
    marginLeft: 12,
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  timer: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  progressContainer: {
    marginTop: 8,
  },
  progressBar: {
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 6,
    textAlign: 'center',
  },
  content: {
    padding: 20,
  },
  introContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  introTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  introDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 24,
  },
  conceptsContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  conceptsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  conceptChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginVertical: 2,
  },
  conceptText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '500',
  },
  startButton: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  startButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
  },
  startButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  questionContainer: {
    paddingVertical: 8,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  questionNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#6366F1',
  },
  conceptTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  conceptTagText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  questionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    lineHeight: 26,
    marginBottom: 20,
  },
  optionsContainer: {
    gap: 12,
    marginBottom: 24,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
  },
  selectedOption: {
    borderColor: '#6366F1',
    backgroundColor: '#F0F9FF',
  },
  correctOption: {
    borderColor: '#10B981',
    backgroundColor: '#ECFDF5',
  },
  incorrectOption: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  optionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  optionId: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  optionIdText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  optionText: {
    fontSize: 16,
    color: '#374151',
    flex: 1,
  },
  selectedOptionText: {
    color: '#1E40AF',
    fontWeight: '500',
  },
  correctOptionText: {
    color: '#065F46',
    fontWeight: '500',
  },
  incorrectOptionText: {
    color: '#991B1B',
    fontWeight: '500',
  },
  explanationContainer: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#6366F1',
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  explanationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6366F1',
    marginLeft: 8,
  },
  explanationText: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  navigationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6366F1',
  },
  nextButton: {
    backgroundColor: '#6366F1',
    borderColor: '#6366F1',
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    fontSize: 14,
    color: '#6366F1',
    fontWeight: '500',
  },
  nextButtonText: {
    fontSize: 14,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  explanationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F0F9FF',
  },
  explanationButtonText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '500',
    marginLeft: 4,
  },
  resultsContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  scoreCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    marginBottom: 20,
    overflow: 'hidden',
  },
  scoreGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  resultsTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1F2937',
    marginBottom: 24,
  },
  resultsStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 32,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: '#1F2937',
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  resultsActions: {
    flexDirection: 'row',
    gap: 16,
  },
  reviewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#6366F1',
    backgroundColor: '#FFFFFF',
  },
  reviewButtonText: {
    fontSize: 16,
    color: '#6366F1',
    fontWeight: '600',
    marginLeft: 8,
  },
  closeButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  closeButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '500',
  },
});

export default QuizComponent;
