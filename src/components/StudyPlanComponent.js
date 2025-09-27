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

const StudyPlanComponent = ({ 
  studyPlan, 
  onPlanComplete, 
  onPlanClose, 
  style 
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState([]);
  const [showDetails, setShowDetails] = useState(false);
  const [selectedStep, setSelectedStep] = useState(null);
  const [planStarted, setPlanStarted] = useState(false);
  
  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  
  useEffect(() => {
    if (studyPlan) {
      animateIn();
    }
  }, [studyPlan]);

  useEffect(() => {
    // Update progress animation
    const progress = completedSteps.length / (studyPlan?.steps?.length || 1);
    Animated.timing(progressAnim, {
      toValue: progress,
      duration: 500,
      useNativeDriver: false,
    }).start();
    
    // Start pulse animation for current step
    if (planStarted && currentStepIndex < (studyPlan?.steps?.length || 0)) {
      startPulseAnimation();
    }
  }, [completedSteps, currentStepIndex, planStarted]);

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

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const handleStartPlan = () => {
    setPlanStarted(true);
    setCurrentStepIndex(0);
  };

  const handleStepComplete = (stepIndex) => {
    if (!completedSteps.includes(stepIndex)) {
      const newCompletedSteps = [...completedSteps, stepIndex];
      setCompletedSteps(newCompletedSteps);
      
      // Move to next step
      if (stepIndex === currentStepIndex && stepIndex < studyPlan.steps.length - 1) {
        setCurrentStepIndex(stepIndex + 1);
      }
      
      // Check if all steps are completed
      if (newCompletedSteps.length === studyPlan.steps.length) {
        setTimeout(() => {
          handlePlanComplete();
        }, 1000);
      }
    }
  };

  const handleStepPress = (step, index) => {
    setSelectedStep({ ...step, index });
    setShowDetails(true);
  };

  const handlePlanComplete = () => {
    if (onPlanComplete) {
      onPlanComplete({
        completedSteps: completedSteps.length,
        totalSteps: studyPlan.steps.length,
        completionPercentage: Math.round((completedSteps.length / studyPlan.steps.length) * 100),
        timeSpent: calculateTimeSpent(),
      });
    }
  };

  const calculateTimeSpent = () => {
    // Simple time calculation - in real app, you'd track actual time
    return completedSteps.length * 15; // 15 minutes per step average
  };

  const getDifficultyColor = (difficulty) => {
    const colors = {
      easy: ['#10B981', '#059669'],
      intermediate: ['#F59E0B', '#D97706'],
      hard: ['#EF4444', '#DC2626']
    };
    return colors[difficulty] || colors.intermediate;
  };

  const getStepIcon = (step, index) => {
    if (completedSteps.includes(index)) {
      return 'check-circle';
    } else if (index === currentStepIndex && planStarted) {
      return 'radio-button-unchecked';
    } else if (index < currentStepIndex) {
      return 'check-circle-outline';
    } else {
      return 'circle';
    }
  };

  const getStepColor = (step, index) => {
    if (completedSteps.includes(index)) {
      return '#10B981';
    } else if (index === currentStepIndex && planStarted) {
      return '#6366F1';
    } else {
      return '#9CA3AF';
    }
  };

  const parseStudyPlan = (planContent) => {
    try {
      // Try to parse as JSON first
      if (typeof planContent === 'object') {
        return planContent;
      }
      
      if (typeof planContent === 'string') {
        try {
          return JSON.parse(planContent);
        } catch {
          // Parse as text format
          return parseTextStudyPlan(planContent);
        }
      }
    } catch (error) {
      console.error('Error parsing study plan:', error);
      return createFallbackPlan();
    }
  };

  const parseTextStudyPlan = (text) => {
    const lines = text.split('\n').filter(line => line.trim());
    const plan = {
      title: 'Personalized Study Plan',
      description: 'Your customized learning journey',
      estimatedDuration: '2-3 weeks',
      difficulty: 'intermediate',
      steps: []
    };

    let currentStep = null;
    
    lines.forEach(line => {
      const trimmed = line.trim();
      if (trimmed.match(/^\d+\./)) {
        // New step
        if (currentStep) {
          plan.steps.push(currentStep);
        }
        currentStep = {
          title: trimmed.replace(/^\d+\.\s*/, ''),
          description: '',
          duration: '30-45 minutes',
          type: 'study',
          resources: []
        };
      } else if (currentStep && trimmed.startsWith('-')) {
        // Sub-point or resource
        currentStep.resources.push(trimmed.replace(/^-\s*/, ''));
      } else if (currentStep && trimmed) {
        // Additional description
        currentStep.description += (currentStep.description ? ' ' : '') + trimmed;
      }
    });
    
    if (currentStep) {
      plan.steps.push(currentStep);
    }
    
    return plan;
  };

  const createFallbackPlan = () => {
    return {
      title: 'Study Plan',
      description: 'A personalized learning plan for your topic',
      estimatedDuration: '1-2 weeks',
      difficulty: 'intermediate',
      steps: [
        {
          title: 'Review Fundamentals',
          description: 'Start with the basic concepts and ensure you have a solid foundation',
          duration: '30 minutes',
          type: 'review',
          resources: ['Read key concepts', 'Watch introductory videos']
        },
        {
          title: 'Practice Exercises',
          description: 'Apply your knowledge with hands-on exercises and examples',
          duration: '45 minutes',
          type: 'practice',
          resources: ['Complete practice problems', 'Try coding exercises']
        },
        {
          title: 'Take Assessment',
          description: 'Test your understanding with a comprehensive quiz',
          duration: '20 minutes',
          type: 'assessment',
          resources: ['Take practice quiz', 'Review incorrect answers']
        }
      ]
    };
  };

  if (!studyPlan) return null;

  const parsedPlan = parseStudyPlan(studyPlan);
  const progressPercentage = Math.round((completedSteps.length / parsedPlan.steps.length) * 100);

  return (
    <Modal
      visible={true}
      animationType="none"
      transparent={true}
      onRequestClose={onPlanClose}
    >
      <Animated.View 
        style={[
          styles.container, 
          style,
          {
            opacity: fadeAnim,
            transform: [{
              translateY: slideAnim
            }]
          }
        ]}
      >
        {/* Header */}
        <LinearGradient
          colors={getDifficultyColor(parsedPlan.difficulty)}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <MaterialIcons name="school" size={24} color="#FFFFFF" />
              <View style={styles.headerInfo}>
                <Text style={styles.headerTitle}>{parsedPlan.title}</Text>
                <Text style={styles.headerSubtitle}>
                  {parsedPlan.estimatedDuration} • {parsedPlan.steps.length} steps
                </Text>
              </View>
            </View>
            
            <TouchableOpacity style={styles.closeButton} onPress={onPlanClose}>
              <MaterialIcons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          {/* Progress Bar */}
          {planStarted && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBar}>
                <Animated.View 
                  style={[
                    styles.progressFill, 
                    { width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0%', '100%']
                    })}
                  ]} 
                />
              </View>
              <Text style={styles.progressText}>
                {progressPercentage}% Complete ({completedSteps.length}/{parsedPlan.steps.length})
              </Text>
            </View>
          )}
        </LinearGradient>

        <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
          {!planStarted ? (
            // Introduction Screen
            <View style={styles.introContainer}>
              <MaterialIcons name="rocket-launch" size={64} color="#6366F1" />
              <Text style={styles.introTitle}>Ready to Start Learning?</Text>
              <Text style={styles.introDescription}>
                {parsedPlan.description}
              </Text>
              
              <View style={styles.planStats}>
                <View style={styles.statItem}>
                  <MaterialIcons name="schedule" size={20} color="#6366F1" />
                  <Text style={styles.statLabel}>Duration</Text>
                  <Text style={styles.statValue}>{parsedPlan.estimatedDuration}</Text>
                </View>
                <View style={styles.statItem}>
                  <MaterialIcons name="trending-up" size={20} color="#8B5CF6" />
                  <Text style={styles.statLabel}>Difficulty</Text>
                  <Text style={styles.statValue}>{parsedPlan.difficulty}</Text>
                </View>
                <View style={styles.statItem}>
                  <MaterialIcons name="list" size={20} color="#EC4899" />
                  <Text style={styles.statLabel}>Steps</Text>
                  <Text style={styles.statValue}>{parsedPlan.steps.length}</Text>
                </View>
              </View>

              <TouchableOpacity style={styles.startButton} onPress={handleStartPlan}>
                <LinearGradient
                  colors={['#6366F1', '#8B5CF6']}
                  style={styles.startButtonGradient}
                >
                  <MaterialIcons name="play-arrow" size={24} color="#FFFFFF" />
                  <Text style={styles.startButtonText}>Start Study Plan</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          ) : (
            // Steps List
            <View style={styles.stepsContainer}>
              {parsedPlan.steps.map((step, index) => (
                <Animated.View 
                  key={index} 
                  style={[
                    styles.stepCard,
                    index === currentStepIndex && planStarted && {
                      transform: [{ scale: pulseAnim }]
                    }
                  ]}
                >
                  <TouchableOpacity
                    style={styles.stepHeader}
                    onPress={() => handleStepPress(step, index)}
                  >
                    <View style={styles.stepLeft}>
                      <MaterialIcons 
                        name={getStepIcon(step, index)}
                        size={24} 
                        color={getStepColor(step, index)}
                      />
                      <View style={styles.stepInfo}>
                        <Text style={[
                          styles.stepTitle,
                          completedSteps.includes(index) && styles.completedStepTitle
                        ]}>
                          {step.title}
                        </Text>
                        <Text style={styles.stepDuration}>{step.duration}</Text>
                      </View>
                    </View>
                    
                    {!completedSteps.includes(index) && (
                      <TouchableOpacity
                        style={styles.completeButton}
                        onPress={() => handleStepComplete(index)}
                      >
                        <MaterialIcons name="check" size={16} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}
                  </TouchableOpacity>
                  
                  <Text style={styles.stepDescription}>{step.description}</Text>
                  
                  {step.resources && step.resources.length > 0 && (
                    <View style={styles.resourcesContainer}>
                      <Text style={styles.resourcesTitle}>Resources:</Text>
                      {step.resources.map((resource, resourceIndex) => (
                        <Text key={resourceIndex} style={styles.resourceItem}>
                          • {resource}
                        </Text>
                      ))}
                    </View>
                  )}
                </Animated.View>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Step Details Modal */}
        {selectedStep && (
          <Modal
            visible={showDetails}
            animationType="slide"
            transparent={true}
            onRequestClose={() => setShowDetails(false)}
          >
            <View style={styles.modalOverlay}>
              <View style={styles.detailsModal}>
                <View style={styles.detailsHeader}>
                  <Text style={styles.detailsTitle}>{selectedStep.title}</Text>
                  <TouchableOpacity
                    style={styles.detailsClose}
                    onPress={() => setShowDetails(false)}
                  >
                    <MaterialIcons name="close" size={24} color="#374151" />
                  </TouchableOpacity>
                </View>
                
                <ScrollView style={styles.detailsContent}>
                  <Text style={styles.detailsDescription}>
                    {selectedStep.description}
                  </Text>
                  
                  <View style={styles.detailsMeta}>
                    <Text style={styles.detailsMetaText}>
                      Duration: {selectedStep.duration}
                    </Text>
                    <Text style={styles.detailsMetaText}>
                      Type: {selectedStep.type}
                    </Text>
                  </View>
                  
                  {selectedStep.resources && (
                    <View style={styles.detailsResources}>
                      <Text style={styles.detailsResourcesTitle}>Resources & Activities:</Text>
                      {selectedStep.resources.map((resource, index) => (
                        <Text key={index} style={styles.detailsResourceItem}>
                          • {resource}
                        </Text>
                      ))}
                    </View>
                  )}
                </ScrollView>
                
                <View style={styles.detailsActions}>
                  {!completedSteps.includes(selectedStep.index) && (
                    <TouchableOpacity
                      style={styles.markCompleteButton}
                      onPress={() => {
                        handleStepComplete(selectedStep.index);
                        setShowDetails(false);
                      }}
                    >
                      <Text style={styles.markCompleteButtonText}>Mark as Complete</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          </Modal>
        )}
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    padding: 20,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  closeButton: {
    padding: 4,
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
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16,
    maxHeight: '70%',
    width: width * 0.9,
  },
  introContainer: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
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
    marginBottom: 32,
  },
  planStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 32,
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 2,
  },
  startButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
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
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  stepsContainer: {
    padding: 20,
  },
  stepCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  stepLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepInfo: {
    marginLeft: 12,
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  completedStepTitle: {
    textDecorationLine: 'line-through',
    color: '#6B7280',
  },
  stepDuration: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  completeButton: {
    backgroundColor: '#10B981',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDescription: {
    fontSize: 14,
    color: '#4B5563',
    lineHeight: 20,
    marginBottom: 8,
  },
  resourcesContainer: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  resourcesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 4,
  },
  resourceItem: {
    fontSize: 12,
    color: '#6B7280',
    marginLeft: 8,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailsModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: width * 0.9,
    maxHeight: '80%',
    overflow: 'hidden',
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  detailsTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  detailsClose: {
    padding: 4,
  },
  detailsContent: {
    flex: 1,
    padding: 20,
  },
  detailsDescription: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 16,
  },
  detailsMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 16,
  },
  detailsMetaText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  detailsResources: {
    marginTop: 16,
  },
  detailsResourcesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  detailsResourceItem: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
    marginLeft: 8,
  },
  detailsActions: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  markCompleteButton: {
    backgroundColor: '#10B981',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  markCompleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default StudyPlanComponent;
