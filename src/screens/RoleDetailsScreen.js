import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import placementsService from '../api/placementsService';
import AddReviewModal from '../components/AddReviewModal';
import ReviewCard from '../components/ReviewCard';

const RoleDetailsScreen = ({ navigation, route }) => {
  const { roleId, roleName, companyName } = route.params;

  const [roleData, setRoleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [showAddReview, setShowAddReview] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    description: false,
    eligibility: false,
    skills: false,
    tips: false
  });

  useEffect(() => {
    loadRoleDetails();
  }, []);

  const loadRoleDetails = async () => {
    try {
      setLoading(true);
      const response = await placementsService.getRoleDetails(roleId);

      if (response.success) {
        setRoleData(response.data);
      } else {
        Alert.alert('Error', response.message);
      }
    } catch (error) {
      console.error('Load role details error:', error);
      Alert.alert('Error', 'Failed to load role details');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadRoleDetails();
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section]
    }));
  };

  const handleAddReview = () => {
    setShowAddReview(true);
  };

  const onReviewSubmitted = () => {
    setShowAddReview(false);
    loadRoleDetails(); // Refresh to show new review
  };

  const renderStarRating = (rating, size = 16) => {
    const { fullStars, hasHalfStar, emptyStars } = placementsService.generateStarRating(rating);
    
    return (
      <View style={styles.starContainer}>
        {[...Array(fullStars)].map((_, i) => (
          <MaterialIcons key={i} name="star" size={size} color="#F59E0B" />
        ))}
        {hasHalfStar && <MaterialIcons name="star-half" size={size} color="#F59E0B" />}
        {[...Array(emptyStars)].map((_, i) => (
          <MaterialIcons key={i + fullStars} name="star-border" size={size} color="#D1D5DB" />
        ))}
        <Text style={[styles.ratingNumber, { fontSize: size - 2 }]}>
          {rating.toFixed(1)}
        </Text>
      </View>
    );
  };

  const renderOverviewTab = () => {
    if (!roleData) return null;
    const { role, company } = roleData;

    return (
      <View style={styles.tabContent}>
        {/* Company Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="business" size={20} color="#4F46E5" />
            <Text style={styles.sectionTitle}>Company</Text>
          </View>
          <View style={styles.companyCard}>
            <View style={styles.companyHeader}>
              <Text style={styles.companyName}>{company.name}</Text>
              {company.isVerified && (
                <MaterialIcons name="verified" size={18} color="#10B981" />
              )}
            </View>
            <Text style={styles.companyIndustry}>{company.industry}</Text>
            {company.headquarters && (
              <View style={styles.locationRow}>
                <MaterialIcons name="location-on" size={14} color="#6B7280" />
                <Text style={styles.locationText}>{company.headquarters}</Text>
              </View>
            )}
            {company.website && (
              <TouchableOpacity style={styles.websiteRow}>
                <MaterialIcons name="language" size={14} color="#4F46E5" />
                <Text style={styles.websiteText}>{company.website}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Role Info */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="work" size={20} color="#4F46E5" />
            <Text style={styles.sectionTitle}>Role Information</Text>
          </View>
          
          <View style={styles.roleInfoGrid}>
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Location</Text>
              <Text style={styles.infoValue}>{role.location}</Text>
            </View>
            
            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Work Mode</Text>
              <Text style={styles.infoValue}>{role.workMode || 'On-site'}</Text>
            </View>

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Job Type</Text>
              <Text style={styles.infoValue}>{role.jobType}</Text>
            </View>

            <View style={styles.infoItem}>
              <Text style={styles.infoLabel}>Difficulty</Text>
              <View style={styles.difficultyBadge}>
                <Text style={[styles.difficultyText, { 
                  color: placementsService.getDifficultyColor(role.difficultyLevel) 
                }]}>
                  {role.difficultyLevel}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Package */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="payments" size={20} color="#059669" />
            <Text style={styles.sectionTitle}>Compensation</Text>
          </View>
          <View style={styles.packageCard}>
            <Text style={styles.packageAmount}>
              {placementsService.formatPackageRange(role.package)}
            </Text>
            <Text style={styles.packagePeriod}>
              {role.jobType === 'Internship' ? 'per month' : 'per annum'}
            </Text>
            {role.package.breakdown && (
              <Text style={styles.packageBreakdown}>{role.package.breakdown}</Text>
            )}
          </View>
        </View>

        {/* Stats */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MaterialIcons name="analytics" size={20} color="#4F46E5" />
            <Text style={styles.sectionTitle}>Statistics</Text>
          </View>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <MaterialIcons name="trending-up" size={24} color="#10B981" />
              <Text style={styles.statValue}>{role.successRate}%</Text>
              <Text style={styles.statLabel}>Success Rate</Text>
            </View>
            
            <View style={styles.statCard}>
              <MaterialIcons name="people" size={24} color="#3B82F6" />
              <Text style={styles.statValue}>{role.applicationsCount || 0}</Text>
              <Text style={styles.statLabel}>Applications</Text>
            </View>
            
            <View style={styles.statCard}>
              <MaterialIcons name="star" size={24} color="#F59E0B" />
              <Text style={styles.statValue}>
                {roleData.reviews.statistics.averageRating.toFixed(1)}
              </Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            
            <View style={styles.statCard}>
              <MaterialIcons name="reviews" size={24} color="#8B5CF6" />
              <Text style={styles.statValue}>
                {roleData.reviews.statistics.totalReviews}
              </Text>
              <Text style={styles.statLabel}>Reviews</Text>
            </View>
          </View>
        </View>

        {/* Description */}
        <View style={styles.section}>
          <TouchableOpacity 
            style={styles.sectionHeader}
            onPress={() => toggleSection('description')}
          >
            <MaterialIcons name="description" size={20} color="#4F46E5" />
            <Text style={styles.sectionTitle}>Description</Text>
            <MaterialIcons 
              name={expandedSections.description ? "keyboard-arrow-up" : "keyboard-arrow-down"} 
              size={20} 
              color="#6B7280" 
            />
          </TouchableOpacity>
          <Text style={[
            styles.descriptionText,
            !expandedSections.description && styles.truncatedText
          ]} numberOfLines={expandedSections.description ? undefined : 3}>
            {role.description}
          </Text>
        </View>
      </View>
    );
  };

  const renderInterviewTab = () => {
    if (!roleData?.role.rounds || roleData.role.rounds.length === 0) {
      return (
        <View style={styles.emptyState}>
          <MaterialIcons name="help-outline" size={48} color="#9CA3AF" />
          <Text style={styles.emptyStateText}>No interview process information available</Text>
        </View>
      );
    }

    return (
      <View style={styles.tabContent}>
        <Text style={styles.tabDescription}>
          Interview process for {roleName} at {companyName}
        </Text>

        {roleData.role.rounds.map((round, index) => (
          <View key={index} style={styles.roundCard}>
            <View style={styles.roundHeader}>
              <View style={styles.roundNumber}>
                <Text style={styles.roundNumberText}>{index + 1}</Text>
              </View>
              <View style={styles.roundInfo}>
                <Text style={styles.roundTitle}>{round.roundType}</Text>
                <Text style={styles.roundMeta}>
                  {round.format} • {round.duration} minutes
                </Text>
              </View>
            </View>

            {round.topics && round.topics.length > 0 && (
              <View style={styles.roundSection}>
                <Text style={styles.roundSectionTitle}>Topics Covered:</Text>
                <View style={styles.topicsContainer}>
                  {round.topics.map((topic, topicIndex) => (
                    <View key={topicIndex} style={styles.topicChip}>
                      <Text style={styles.topicText}>{topic}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {round.numberOfQuestions > 0 && (
              <View style={styles.roundSection}>
                <Text style={styles.roundSectionTitle}>
                  Approximately {round.numberOfQuestions} questions
                </Text>
              </View>
            )}

            {round.sampleQuestions && round.sampleQuestions.length > 0 && (
              <View style={styles.roundSection}>
                <Text style={styles.roundSectionTitle}>Sample Questions:</Text>
                {round.sampleQuestions.slice(0, 2).map((q, qIndex) => (
                  <View key={qIndex} style={styles.sampleQuestion}>
                    <Text style={styles.questionText}>{q.question}</Text>
                    <View style={styles.questionMeta}>
                      <Text style={[styles.questionType, { 
                        color: placementsService.getDifficultyColor(q.difficulty) 
                      }]}>
                        {q.type} • {q.difficulty}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {round.tips && (
              <View style={styles.roundSection}>
                <Text style={styles.roundSectionTitle}>💡 Tips:</Text>
                <Text style={styles.tipsText}>{round.tips}</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    );
  };

  const renderQuestionsTab = () => {
    const { codingQuestions = [], hrQuestions = [] } = roleData?.role || {};

    return (
      <View style={styles.tabContent}>
        {/* Coding Questions */}
        {codingQuestions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="code" size={20} color="#4F46E5" />
              <Text style={styles.sectionTitle}>Coding Questions</Text>
            </View>
            
            {codingQuestions.map((question, index) => (
              <View key={index} style={styles.questionCard}>
                <View style={styles.questionHeader}>
                  <Text style={styles.questionTitle}>{question.title}</Text>
                  <View style={styles.questionBadges}>
                    <View style={[styles.difficultyBadge, { 
                      backgroundColor: placementsService.getDifficultyColor(question.difficulty) + '20' 
                    }]}>
                      <Text style={[styles.difficultyText, { 
                        color: placementsService.getDifficultyColor(question.difficulty) 
                      }]}>
                        {question.difficulty}
                      </Text>
                    </View>
                    {question.category && (
                      <View style={styles.categoryBadge}>
                        <Text style={styles.categoryText}>{question.category}</Text>
                      </View>
                    )}
                  </View>
                </View>

                <Text style={styles.questionDescription} numberOfLines={3}>
                  {question.description}
                </Text>

                {question.tags && question.tags.length > 0 && (
                  <View style={styles.tagsContainer}>
                    {question.tags.slice(0, 3).map((tag, tagIndex) => (
                      <View key={tagIndex} style={styles.tagChip}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                )}

                <View style={styles.questionMeta}>
                  {question.timeComplexity && (
                    <Text style={styles.complexityText}>
                      Time: {question.timeComplexity}
                    </Text>
                  )}
                  {question.spaceComplexity && (
                    <Text style={styles.complexityText}>
                      Space: {question.spaceComplexity}
                    </Text>
                  )}
                  {question.frequency && (
                    <Text style={styles.frequencyText}>
                      Frequency: {question.frequency}/10
                    </Text>
                  )}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* HR Questions */}
        {hrQuestions.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <MaterialIcons name="psychology" size={20} color="#F59E0B" />
              <Text style={styles.sectionTitle}>HR Questions</Text>
            </View>
            
            {hrQuestions.map((question, index) => (
              <View key={index} style={styles.hrQuestionCard}>
                <View style={styles.hrQuestionHeader}>
                  <MaterialIcons name="help" size={16} color="#6B7280" />
                  <Text style={styles.hrQuestionText}>{question.question}</Text>
                </View>

                <View style={styles.hrQuestionMeta}>
                  <View style={styles.hrCategoryBadge}>
                    <Text style={styles.hrCategoryText}>{question.category}</Text>
                  </View>
                  <Text style={styles.hrFrequencyText}>
                    Asked {question.frequency || 1}/10 times
                  </Text>
                </View>

                {question.expectedAnswer && (
                  <View style={styles.expectedAnswerSection}>
                    <Text style={styles.expectedAnswerLabel}>💡 Expected Answer:</Text>
                    <Text style={styles.expectedAnswerText} numberOfLines={2}>
                      {question.expectedAnswer}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}

        {codingQuestions.length === 0 && hrQuestions.length === 0 && (
          <View style={styles.emptyState}>
            <MaterialIcons name="quiz" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>No questions available for this role</Text>
          </View>
        )}
      </View>
    );
  };

  const renderReviewsTab = () => {
    const reviews = roleData?.reviews?.items || [];

    return (
      <View style={styles.tabContent}>
        {/* Reviews Summary */}
        <View style={styles.reviewsSummary}>
          <View style={styles.ratingOverview}>
            <Text style={styles.overallRating}>
              {roleData?.reviews?.statistics?.averageRating?.toFixed(1) || '0.0'}
            </Text>
            {renderStarRating(roleData?.reviews?.statistics?.averageRating || 0, 20)}
            <Text style={styles.reviewsCount}>
              Based on {roleData?.reviews?.statistics?.totalReviews || 0} reviews
            </Text>
          </View>

          <TouchableOpacity style={styles.addReviewButton} onPress={handleAddReview}>
            <MaterialIcons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addReviewButtonText}>Add Review</Text>
          </TouchableOpacity>
        </View>

        {/* Rating Distribution */}
        {roleData?.reviews?.statistics?.ratingDistribution && (
          <View style={styles.ratingDistribution}>
            <Text style={styles.distributionTitle}>Rating Breakdown</Text>
            {[5, 4, 3, 2, 1].map(stars => {
              const count = roleData.reviews.statistics.ratingDistribution[stars - 1] || 0;
              const total = roleData.reviews.statistics.totalReviews || 1;
              const percentage = Math.round((count / total) * 100);

              return (
                <View key={stars} style={styles.ratingBar}>
                  <Text style={styles.ratingStars}>{stars}★</Text>
                  <View style={styles.barContainer}>
                    <View style={[styles.barFill, { width: `${percentage}%` }]} />
                  </View>
                  <Text style={styles.ratingCount}>{count}</Text>
                </View>
              );
            })}
          </View>
        )}

        {/* Reviews List */}
        {reviews.length > 0 ? (
          <View style={styles.reviewsList}>
            {reviews.map((review, index) => (
              <ReviewCard 
                key={review._id || index} 
                review={review} 
                onVote={(reviewId, action) => {
                  // Handle voting logic here
                  console.log('Vote:', reviewId, action);
                }}
              />
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <MaterialIcons name="rate-review" size={48} color="#9CA3AF" />
            <Text style={styles.emptyStateText}>No reviews yet</Text>
            <Text style={styles.emptyStateSubtext}>
              Be the first to share your interview experience
            </Text>
          </View>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Role Details</Text>
        </View>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6200ee" />
          <Text style={styles.loadingText}>Loading role details...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!roleData) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Role Details</Text>
        </View>
        
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={48} color="#EF4444" />
          <Text style={styles.errorText}>Failed to load role details</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadRoleDetails}>
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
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
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>{roleName}</Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>{companyName}</Text>
        </View>
        <TouchableOpacity style={styles.headerAction}>
          <MaterialIcons name="bookmark-border" size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        {[
          { key: 'overview', label: 'Overview', icon: 'info' },
          { key: 'interview', label: 'Interview', icon: 'quiz' },
          { key: 'questions', label: 'Questions', icon: 'code' },
          { key: 'reviews', label: 'Reviews', icon: 'star' }
        ].map(tab => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
            onPress={() => setActiveTab(tab.key)}
          >
            <MaterialIcons 
              name={tab.icon} 
              size={16} 
              color={activeTab === tab.key ? '#4F46E5' : '#6B7280'} 
            />
            <Text style={[
              styles.tabText, 
              activeTab === tab.key && styles.activeTabText
            ]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Content */}
      <ScrollView 
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6200ee']}
            tintColor="#6200ee"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {activeTab === 'overview' && renderOverviewTab()}
        {activeTab === 'interview' && renderInterviewTab()}
        {activeTab === 'questions' && renderQuestionsTab()}
        {activeTab === 'reviews' && renderReviewsTab()}
      </ScrollView>

      {/* Add Review Modal */}
      <AddReviewModal
        visible={showAddReview}
        roleId={roleId}
        roleName={roleName}
        companyName={companyName}
        onClose={() => setShowAddReview(false)}
        onSuccess={onReviewSubmitted}
      />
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
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  backButton: {
    padding: 4,
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  headerAction: {
    padding: 4,
    marginLeft: 12,
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 4,
  },
  activeTab: {
    backgroundColor: '#EEF2FF',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#4F46E5',
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  tabContent: {
    padding: 20,
  },
  tabDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  companyCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  companyName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  companyIndustry: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  locationText: {
    fontSize: 12,
    color: '#6B7280',
  },
  websiteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  websiteText: {
    fontSize: 12,
    color: '#4F46E5',
  },
  roleInfoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoItem: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  difficultyBadge: {
    alignSelf: 'flex-start',
  },
  difficultyText: {
    fontSize: 12,
    fontWeight: '600',
  },
  packageCard: {
    backgroundColor: '#ECFDF5',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  packageAmount: {
    fontSize: 20,
    fontWeight: '700',
    color: '#059669',
    marginBottom: 4,
  },
  packagePeriod: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  packageBreakdown: {
    fontSize: 12,
    color: '#059669',
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '22%',
    backgroundColor: '#FFFFFF',
    padding: 12,
    borderRadius: 12,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
  },
  descriptionText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  truncatedText: {
    overflow: 'hidden',
  },
  roundCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  roundHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  roundNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  roundNumberText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  roundInfo: {
    flex: 1,
  },
  roundTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 2,
  },
  roundMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  roundSection: {
    marginBottom: 12,
  },
  roundSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  topicsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  topicChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  topicText: {
    fontSize: 11,
    color: '#6B7280',
  },
  sampleQuestion: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  questionText: {
    fontSize: 13,
    color: '#374151',
    marginBottom: 6,
  },
  questionMeta: {
    flexDirection: 'row',
  },
  questionType: {
    fontSize: 11,
    fontWeight: '500',
  },
  tipsText: {
    fontSize: 13,
    color: '#059669',
    fontStyle: 'italic',
  },
  questionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  questionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  questionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    marginRight: 12,
  },
  questionBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  categoryBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  categoryText: {
    fontSize: 10,
    color: '#6B7280',
    fontWeight: '500',
  },
  questionDescription: {
    fontSize: 13,
    color: '#4B5563',
    lineHeight: 18,
    marginBottom: 12,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  tagChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  tagText: {
    fontSize: 10,
    color: '#4F46E5',
    fontWeight: '500',
  },
  complexityText: {
    fontSize: 11,
    color: '#6B7280',
    marginRight: 12,
  },
  frequencyText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '500',
  },
  hrQuestionCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  hrQuestionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 8,
  },
  hrQuestionText: {
    fontSize: 14,
    color: '#1F2937',
    fontWeight: '600',
    flex: 1,
  },
  hrQuestionMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  hrCategoryBadge: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  hrCategoryText: {
    fontSize: 10,
    color: '#D97706',
    fontWeight: '500',
  },
  hrFrequencyText: {
    fontSize: 11,
    color: '#6B7280',
  },
  expectedAnswerSection: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
  },
  expectedAnswerLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  expectedAnswerText: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
  },
  reviewsSummary: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  ratingOverview: {
    alignItems: 'center',
    marginBottom: 16,
  },
  overallRating: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  starContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginBottom: 4,
  },
  ratingNumber: {
    marginLeft: 8,
    fontWeight: '600',
    color: '#6B7280',
  },
  reviewsCount: {
    fontSize: 12,
    color: '#6B7280',
  },
  addReviewButton: {
    backgroundColor: '#4F46E5',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  addReviewButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  ratingDistribution: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  distributionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  ratingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  ratingStars: {
    fontSize: 12,
    color: '#F59E0B',
    width: 24,
  },
  barContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    backgroundColor: '#F59E0B',
  },
  ratingCount: {
    fontSize: 12,
    color: '#6B7280',
    width: 20,
    textAlign: 'right',
  },
  reviewsList: {
    gap: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    marginVertical: 16,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  emptyStateSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
});

export default RoleDetailsScreen;
