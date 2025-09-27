import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import placementsService from '../api/placementsService';

const AddReviewModal = ({ visible, roleId, roleName, companyName, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    submittedByEmail: '',
    submittedByName: '',
    rating: 0,
    reviewText: '',
    batch: '',
    passingYear: '',
    branch: '',
    college: '',
    interviewExperience: {
      difficulty: '',
      overallExperience: '',
      interviewerBehavior: 'Neutral',
      processClarity: 'Clear'
    },
    result: {
      status: '',
      finalRound: '',
      offerDetails: {
        package: '',
        location: ''
      }
    },
    preparationDetails: {
      preparationTime: '',
      resourcesUsed: [],
      tips: ''
    }
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [tempResource, setTempResource] = useState('');

  const steps = [
    { number: 1, title: 'Basic Info', icon: 'person' },
    { number: 2, title: 'Experience', icon: 'quiz' },
    { number: 3, title: 'Result', icon: 'assessment' },
    { number: 4, title: 'Preparation', icon: 'book' }
  ];

  useEffect(() => {
    if (visible) {
      loadUserData();
    }
  }, [visible]);

  const loadUserData = async () => {
    try {
      console.log('Loading user data...');
      const userData = await AsyncStorage.getItem('userData');
      
      if (userData && userData !== 'null' && userData !== 'undefined') {
        try {
          const user = JSON.parse(userData);
          console.log('Retrieved user data:', { email: user?.email, name: user?.name });
          
          // Validate that user object has email property
          if (user && typeof user === 'object') {
            setFormData(prev => ({
              ...prev,
              submittedByEmail: user.email || '',
              submittedByName: user.name || ''
            }));
          } else {
            console.warn('User data is not a valid object:', user);
            setFormData(prev => ({
              ...prev,
              submittedByEmail: '',
              submittedByName: ''
            }));
          }
        } catch (parseError) {
          console.error('Error parsing user data JSON:', parseError);
          setFormData(prev => ({
            ...prev,
            submittedByEmail: '',
            submittedByName: ''
          }));
        }
      } else {
        console.log('No valid user data found in AsyncStorage');
        setFormData(prev => ({
          ...prev,
          submittedByEmail: '',
          submittedByName: ''
        }));
      }
    } catch (error) {
      console.error('Error loading user data:', error);
      // Even if there's an error, we'll set empty strings to avoid validation issues
      setFormData(prev => ({
        ...prev,
        submittedByEmail: '',
        submittedByName: ''
      }));
    }
  };

  const handleRatingPress = (rating) => {
    setFormData(prev => ({ ...prev, rating }));
  };

  const handleAddResource = () => {
    if (tempResource.trim()) {
      setFormData(prev => ({
        ...prev,
        preparationDetails: {
          ...prev.preparationDetails,
          resourcesUsed: [...prev.preparationDetails.resourcesUsed, tempResource.trim()]
        }
      }));
      setTempResource('');
    }
  };

  const handleRemoveResource = (index) => {
    setFormData(prev => ({
      ...prev,
      preparationDetails: {
        ...prev.preparationDetails,
        resourcesUsed: prev.preparationDetails.resourcesUsed.filter((_, i) => i !== index)
      }
    }));
  };

  const validateStep = (step) => {
    switch (step) {
      case 1:
        return formData.submittedByEmail && formData.rating > 0 && formData.reviewText.trim().length >= 10;
      case 2:
        return formData.interviewExperience.difficulty && formData.interviewExperience.overallExperience;
      case 3:
        return formData.result.status && (formData.result.status !== 'Rejected' || formData.result.finalRound);
      case 4:
        return true; // Preparation details are optional
      default:
        return false;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => prev + 1);
    } else {
      Alert.alert('Incomplete Information', 'Please fill in all required fields before proceeding.');
    }
  };

  const handlePrevious = () => {
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) {
      Alert.alert('Incomplete Review', 'Please go back and fill in all required fields.');
      return;
    }

    try {
      setSubmitting(true);

      // Clean up and format form data according to backend expectations
      const cleanFormData = {
        submittedByEmail: formData.submittedByEmail.trim().toLowerCase(),
        submittedByName: formData.submittedByName?.trim() || undefined,
        rating: parseFloat(formData.rating),
        reviewText: formData.reviewText.trim(),
        batch: formData.batch?.trim() || undefined,
        passingYear: formData.passingYear ? parseInt(formData.passingYear) : undefined,
        branch: formData.branch?.trim() || undefined,
        college: formData.college?.trim() || undefined,
        interviewExperience: {
          difficulty: formData.interviewExperience.difficulty,
          overallExperience: formData.interviewExperience.overallExperience,
          interviewerBehavior: formData.interviewExperience.interviewerBehavior || 'Neutral',
          processClarity: formData.interviewExperience.processClarity || 'Clear'
        },
        result: {
          status: formData.result.status,
          finalRound: formData.result.finalRound || undefined,
          offerDetails: {
            package: formData.result.offerDetails.package ? parseFloat(formData.result.offerDetails.package) : undefined,
            location: formData.result.offerDetails.location?.trim() || undefined
          }
        },
        preparationDetails: {
          preparationTime: formData.preparationDetails.preparationTime ? parseInt(formData.preparationDetails.preparationTime) : undefined,
          resourcesUsed: formData.preparationDetails.resourcesUsed || [],
          tips: formData.preparationDetails.tips?.trim() || undefined
        }
      };

      const response = await placementsService.addRoleReview(roleId, cleanFormData);

      if (response.success) {
        Alert.alert('Success', 'Review submitted successfully!', [
          {
            text: 'OK',
            onPress: () => {
              onSuccess && onSuccess();
              resetForm();
            }
          }
        ]);
      } else {
        Alert.alert('Error', response.message || 'Failed to submit review');
      }
    } catch (error) {
      console.error('Submit review error:', error);
      Alert.alert('Error', 'Failed to submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      submittedByEmail: '',
      submittedByName: '',
      rating: 0,
      reviewText: '',
      batch: '',
      passingYear: '',
      branch: '',
      college: '',
      interviewExperience: {
        difficulty: '',
        overallExperience: '',
        interviewerBehavior: 'Neutral',
        processClarity: 'Clear'
      },
      result: {
        status: '',
        finalRound: '',
        offerDetails: {
          package: '',
          location: ''
        }
      },
      preparationDetails: {
        preparationTime: '',
        resourcesUsed: [],
        tips: ''
      }
    });
    setCurrentStep(1);
  };

  const handleClose = () => {
    Alert.alert(
      'Discard Review?',
      'Are you sure you want to close? Your progress will be lost.',
      [
        { text: 'Keep Editing', style: 'cancel' },
        { 
          text: 'Discard', 
          style: 'destructive',
          onPress: () => {
            resetForm();
            onClose();
          }
        }
      ]
    );
  };

  const renderStarRating = () => (
    <View style={styles.ratingContainer}>
      <Text style={styles.ratingLabel}>Overall Rating *</Text>
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity key={star} onPress={() => handleRatingPress(star)}>
            <MaterialIcons
              name="star"
              size={32}
              color={star <= formData.rating ? '#F59E0B' : '#D1D5DB'}
              style={styles.star}
            />
          </TouchableOpacity>
        ))}
      </View>
      <Text style={styles.ratingDescription}>
        {formData.rating === 0 && 'Tap to rate'}
        {formData.rating === 1 && 'Poor'}
        {formData.rating === 2 && 'Fair'}
        {formData.rating === 3 && 'Good'}
        {formData.rating === 4 && 'Very Good'}
        {formData.rating === 5 && 'Excellent'}
      </Text>
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Basic Information</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Email *</Text>
        <View style={[styles.input, styles.disabledInput, { paddingVertical: 12 }]}>
          <Text style={{ color: formData.submittedByEmail ? '#000' : '#999' }}>
            {formData.submittedByEmail || 'No email found'}
          </Text>
        </View>
        {!formData.submittedByEmail && (
          <Text style={styles.errorText}>
            Email is required. Please log out and log back in to refresh your session.
          </Text>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Name (Optional)</Text>
        <TextInput
          style={styles.input}
          value={formData.submittedByName}
          onChangeText={(text) => setFormData(prev => ({ ...prev, submittedByName: text }))}
          placeholder="Your name"
        />
      </View>

      {renderStarRating()}

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Review * (minimum 10 characters)</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.reviewText}
          onChangeText={(text) => setFormData(prev => ({ ...prev, reviewText: text }))}
          placeholder="Share your interview experience..."
          multiline
          numberOfLines={4}
        />
        <Text style={styles.charCount}>
          {formData.reviewText.length}/2000 characters
        </Text>
      </View>

      <View style={styles.inputRow}>
        <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
          <Text style={styles.inputLabel}>Branch</Text>
          <TextInput
            style={styles.input}
            value={formData.branch}
            onChangeText={(text) => setFormData(prev => ({ ...prev, branch: text }))}
            placeholder="e.g. CSE, ECE"
          />
        </View>
        
        <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
          <Text style={styles.inputLabel}>Passing Year</Text>
          <TextInput
            style={styles.input}
            value={formData.passingYear}
            onChangeText={(text) => setFormData(prev => ({ ...prev, passingYear: text }))}
            placeholder="e.g. 2024"
            keyboardType="numeric"
          />
        </View>
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Interview Experience</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Difficulty Level *</Text>
        <View style={styles.optionsRow}>
          {['Easy', 'Medium', 'Hard', 'Expert'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                formData.interviewExperience.difficulty === option && styles.optionButtonSelected,
                { backgroundColor: placementsService.getDifficultyColor(option) + '20' }
              ]}
              onPress={() => setFormData(prev => ({
                ...prev,
                interviewExperience: { ...prev.interviewExperience, difficulty: option }
              }))}
            >
              <Text style={[
                styles.optionText,
                formData.interviewExperience.difficulty === option && styles.optionTextSelected,
                { color: placementsService.getDifficultyColor(option) }
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Overall Experience *</Text>
        <View style={styles.optionsRow}>
          {['Excellent', 'Good', 'Average', 'Poor'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                formData.interviewExperience.overallExperience === option && styles.optionButtonSelected
              ]}
              onPress={() => setFormData(prev => ({
                ...prev,
                interviewExperience: { ...prev.interviewExperience, overallExperience: option }
              }))}
            >
              <Text style={[
                styles.optionText,
                formData.interviewExperience.overallExperience === option && styles.optionTextSelected
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Interviewer Behavior</Text>
        <View style={styles.optionsRow}>
          {['Very Friendly', 'Friendly', 'Neutral', 'Formal'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                formData.interviewExperience.interviewerBehavior === option && styles.optionButtonSelected
              ]}
              onPress={() => setFormData(prev => ({
                ...prev,
                interviewExperience: { ...prev.interviewExperience, interviewerBehavior: option }
              }))}
            >
              <Text style={[
                styles.optionText,
                formData.interviewExperience.interviewerBehavior === option && styles.optionTextSelected
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Interview Result</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Result Status *</Text>
        <View style={styles.optionsRow}>
          {['Selected', 'Rejected', 'Waiting', 'Not Disclosed'].map((option) => (
            <TouchableOpacity
              key={option}
              style={[
                styles.optionButton,
                formData.result.status === option && styles.optionButtonSelected,
                { backgroundColor: placementsService.getResultColor(option) + '20' }
              ]}
              onPress={() => setFormData(prev => ({
                ...prev,
                result: { ...prev.result, status: option, finalRound: '' }
              }))}
            >
              <Text style={[
                styles.optionText,
                formData.result.status === option && styles.optionTextSelected,
                { color: placementsService.getResultColor(option) }
              ]}>
                {option}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {formData.result.status === 'Rejected' && (
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Final Round *</Text>
          <View style={styles.optionsRow}>
            {['Online Test', 'Technical', 'Coding', 'TR', 'HR'].map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.optionButton,
                  formData.result.finalRound === option && styles.optionButtonSelected
                ]}
                onPress={() => setFormData(prev => ({
                  ...prev,
                  result: { ...prev.result, finalRound: option }
                }))}
              >
                <Text style={[
                  styles.optionText,
                  formData.result.finalRound === option && styles.optionTextSelected
                ]}>
                  {option}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}

      {formData.result.status === 'Selected' && (
        <View>
          <View style={styles.inputRow}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.inputLabel}>Package (LPA)</Text>
              <TextInput
                style={styles.input}
                value={formData.result.offerDetails.package}
                onChangeText={(text) => setFormData(prev => ({
                  ...prev,
                  result: {
                    ...prev.result,
                    offerDetails: { ...prev.result.offerDetails, package: text }
                  }
                }))}
                placeholder="e.g. 12.5"
                keyboardType="decimal-pad"
              />
            </View>
            
            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.inputLabel}>Location</Text>
              <TextInput
                style={styles.input}
                value={formData.result.offerDetails.location}
                onChangeText={(text) => setFormData(prev => ({
                  ...prev,
                  result: {
                    ...prev.result,
                    offerDetails: { ...prev.result.offerDetails, location: text }
                  }
                }))}
                placeholder="e.g. Bangalore"
              />
            </View>
          </View>
        </View>
      )}
    </View>
  );

  const renderStep4 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.stepTitle}>Preparation Details</Text>
      
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Preparation Time (weeks)</Text>
        <TextInput
          style={styles.input}
          value={formData.preparationDetails.preparationTime}
          onChangeText={(text) => setFormData(prev => ({
            ...prev,
            preparationDetails: { ...prev.preparationDetails, preparationTime: text }
          }))}
          placeholder="e.g. 4"
          keyboardType="numeric"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Resources Used</Text>
        <View style={styles.addResourceContainer}>
          <TextInput
            style={[styles.input, { flex: 1, marginRight: 8 }]}
            value={tempResource}
            onChangeText={setTempResource}
            placeholder="e.g. LeetCode, GeeksforGeeks"
            onSubmitEditing={handleAddResource}
          />
          <TouchableOpacity style={styles.addButton} onPress={handleAddResource}>
            <MaterialIcons name="add" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        
        {formData.preparationDetails.resourcesUsed.length > 0 && (
          <View style={styles.resourcesList}>
            {formData.preparationDetails.resourcesUsed.map((resource, index) => (
              <View key={index} style={styles.resourceChip}>
                <Text style={styles.resourceText}>{resource}</Text>
                <TouchableOpacity onPress={() => handleRemoveResource(index)}>
                  <MaterialIcons name="close" size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Preparation Tips</Text>
        <TextInput
          style={[styles.input, styles.textArea]}
          value={formData.preparationDetails.tips}
          onChangeText={(text) => setFormData(prev => ({
            ...prev,
            preparationDetails: { ...prev.preparationDetails, tips: text }
          }))}
          placeholder="Share your preparation tips for future candidates..."
          multiline
          numberOfLines={3}
        />
      </View>
    </View>
  );

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {steps.map((step) => (
        <View key={step.number} style={styles.stepIndicatorItem}>
          <View style={[
            styles.stepCircle,
            currentStep === step.number && styles.stepCircleActive,
            currentStep > step.number && styles.stepCircleCompleted
          ]}>
            <MaterialIcons 
              name={currentStep > step.number ? "check" : step.icon} 
              size={16} 
              color={currentStep >= step.number ? "#FFFFFF" : "#9CA3AF"} 
            />
          </View>
          <Text style={[
            styles.stepLabel,
            currentStep >= step.number && styles.stepLabelActive
          ]}>
            {step.title}
          </Text>
          {step.number < steps.length && (
            <View style={[
              styles.stepConnector,
              currentStep > step.number && styles.stepConnectorCompleted
            ]} />
          )}
        </View>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <KeyboardAvoidingView 
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
            <MaterialIcons name="close" size={24} color="#1F2937" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Add Review</Text>
            <Text style={styles.headerSubtitle}>{roleName} at {companyName}</Text>
          </View>
          <View style={styles.placeholder} />
        </View>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Content */}
        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}
          {currentStep === 4 && renderStep4()}
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          {currentStep > 1 && (
            <TouchableOpacity style={styles.secondaryButton} onPress={handlePrevious}>
              <Text style={styles.secondaryButtonText}>Previous</Text>
            </TouchableOpacity>
          )}
          
          <View style={styles.footerSpacer} />
          
          {currentStep < steps.length ? (
            <TouchableOpacity 
              style={[styles.primaryButton, !validateStep(currentStep) && styles.disabledButton]}
              onPress={handleNext}
              disabled={!validateStep(currentStep)}
            >
              <Text style={styles.primaryButtonText}>Next</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity 
              style={[styles.primaryButton, submitting && styles.disabledButton]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryButtonText}>Submit Review</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  placeholder: {
    width: 32,
  },
  stepIndicator: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  stepIndicatorItem: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#4F46E5',
  },
  stepCircleCompleted: {
    backgroundColor: '#10B981',
  },
  stepLabel: {
    fontSize: 10,
    color: '#9CA3AF',
    fontWeight: '500',
    textAlign: 'center',
  },
  stepLabelActive: {
    color: '#4F46E5',
    fontWeight: '600',
  },
  stepConnector: {
    position: 'absolute',
    top: 16,
    right: -50,
    width: 100,
    height: 1,
    backgroundColor: '#E5E7EB',
    zIndex: -1,
  },
  stepConnectorCompleted: {
    backgroundColor: '#10B981',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  stepContent: {
    paddingBottom: 20,
  },
  stepTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#FFFFFF',
  },
  disabledInput: {
    backgroundColor: '#F3F4F6',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    minHeight: 48,
    justifyContent: 'center',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: 4,
    marginLeft: 4,
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: 11,
    color: '#9CA3AF',
    textAlign: 'right',
    marginTop: 4,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  ratingContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  ratingLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  star: {
    padding: 4,
  },
  ratingDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  optionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  optionButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  optionButtonSelected: {
    borderColor: '#4F46E5',
    backgroundColor: '#EEF2FF',
  },
  optionText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  optionTextSelected: {
    color: '#4F46E5',
    fontWeight: '600',
  },
  addResourceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    backgroundColor: '#4F46E5',
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourcesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  resourceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  resourceText: {
    fontSize: 12,
    color: '#4F46E5',
    fontWeight: '500',
  },
  footer: {
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  footerSpacer: {
    flex: 1,
  },
  primaryButton: {
    backgroundColor: '#4F46E5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    minWidth: 100,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  secondaryButtonText: {
    color: '#374151',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
});

export default AddReviewModal;
