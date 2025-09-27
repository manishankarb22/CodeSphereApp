import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import placementsService from '../api/placementsService';

const ReviewCard = ({ review, onVote, currentUserEmail }) => {
  const [votingState, setVotingState] = useState({
    isVoting: false,
    hasVoted: review.helpfulVotes?.voters?.some(voter => 
      voter.email === currentUserEmail?.toLowerCase().trim()
    ) || false
  });

  const handleVote = async () => {
    if (votingState.isVoting) return;
    
    try {
      setVotingState(prev => ({ ...prev, isVoting: true }));
      
      const action = votingState.hasVoted ? 'remove' : 'add';
      const result = await placementsService.voteOnReview(review._id, currentUserEmail, action);
      
      if (result.success) {
        setVotingState(prev => ({
          isVoting: false,
          hasVoted: !prev.hasVoted
        }));
        
        if (onVote) {
          onVote(review._id, action);
        }
      } else {
        Alert.alert('Error', result.message);
        setVotingState(prev => ({ ...prev, isVoting: false }));
      }
    } catch (error) {
      console.error('Vote error:', error);
      Alert.alert('Error', 'Failed to vote on review');
      setVotingState(prev => ({ ...prev, isVoting: false }));
    }
  };

  const handleReport = () => {
    Alert.alert(
      'Report Review',
      'Why are you reporting this review?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Spam', onPress: () => submitReport('Spam') },
        { text: 'Inappropriate Content', onPress: () => submitReport('Inappropriate Content') },
        { text: 'False Information', onPress: () => submitReport('False Information') },
        { text: 'Other', onPress: () => submitReport('Other') }
      ]
    );
  };

  const submitReport = async (reason) => {
    try {
      const result = await placementsService.reportReview(review._id, {
        reportedBy: currentUserEmail,
        reason,
        description: `Reported for: ${reason}`
      });
      
      if (result.success) {
        Alert.alert('Success', 'Review reported successfully. Thank you for your feedback.');
      } else {
        Alert.alert('Error', result.message);
      }
    } catch (error) {
      console.error('Report error:', error);
      Alert.alert('Error', 'Failed to report review');
    }
  };

  const renderStarRating = (rating) => {
    return (
      <View style={styles.starContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <MaterialIcons
            key={star}
            name="star"
            size={16}
            color={star <= rating ? '#F59E0B' : '#D1D5DB'}
          />
        ))}
      </View>
    );
  };

  const getResultColor = (status) => {
    return placementsService.getResultColor(status);
  };

  const getDifficultyColor = (difficulty) => {
    return placementsService.getDifficultyColor(difficulty);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.userInfo}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {(review.submittedByName || review.submittedByEmail)?.charAt(0).toUpperCase() || '?'}
            </Text>
          </View>
          <View style={styles.userDetails}>
            <Text style={styles.userName}>
              {review.submittedByName || review.submittedByEmail?.split('@')[0] || 'Anonymous'}
            </Text>
            <View style={styles.userMeta}>
              {review.branch && (
                <Text style={styles.metaText}>{review.branch}</Text>
              )}
              {review.passingYear && (
                <Text style={styles.metaText}>Class of {review.passingYear}</Text>
              )}
              {review.batch && (
                <Text style={styles.metaText}>Batch {review.batch}</Text>
              )}
            </View>
          </View>
        </View>
        
        <View style={styles.headerRight}>
          {renderStarRating(review.rating)}
          <Text style={styles.reviewDate}>
            {placementsService.getTimeAgo(review.createdAt)}
          </Text>
        </View>
      </View>

      {/* Review Text */}
      <Text style={styles.reviewText}>{review.reviewText}</Text>

      {/* Interview Experience */}
      {review.interviewExperience && (
        <View style={styles.experienceSection}>
          <Text style={styles.sectionTitle}>Interview Experience</Text>
          <View style={styles.experienceTags}>
            <View style={[styles.experienceTag, { 
              backgroundColor: getDifficultyColor(review.interviewExperience.difficulty) + '20' 
            }]}>
              <Text style={[styles.experienceTagText, { 
                color: getDifficultyColor(review.interviewExperience.difficulty) 
              }]}>
                {review.interviewExperience.difficulty}
              </Text>
            </View>
            
            <View style={styles.experienceTag}>
              <Text style={styles.experienceTagText}>
                {review.interviewExperience.overallExperience}
              </Text>
            </View>
            
            {review.interviewExperience.interviewerBehavior && (
              <View style={styles.experienceTag}>
                <Text style={styles.experienceTagText}>
                  {review.interviewExperience.interviewerBehavior}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* Result */}
      {review.result && (
        <View style={styles.resultSection}>
          <View style={[styles.resultBadge, { backgroundColor: getResultColor(review.result.status) + '20' }]}>
            <MaterialIcons 
              name={review.result.status === 'Selected' ? 'check-circle' : 
                    review.result.status === 'Rejected' ? 'cancel' :
                    review.result.status === 'Waiting' ? 'hourglass-empty' : 'help'}
              size={16} 
              color={getResultColor(review.result.status)} 
            />
            <Text style={[styles.resultText, { color: getResultColor(review.result.status) }]}>
              {review.result.status}
            </Text>
          </View>
          
          {review.result.finalRound && review.result.status === 'Rejected' && (
            <Text style={styles.finalRoundText}>
              Eliminated in {review.result.finalRound} round
            </Text>
          )}
          
          {review.result.offerDetails && review.result.status === 'Selected' && (
            <View style={styles.offerDetails}>
              {review.result.offerDetails.package && (
                <Text style={styles.offerText}>
                  Package: ₹{review.result.offerDetails.package}
                </Text>
              )}
              {review.result.offerDetails.location && (
                <Text style={styles.offerText}>
                  Location: {review.result.offerDetails.location}
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      {/* Preparation Details */}
      {review.preparationDetails && (
        <View style={styles.preparationSection}>
          {review.preparationDetails.preparationTime && (
            <Text style={styles.preparationText}>
              📚 Prepared for {review.preparationDetails.preparationTime} weeks
            </Text>
          )}
          
          {review.preparationDetails.resourcesUsed && review.preparationDetails.resourcesUsed.length > 0 && (
            <View style={styles.resourcesContainer}>
              <Text style={styles.resourcesLabel}>Resources used:</Text>
              <View style={styles.resourcesList}>
                {review.preparationDetails.resourcesUsed.slice(0, 3).map((resource, index) => (
                  <View key={index} style={styles.resourceChip}>
                    <Text style={styles.resourceText}>{resource}</Text>
                  </View>
                ))}
                {review.preparationDetails.resourcesUsed.length > 3 && (
                  <View style={styles.resourceChip}>
                    <Text style={styles.resourceText}>
                      +{review.preparationDetails.resourcesUsed.length - 3}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}
          
          {review.preparationDetails.tips && (
            <View style={styles.tipsContainer}>
              <Text style={styles.tipsLabel}>💡 Preparation Tips:</Text>
              <Text style={styles.tipsText}>{review.preparationDetails.tips}</Text>
            </View>
          )}
        </View>
      )}

      {/* Footer */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.footerButton, votingState.hasVoted && styles.votedButton]}
          onPress={handleVote}
          disabled={votingState.isVoting || !currentUserEmail}
        >
          <MaterialIcons 
            name={votingState.hasVoted ? "thumb-up" : "thumb-up-off-alt"} 
            size={16} 
            color={votingState.hasVoted ? '#4F46E5' : '#6B7280'} 
          />
          <Text style={[
            styles.footerButtonText,
            votingState.hasVoted && styles.votedButtonText
          ]}>
            Helpful ({review.helpfulVotes?.count || 0})
          </Text>
        </TouchableOpacity>

        {review.verification?.isVerified && (
          <View style={styles.verifiedBadge}>
            <MaterialIcons name="verified" size={14} color="#10B981" />
            <Text style={styles.verifiedText}>Verified</Text>
          </View>
        )}

        <TouchableOpacity 
          style={styles.footerButton}
          onPress={handleReport}
        >
          <MaterialIcons name="flag" size={16} color="#6B7280" />
          <Text style={styles.footerButtonText}>Report</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  userInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  userDetails: {
    flex: 1,
  },
  userName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 2,
  },
  userMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  metaText: {
    fontSize: 11,
    color: '#6B7280',
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  starContainer: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  reviewDate: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  reviewText: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 12,
  },
  experienceSection: {
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 6,
  },
  experienceTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  experienceTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  experienceTagText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  resultSection: {
    marginBottom: 12,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    marginBottom: 4,
  },
  resultText: {
    fontSize: 12,
    fontWeight: '600',
  },
  finalRoundText: {
    fontSize: 11,
    color: '#6B7280',
    marginBottom: 4,
  },
  offerDetails: {
    gap: 2,
  },
  offerText: {
    fontSize: 11,
    color: '#059669',
    fontWeight: '500',
  },
  preparationSection: {
    marginBottom: 12,
  },
  preparationText: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 6,
  },
  resourcesContainer: {
    marginBottom: 8,
  },
  resourcesLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 4,
  },
  resourcesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  resourceChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  resourceText: {
    fontSize: 10,
    color: '#4F46E5',
    fontWeight: '500',
  },
  tipsContainer: {
    backgroundColor: '#F9FAFB',
    padding: 8,
    borderRadius: 8,
  },
  tipsLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 4,
  },
  tipsText: {
    fontSize: 11,
    color: '#6B7280',
    lineHeight: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
    paddingTop: 12,
  },
  footerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
  },
  footerButtonText: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
  },
  votedButton: {
    backgroundColor: '#EEF2FF',
    borderRadius: 6,
    paddingHorizontal: 6,
  },
  votedButtonText: {
    color: '#4F46E5',
    fontWeight: '600',
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedText: {
    fontSize: 10,
    color: '#10B981',
    fontWeight: '500',
  },
});

export default ReviewCard;
