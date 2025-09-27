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

const InterviewResultsScreen = ({ route, navigation }) => {
  const { sessionId } = route.params;
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState(null);
  const [expandedQuestion, setExpandedQuestion] = useState(null);

  useEffect(() => {
    loadResults();
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      
      // First complete the interview if not already completed
      await interviewService.completeInterview(sessionId);
      
      // Then get the results
      const response = await interviewService.getResults(sessionId);
      
      if (response.success) {
        setResults(response.data);
      }
    } catch (error) {
      console.error('Error loading results:', error);
      Alert.alert('Error', 'Failed to load interview results. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 80) return '#10B981'; // Green
    if (score >= 60) return '#F59E0B'; // Orange
    return '#EF4444'; // Red
  };

  const getScoreEmoji = (score) => {
    if (score >= 90) return '🏆';
    if (score >= 80) return '🎉';
    if (score >= 70) return '👏';
    if (score >= 60) return '👍';
    return '💪';
  };

  const getPerformanceText = (score) => {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Very Good';
    if (score >= 70) return 'Good';
    if (score >= 60) return 'Fair';
    return 'Needs Improvement';
  };

  const formatTime = (seconds) => {
    // Handle null, undefined, or non-numeric values
    if (!seconds || typeof seconds !== 'number' || isNaN(seconds)) {
      return '0m 0s';
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  const groupByTopic = (results) => {
    const topicGroups = {};
    results.forEach(result => {
      if (!topicGroups[result.topic]) {
        topicGroups[result.topic] = [];
      }
      topicGroups[result.topic].push(result);
    });
    return topicGroups;
  };

  const calculateTopicAverage = (topicResults) => {
    const totalScore = topicResults.reduce((sum, result) => sum + (result.score || 0), 0);
    return topicResults.length > 0 ? Math.round(totalScore / topicResults.length) : 0;
  };

  if (loading || !results) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Generating your results...</Text>
          <Text style={styles.loadingSubtext}>This may take a moment</Text>
        </View>
      </SafeAreaView>
    );
  }

  const topicGroups = groupByTopic(results.detailedResults);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate('MainApp')} style={styles.homeButton}>
          <MaterialIcons name="home" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Interview Results</Text>
        <TouchableOpacity onPress={() => {}} style={styles.shareButton}>
          <MaterialIcons name="share" size={24} color="#4F46E5" />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Overall Score Card */}
        <View style={styles.scoreCard}>
          <Text style={styles.scoreEmoji}>{getScoreEmoji(results.overallScore)}</Text>
          <Text style={styles.scoreTitle}>Interview Complete!</Text>
          <View style={styles.scoreDisplay}>
            <Text style={[styles.scoreValue, { color: getScoreColor(results.overallScore) }]}>
              {results.overallScore}
            </Text>
            <Text style={styles.scoreMax}>/ 100</Text>
          </View>
          <Text style={[styles.performanceText, { color: getScoreColor(results.overallScore) }]}>
            {getPerformanceText(results.overallScore)}
          </Text>
          <Text style={styles.scoreSubtitle}>
            You answered {results.answeredQuestions} out of {results.totalQuestions} questions
          </Text>
        </View>

        {/* Summary Stats */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Summary Statistics</Text>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <MaterialIcons name="schedule" size={24} color="#4F46E5" />
              <Text style={styles.statValue}>{formatTime(results.timeUsed)}</Text>
              <Text style={styles.statLabel}>Time Used</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="quiz" size={24} color="#10B981" />
              <Text style={styles.statValue}>{results.answeredQuestions}</Text>
              <Text style={styles.statLabel}>Questions</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="trending-up" size={24} color="#F59E0B" />
              <Text style={[styles.statValue, { color: interviewService.getDifficultyColor(results.difficulty || 'medium') }]}>
                {results.difficulty ? results.difficulty.charAt(0).toUpperCase() + results.difficulty.slice(1) : 'Medium'}
              </Text>
              <Text style={styles.statLabel}>Difficulty</Text>
            </View>
            <View style={styles.statCard}>
              <MaterialIcons name="psychology" size={24} color="#8B5CF6" />
              <Text style={styles.statValue}>{results.mode ? results.mode.toUpperCase() : 'MIXED'}</Text>
              <Text style={styles.statLabel}>Mode</Text>
            </View>
          </View>
        </View>

        {/* Topic Performance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance by Topic</Text>
          <View style={styles.topicsList}>
            {Object.entries(topicGroups).map(([topic, topicResults]) => {
              const average = calculateTopicAverage(topicResults);
              return (
                <View key={topic} style={styles.topicCard}>
                  <View style={styles.topicHeader}>
                    <Text style={styles.topicName}>{topic}</Text>
                    <Text style={[styles.topicScore, { color: getScoreColor(average) }]}>
                      {average}%
                    </Text>
                  </View>
                  <View style={styles.topicProgress}>
                    <View style={styles.progressBar}>
                      <View 
                        style={[
                          styles.progressFill, 
                          { 
                            width: `${average}%`,
                            backgroundColor: getScoreColor(average)
                          }
                        ]} 
                      />
                    </View>
                    <Text style={styles.topicQuestions}>
                      {topicResults.length} question{topicResults.length > 1 ? 's' : ''}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Interview Topics */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Topics Covered</Text>
          <View style={styles.topicsContainer}>
            {results.topics.map((topic, index) => (
              <View key={index} style={styles.topicChip}>
                <Text style={styles.topicChipText}>{topic}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* Detailed Results */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Question Details</Text>
          <Text style={styles.sectionSubtitle}>
            Tap on any question to view detailed feedback
          </Text>
          <View style={styles.questionsList}>
            {results.detailedResults.map((result, index) => (
              <TouchableOpacity
                key={index}
                style={styles.questionCard}
                onPress={() => setExpandedQuestion(expandedQuestion === index ? null : index)}
              >
                <View style={styles.questionHeader}>
                  <View style={styles.questionInfo}>
                    <Text style={styles.questionNumber}>Q{result.questionId}</Text>
                    <View style={styles.questionMeta}>
                      <Text style={styles.questionTopic}>{result.topic}</Text>
                      <Text style={styles.questionType}>
                        {result.type === 'mcq' ? 'Multiple Choice' : 'Written'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.questionScore}>
                    <Text style={[styles.scoreText, { color: getScoreColor(result.score) }]}>
                      {result.score}%
                    </Text>
                    <MaterialIcons 
                      name={expandedQuestion === index ? 'expand-less' : 'expand-more'} 
                      size={24} 
                      color="#9CA3AF" 
                    />
                  </View>
                </View>
                
                <Text style={styles.questionText} numberOfLines={expandedQuestion === index ? undefined : 2}>
                  {result.question}
                </Text>

                {expandedQuestion === index && (
                  <View style={styles.expandedContent}>
                    <View style={styles.answerSection}>
                      <Text style={styles.answerLabel}>Your Answer:</Text>
                      <Text style={styles.answerText}>{result.userAnswer || 'No answer provided'}</Text>
                    </View>

                    {result.type === 'mcq' && (
                      <View style={styles.correctAnswerSection}>
                        <Text style={styles.correctAnswerLabel}>
                          {result.isCorrect ? '✅ Correct!' : '❌ Incorrect'}
                        </Text>
                        {!result.isCorrect && (
                          <Text style={styles.correctAnswerText}>
                            Correct answer: {result.correctAnswer}
                          </Text>
                        )}
                      </View>
                    )}

                    {result.feedback && (
                      <View style={styles.feedbackSection}>
                        <Text style={styles.feedbackLabel}>AI Feedback:</Text>
                        <Text style={styles.feedbackText}>{result.feedback}</Text>
                      </View>
                    )}

                    <View style={styles.timeSection}>
                      <MaterialIcons name="schedule" size={16} color="#6B7280" />
                      <Text style={styles.timeText}>
                        Time spent: {formatTime(result.timeSpent)}
                      </Text>
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* Action Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => navigation.navigate('InterviewSetup')}
        >
          <MaterialIcons name="refresh" size={20} color="#FFFFFF" />
          <Text style={styles.primaryButtonText}>Take Another Interview</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('MainApp')}
        >
          <MaterialIcons name="home" size={20} color="#4F46E5" />
          <Text style={styles.secondaryButtonText}>Back to Home</Text>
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
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  loadingSubtext: {
    marginTop: 8,
    fontSize: 14,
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
  homeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  shareButton: {
    padding: 4,
  },
  scrollView: {
    flex: 1,
  },
  scoreCard: {
    backgroundColor: '#FFFFFF',
    margin: 20,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  scoreEmoji: {
    fontSize: 48,
    marginBottom: 16,
  },
  scoreTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  scoreDisplay: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  scoreValue: {
    fontSize: 64,
    fontWeight: '800',
  },
  scoreMax: {
    fontSize: 24,
    color: '#9CA3AF',
    marginLeft: 4,
  },
  performanceText: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  scoreSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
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
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
  },
  topicsList: {
    gap: 12,
  },
  topicCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
  },
  topicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  topicName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  topicScore: {
    fontSize: 16,
    fontWeight: '700',
  },
  topicProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#E5E7EB',
    borderRadius: 3,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  topicQuestions: {
    fontSize: 12,
    color: '#6B7280',
    minWidth: 80,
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
  topicChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4F46E5',
  },
  questionsList: {
    gap: 12,
  },
  questionCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  questionInfo: {
    flex: 1,
  },
  questionNumber: {
    fontSize: 14,
    fontWeight: '700',
    color: '#4F46E5',
    marginBottom: 4,
  },
  questionMeta: {
    flexDirection: 'row',
    gap: 8,
  },
  questionTopic: {
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  questionType: {
    fontSize: 12,
    color: '#6B7280',
    backgroundColor: '#E5E7EB',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  questionScore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  scoreText: {
    fontSize: 16,
    fontWeight: '700',
  },
  questionText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  expandedContent: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 12,
  },
  answerSection: {},
  answerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  answerText: {
    fontSize: 14,
    color: '#374151',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  correctAnswerSection: {},
  correctAnswerLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  correctAnswerText: {
    fontSize: 14,
    color: '#EF4444',
  },
  feedbackSection: {},
  feedbackLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 4,
  },
  feedbackText: {
    fontSize: 14,
    color: '#374151',
    backgroundColor: '#FFFBEB',
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#F59E0B',
  },
  timeSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeText: {
    fontSize: 12,
    color: '#6B7280',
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
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButton: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4F46E5',
    gap: 8,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4F46E5',
  },
});

export default InterviewResultsScreen;
