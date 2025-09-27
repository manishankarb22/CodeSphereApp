import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Alert,
  Share,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import resumeAnalysisService from '../api/resumeAnalysisService';

const { width, height } = Dimensions.get('window');

// Constants
const TABS = [
  { key: 'overview', label: 'Overview', icon: 'dashboard' },
  { key: 'sections', label: 'Sections', icon: 'view-list' },
  { key: 'recommendations', label: 'Tips', icon: 'tips-and-updates' },
  { key: 'technical', label: 'Technical', icon: 'code' },
  { key: 'ats', label: 'ATS', icon: 'scanner' },
];

const COLORS = {
  primary: '#6366F1',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  text: {
    primary: '#111827',
    secondary: '#6B7280',
    tertiary: '#9CA3AF',
  },
  border: '#E2E8F0',
};

const ResumeAnalysisDetailsScreen = ({ route, navigation }) => {
  // State Management
  const { analysisId, analysis: passedAnalysis } = route.params || {};
  const [analysis, setAnalysis] = useState(passedAnalysis || null);
  const [loading, setLoading] = useState(!passedAnalysis);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // Effects
  useEffect(() => {
    if (!passedAnalysis && analysisId) {
      loadAnalysisData();
    } else if (passedAnalysis) {
      setLoading(false);
    } else {
      setError('No analysis data provided');
      setLoading(false);
    }
  }, [analysisId, passedAnalysis]);

  // API Functions
  const loadAnalysisData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!analysisId || analysisId === 'undefined') {
        throw new Error('Invalid analysis ID');
      }

      const analysisData = await resumeAnalysisService.getAnalysisById(analysisId);
      
      if (!analysisData.analysis && !analysisData.atsAnalysis) {
        throw new Error('No analysis data found for this resume');
      }

      const transformedData = transformAnalysisData(analysisData);
      setAnalysis(transformedData);
    } catch (err) {
      console.error('Error loading analysis:', err);
      setError(err.message || 'Failed to load analysis details');
    } finally {
      setLoading(false);
    }
  };

  // Helper Functions
  const transformAnalysisData = (analysisData) => ({
    id: analysisData.id,
    filename: analysisData.filename,
    overall: analysisData.analysis?.overall || {
      score: 0,
      grade: 'N/A',
      summary: 'Analysis data not available'
    },
    sections: analysisData.analysis?.sections || {},
    recommendations: analysisData.analysis?.recommendations || {
      immediate: ['Analysis data not available'],
      longTerm: []
    },
    strengths: analysisData.analysis?.strengths || ['Analysis data not available'],
    weaknesses: analysisData.analysis?.weaknesses || ['Analysis data not available'],
    technicalAnalysis: analysisData.analysis?.technicalAnalysis || {},
    competitiveAnalysis: analysisData.analysis?.competitiveAnalysis || {},
    industrySpecific: analysisData.analysis?.industrySpecific || {},
    improvementPlan: analysisData.analysis?.improvementPlan || {},
    atsAnalysis: analysisData.atsAnalysis || {
      score: 0,
      compatibility: 'unknown',
      issues: ['ATS analysis not available'],
      improvements: []
    },
    analysisDate: analysisData.analysisDate
  });

  const getGradeColor = (grade) => {
    const colors = {
      'A+': COLORS.success, 'A': COLORS.success, 'A-': COLORS.success,
      'B+': COLORS.info, 'B': COLORS.info, 'B-': COLORS.info,
      'C+': COLORS.warning, 'C': COLORS.warning, 'C-': COLORS.warning,
      'D': COLORS.error, 'F': COLORS.error
    };
    return colors[grade] || COLORS.text.secondary;
  };

  const getScoreColor = (score) => {
    if (score >= 90) return COLORS.success;
    if (score >= 80) return COLORS.info;
    if (score >= 70) return COLORS.warning;
    if (score >= 60) return '#F97316';
    return COLORS.error;
  };

  const shareAnalysis = async () => {
    try {
      const shareContent = `📋 Resume Analysis Results\n\n📊 Overall Score: ${analysis.overall?.score || 0}/100 (${analysis.overall?.grade || 'N/A'})\n\n📝 Summary: ${analysis.overall?.summary || 'Analysis completed'}\n\n🔧 Key Improvements Needed:\n${analysis.recommendations?.immediate?.slice(0, 3).map((rec, i) => `${i + 1}. ${rec}`).join('\n') || 'No immediate recommendations'}\n\nAnalyzed with CodersHub AI Resume Analyzer`;

      await Share.share({
        message: shareContent,
        title: 'Resume Analysis Results'
      });
    } catch (error) {
      console.error('Error sharing analysis:', error);
    }
  };

  const submitFeedback = async (helpful) => {
    try {
      await resumeAnalysisService.submitFeedback(analysis.id, {
        helpful,
        rating: helpful ? 5 : 3,
        comments: helpful ? 'Helpful analysis' : 'Could be improved'
      });
      setFeedbackSubmitted(true);
      Alert.alert('Thank you!', 'Your feedback has been submitted.');
    } catch (error) {
      Alert.alert('Error', 'Failed to submit feedback. Please try again.');
    }
  };

  // Component Renderers
  const renderHeader = () => (
    <View style={styles.header}>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <MaterialIcons name="arrow-back-ios" size={22} color={COLORS.text.primary} />
      </TouchableOpacity>
      <View style={styles.headerTitleContainer}>
        <Text style={styles.headerTitle}>Analysis Report</Text>
        <Text style={styles.headerSubtitle}>{analysis?.filename || 'Resume Analysis'}</Text>
      </View>
      <TouchableOpacity style={styles.shareButton} onPress={shareAnalysis}>
        <MaterialIcons name="share" size={22} color={COLORS.text.primary} />
      </TouchableOpacity>
    </View>
  );

  const renderTabNavigation = () => (
    <View style={styles.tabContainer}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tabScrollContent}
      >
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.tabButton,
              activeTab === tab.key && styles.activeTabButton
            ]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.7}
          >
            <MaterialIcons 
              name={tab.icon} 
              size={18} 
              color={activeTab === tab.key ? COLORS.primary : COLORS.text.secondary} 
            />
            <Text style={[
              styles.tabButtonText,
              activeTab === tab.key && styles.activeTabButtonText
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );

  const renderScoreCard = ({ score, grade, title, subtitle }) => (
    <View style={styles.scoreCard}>
      <View style={styles.scoreCircle}>
        <Text style={[styles.scoreNumber, { color: getScoreColor(score) }]}>{score}</Text>
        <Text style={styles.scoreLabel}>Score</Text>
      </View>
      <View style={styles.scoreInfo}>
        <Text style={[styles.grade, { color: getGradeColor(grade) }]}>{grade}</Text>
        <Text style={styles.gradeTitle}>{title}</Text>
        <Text style={styles.gradeDescription} numberOfLines={3}>{subtitle}</Text>
      </View>
    </View>
  );

  const renderStatItem = ({ value, label, icon, color = COLORS.primary }) => (
    <View style={styles.statItem}>
      <View style={[styles.statIconContainer, { backgroundColor: `${color}15` }]}>
        <MaterialIcons name={icon} size={20} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );

  const renderInsightList = ({ title, items, type = 'positive' }) => {
    if (!items || items.length === 0) return null;
    
    return (
      <View style={styles.insightSection}>
        <Text style={styles.insightTitle}>{title}</Text>
        {items.slice(0, 3).map((item, index) => (
          <View key={index} style={styles.insightItem}>
            <MaterialIcons 
              name={type === 'positive' ? 'check-circle' : 'info'} 
              size={16} 
              color={type === 'positive' ? COLORS.success : COLORS.warning} 
            />
            <Text style={styles.insightText}>{item}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderProgressBar = ({ progress, color = COLORS.primary }) => (
    <View style={styles.progressBarContainer}>
      <View style={[styles.progressBarFill, { width: `${progress}%`, backgroundColor: color }]} />
    </View>
  );

  const renderOverviewTab = () => (
    <ScrollView style={styles.tabContent}>
      {/* Overall Score */}
      {renderScoreCard({
        score: analysis.overall?.score || 0,
        grade: analysis.overall?.grade || 'N/A',
        title: 'Overall Grade',
        subtitle: analysis.overall?.summary || 'Analysis completed'
      })}

      {/* Quick Stats */}
      <View style={styles.statsContainer}>
        <Text style={styles.sectionTitle}>Analysis Overview</Text>
        <View style={styles.statsGrid}>
          {renderStatItem({
            value: Object.values(analysis.sections || {}).filter(s => s.found).length,
            label: 'Sections Found',
            icon: 'view-list',
            color: COLORS.info
          })}
          {renderStatItem({
            value: `${analysis.atsAnalysis?.score || 0}%`,
            label: 'ATS Compatible',
            icon: 'scanner',
            color: COLORS.success
          })}
          {renderStatItem({
            value: ((analysis.recommendations?.immediate?.length || 0) + (analysis.recommendations?.longTerm?.length || 0)),
            label: 'Recommendations',
            icon: 'tips-and-updates',
            color: COLORS.warning
          })}
        </View>
      </View>

      {/* Key Insights */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Key Insights</Text>
        {renderInsightList({
          title: '💪 Strengths',
          items: analysis.strengths,
          type: 'positive'
        })}
        {renderInsightList({
          title: '🔧 Areas for Improvement',
          items: analysis.weaknesses,
          type: 'improvement'
        })}
      </View>
    </ScrollView>
  );

  const renderSectionsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Section Analysis</Text>
      {Object.entries(analysis.sections || {}).map(([sectionName, section]) => (
        <View key={sectionName} style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionTitleRow}>
              <Text style={styles.sectionName}>
                {sectionName.charAt(0).toUpperCase() + sectionName.slice(1)}
              </Text>
              <View style={[
                styles.sectionStatus,
                { backgroundColor: section.found ? `${COLORS.success}15` : `${COLORS.error}15` }
              ]}>
                <MaterialIcons 
                  name={section.found ? 'check-circle' : 'error'} 
                  size={12} 
                  color={section.found ? COLORS.success : COLORS.error} 
                />
                <Text style={[
                  styles.sectionStatusText,
                  { color: section.found ? COLORS.success : COLORS.error }
                ]}>
                  {section.found ? 'Found' : 'Missing'}
                </Text>
              </View>
            </View>
            <View style={styles.sectionScoreRow}>
              <Text style={[styles.sectionScore, { color: getScoreColor(section.score || 0) }]}>
                {section.score || 0}
              </Text>
              {renderProgressBar({ progress: section.score || 0, color: getScoreColor(section.score || 0) })}
            </View>
          </View>
          
          {section.feedback && (
            <Text style={styles.sectionFeedback}>{section.feedback}</Text>
          )}
          
          {section.suggestions && section.suggestions.length > 0 && (
            <View style={styles.suggestionsContainer}>
              <Text style={styles.suggestionsTitle}>Suggestions:</Text>
              {section.suggestions.map((suggestion, index) => (
                <View key={index} style={styles.suggestionItem}>
                  <MaterialIcons name="arrow-forward" size={12} color={COLORS.primary} />
                  <Text style={styles.suggestionText}>{suggestion}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      ))}
    </ScrollView>
  );

  const renderRecommendationsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Recommendations</Text>
      
      {analysis.recommendations?.immediate && analysis.recommendations.immediate.length > 0 && (
        <View style={styles.recommendationSection}>
          <View style={styles.recommendationHeader}>
            <MaterialIcons name="flash-on" size={20} color={COLORS.warning} />
            <Text style={styles.recommendationSectionTitle}>⚡ Immediate Actions</Text>
          </View>
          {analysis.recommendations.immediate.map((rec, index) => (
            <View key={index} style={styles.recommendationItem}>
              <View style={styles.recommendationBullet}>
                <Text style={styles.recommendationNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.recommendationText}>{rec}</Text>
            </View>
          ))}
        </View>
      )}

      {analysis.recommendations?.longTerm && analysis.recommendations.longTerm.length > 0 && (
        <View style={styles.recommendationSection}>
          <View style={styles.recommendationHeader}>
            <MaterialIcons name="trending-up" size={20} color={COLORS.info} />
            <Text style={styles.recommendationSectionTitle}>🎯 Long-term Goals</Text>
          </View>
          {analysis.recommendations.longTerm.map((rec, index) => (
            <View key={index} style={styles.recommendationItem}>
              <View style={[styles.recommendationBullet, { backgroundColor: COLORS.info }]}>
                <Text style={styles.recommendationNumber}>{index + 1}</Text>
              </View>
              <Text style={styles.recommendationText}>{rec}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const renderTechnicalTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Technical Analysis</Text>
      
      {/* Keywords Analysis */}
      {analysis.technicalAnalysis?.keywords && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>🔤 Keywords Analysis</Text>
          <View style={styles.technicalGrid}>
            {renderStatItem({
              value: analysis.technicalAnalysis.keywords.score || 0,
              label: 'Keyword Score',
              icon: 'search',
              color: COLORS.primary
            })}
            {renderStatItem({
              value: `${analysis.technicalAnalysis.keywords.keywordDensity || 0}%`,
              label: 'Density',
              icon: 'analytics',
              color: COLORS.info
            })}
          </View>

          {analysis.technicalAnalysis.keywords.relevantKeywords && 
           analysis.technicalAnalysis.keywords.relevantKeywords.length > 0 && (
            <View style={styles.keywordsSection}>
              <Text style={styles.keywordsSectionTitle}>✅ Found Keywords</Text>
              <View style={styles.keywordTags}>
                {analysis.technicalAnalysis.keywords.relevantKeywords.map((keyword, index) => (
                  <View key={index} style={styles.keywordTag}>
                    <Text style={styles.keywordTagText}>{keyword}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {analysis.technicalAnalysis.keywords.missingKeywords && 
           analysis.technicalAnalysis.keywords.missingKeywords.length > 0 && (
            <View style={styles.keywordsSection}>
              <Text style={styles.keywordsSectionTitle}>❌ Missing Keywords</Text>
              <View style={styles.keywordTags}>
                {analysis.technicalAnalysis.keywords.missingKeywords.map((keyword, index) => (
                  <View key={index} style={[styles.keywordTag, styles.missingKeywordTag]}>
                    <Text style={[styles.keywordTagText, styles.missingKeywordTagText]}>
                      {keyword}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>
      )}

      {/* Document Analysis */}
      {analysis.technicalAnalysis?.length && (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>📏 Document Analysis</Text>
          <View style={styles.technicalGrid}>
            {renderStatItem({
              value: analysis.technicalAnalysis.length.wordCount || 0,
              label: 'Word Count',
              icon: 'text-fields',
              color: COLORS.success
            })}
            {renderStatItem({
              value: analysis.technicalAnalysis.length.pageCount || 0,
              label: 'Pages',
              icon: 'description',
              color: COLORS.info
            })}
            {renderStatItem({
              value: analysis.technicalAnalysis.length.score || 0,
              label: 'Length Score',
              icon: 'straighten',
              color: COLORS.warning
            })}
          </View>
          {analysis.technicalAnalysis.length.feedback && (
            <Text style={styles.technicalFeedback}>
              {analysis.technicalAnalysis.length.feedback}
            </Text>
          )}
        </View>
      )}
    </ScrollView>
  );

  const renderATSTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>ATS Compatibility</Text>
      
      <View style={styles.atsScoreCard}>
        <View style={styles.atsScoreHeader}>
          <Text style={[styles.atsScore, { color: getScoreColor(analysis.atsAnalysis?.score || 0) }]}>
            {analysis.atsAnalysis?.score || 0}%
          </Text>
          <Text style={styles.atsCompatibility}>
            {(analysis.atsAnalysis?.compatibility || 'Unknown').charAt(0).toUpperCase() + 
             (analysis.atsAnalysis?.compatibility || 'unknown').slice(1)} compatibility
          </Text>
          {renderProgressBar({ 
            progress: analysis.atsAnalysis?.score || 0, 
            color: getScoreColor(analysis.atsAnalysis?.score || 0) 
          })}
        </View>
      </View>

      {analysis.atsAnalysis?.issues && analysis.atsAnalysis.issues.length > 0 && (
        <View style={styles.atsSection}>
          <Text style={styles.atsSectionTitle}>🚨 Issues Found</Text>
          {analysis.atsAnalysis.issues.map((issue, index) => (
            <View key={index} style={styles.atsIssueItem}>
              <MaterialIcons name="warning" size={16} color={COLORS.error} />
              <Text style={styles.atsIssueText}>{issue}</Text>
            </View>
          ))}
        </View>
      )}

      {analysis.atsAnalysis?.improvements && analysis.atsAnalysis.improvements.length > 0 && (
        <View style={styles.atsSection}>
          <Text style={styles.atsSectionTitle}>💡 Improvements</Text>
          {analysis.atsAnalysis.improvements.map((improvement, index) => (
            <View key={index} style={styles.atsImprovementItem}>
              <MaterialIcons name="lightbulb" size={16} color={COLORS.success} />
              <Text style={styles.atsImprovementText}>{improvement}</Text>
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  const renderFeedbackSection = () => (
    !feedbackSubmitted && (
      <View style={styles.feedbackContainer}>
        <Text style={styles.feedbackTitle}>Was this analysis helpful?</Text>
        <View style={styles.feedbackButtons}>
          <TouchableOpacity 
            style={[styles.feedbackButton, styles.helpfulButton]} 
            onPress={() => submitFeedback(true)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="thumb-up" size={16} color="#FFFFFF" />
            <Text style={styles.feedbackButtonText}>Yes</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={[styles.feedbackButton, styles.notHelpfulButton]} 
            onPress={() => submitFeedback(false)}
            activeOpacity={0.8}
          >
            <MaterialIcons name="thumb-down" size={16} color="#FFFFFF" />
            <Text style={styles.feedbackButtonText}>No</Text>
          </TouchableOpacity>
        </View>
      </View>
    )
  );

  // Loading State
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading analysis details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Error State
  if (error) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={48} color={COLORS.error} />
          <Text style={styles.errorTitle}>Analysis Unavailable</Text>
          <Text style={styles.errorMessage}>{error}</Text>
          <TouchableOpacity 
            style={styles.retryButton} 
            onPress={loadAnalysisData}
            activeOpacity={0.8}
          >
            <MaterialIcons name="refresh" size={16} color="#FFFFFF" />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // Empty State
  if (!analysis) {
    return (
      <SafeAreaView style={styles.container}>
        {renderHeader()}
        <View style={styles.emptyContainer}>
          <MaterialIcons name="description" size={48} color={COLORS.text.secondary} />
          <Text style={styles.emptyText}>No analysis data available</Text>
        </View>
      </SafeAreaView>
    );
  }

  // Main Render
  return (
    <SafeAreaView style={styles.container}>
      {renderHeader()}
      {renderTabNavigation()}
      
      <View style={styles.contentContainer}>
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'sections' && renderSectionsTab()}
        {activeTab === 'recommendations' && renderRecommendationsTab()}
        {activeTab === 'technical' && renderTechnicalTab()}
        {activeTab === 'ats' && renderATSTab()}
      </View>
      
      {renderFeedbackSection()}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  
  // Header Styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  backButton: {
    padding: 8,
    marginLeft: -8,
    borderRadius: 8,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  shareButton: {
    padding: 8,
    marginRight: -8,
    borderRadius: 8,
  },

  // Tab Navigation Styles
  tabContainer: {
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  tabScrollContent: {
    paddingHorizontal: 20,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginRight: 8,
    borderRadius: 20,
    gap: 6,
  },
  activeTabButton: {
    backgroundColor: `${COLORS.primary}10`,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text.secondary,
  },
  activeTabButtonText: {
    color: COLORS.primary,
  },

  // Content Styles
  contentContainer: {
    flex: 1,
  },
  tabContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text.primary,
    marginBottom: 16,
  },

  // Score Card Styles
  scoreCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  scoreCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 20,
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  scoreNumber: {
    fontSize: 24,
    fontWeight: '800',
  },
  scoreLabel: {
    fontSize: 11,
    color: COLORS.text.secondary,
    fontWeight: '600',
    marginTop: 2,
  },
  scoreInfo: {
    flex: 1,
  },
  grade: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 4,
  },
  gradeTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 4,
  },
  gradeDescription: {
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },

  // Stats Styles
  statsContainer: {
    marginBottom: 20,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statItem: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 11,
    color: COLORS.text.secondary,
    textAlign: 'center',
    fontWeight: '500',
  },

  // Card Styles
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 16,
  },

  // Insight Styles
  insightSection: {
    marginBottom: 20,
  },
  insightTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  insightItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    gap: 10,
  },
  insightText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },

  // Section Card Styles
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  sectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  sectionStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  sectionScoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionScore: {
    fontSize: 16,
    fontWeight: '700',
    minWidth: 30,
  },
  sectionFeedback: {
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginBottom: 12,
  },

  // Progress Bar Styles
  progressBarContainer: {
    flex: 1,
    height: 6,
    backgroundColor: COLORS.border,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
    minWidth: 2,
  },

  // Suggestions Styles
  suggestionsContainer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
  },
  suggestionsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  suggestionItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  suggestionText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.text.secondary,
    lineHeight: 18,
  },

  // Recommendation Styles
  recommendationSection: {
    marginBottom: 24,
  },
  recommendationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  recommendationSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text.primary,
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  recommendationBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  recommendationNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },

  // Technical Analysis Styles
  technicalGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  technicalFeedback: {
    fontSize: 14,
    color: COLORS.text.secondary,
    lineHeight: 20,
    marginTop: 12,
    textAlign: 'center',
  },

  // Keywords Styles
  keywordsSection: {
    marginTop: 16,
  },
  keywordsSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 8,
  },
  keywordTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  keywordTag: {
    backgroundColor: `${COLORS.primary}15`,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  keywordTagText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.primary,
  },
  missingKeywordTag: {
    backgroundColor: `${COLORS.error}15`,
  },
  missingKeywordTagText: {
    color: COLORS.error,
  },

  // ATS Styles
  atsScoreCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  atsScoreHeader: {
    alignItems: 'center',
    gap: 12,
  },
  atsScore: {
    fontSize: 40,
    fontWeight: '800',
  },
  atsCompatibility: {
    fontSize: 14,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
  atsSection: {
    marginBottom: 20,
  },
  atsSectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginBottom: 12,
  },
  atsIssueItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    backgroundColor: `${COLORS.error}10`,
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  atsIssueText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.error,
    lineHeight: 20,
  },
  atsImprovementItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
    backgroundColor: `${COLORS.success}10`,
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  atsImprovementText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.success,
    lineHeight: 20,
  },

  // Feedback Styles
  feedbackContainer: {
    backgroundColor: COLORS.surface,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  feedbackTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.text.primary,
    marginBottom: 12,
    textAlign: 'center',
  },
  feedbackButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  feedbackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 6,
  },
  helpfulButton: {
    backgroundColor: COLORS.success,
  },
  notHelpfulButton: {
    backgroundColor: COLORS.error,
  },
  feedbackButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },

  // State Styles
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.text.secondary,
    marginTop: 16,
    textAlign: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 40,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text.primary,
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  errorMessage: {
    fontSize: 14,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 20,
    gap: 6,
  },
  retryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontSize: 14,
    color: COLORS.text.secondary,
    textAlign: 'center',
    marginTop: 16,
  },
});

export default ResumeAnalysisDetailsScreen;
