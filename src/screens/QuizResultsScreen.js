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
  Share,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, ProgressBar } from 'react-native-paper';
import elearningApi from '../api/elearningApi';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const QuizResultsScreen = ({ route, navigation }) => {
  const { topicId, attemptId, results, topicTitle } = route.params;
  
  console.log('QuizResultsScreen received route params:', {
    topicId,
    attemptId,
    results: JSON.stringify(results, null, 2),
    topicTitle
  });
  
  const [quizResults, setQuizResults] = useState(results ? results.results : null);
  const [attemptData, setAttemptData] = useState(results || null);
  const [loading, setLoading] = useState(!results);
  const [generatingCertificate, setGeneratingCertificate] = useState(false);
  const [certificateUrl, setCertificateUrl] = useState(null);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    console.log('QuizResultsScreen useEffect - results:', results);
    console.log('QuizResultsScreen useEffect - quizResults state:', quizResults);
    console.log('QuizResultsScreen useEffect - loading state:', loading);
    
    if (!results) {
      console.log('No results provided, calling loadResults()');
      loadResults();
    } else {
      console.log('Results provided, calling animateResults()');
      animateResults();
    }
  }, []);

  const loadResults = async () => {
    try {
      setLoading(true);
      
      const response = await elearningApi.getQuizAttemptResults(attemptId);
      
      if (response.success) {
        setAttemptData(response.data);
        setQuizResults(response.data.results);
        animateResults();
        
        // Check if certificate is available
        if (response.data.certificate) {
          setCertificateUrl(response.data.certificate.downloadUrl);
        }
      } else {
        throw new Error(response.message || 'Failed to load results');
      }
    } catch (error) {
      console.error('Error loading results:', error);
      Alert.alert(
        'Error Loading Results',
        'Unable to load quiz results. Please try again.',
        [
          { text: 'Retry', onPress: loadResults },
          { text: 'Go Back', onPress: () => navigation.goBack() }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const animateResults = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();

    // Animate progress bar
    if (quizResults) {
      setTimeout(() => {
        Animated.timing(progressAnim, {
          toValue: quizResults.percentage / 100,
          duration: 1500,
          useNativeDriver: false,
        }).start();
      }, 500);
    }
  };

  const handleGenerateCertificate = async () => {
    if (!quizResults?.passed) {
      Alert.alert(
        'Certificate Not Available',
        'You need to pass the quiz with at least 70% to generate a certificate.'
      );
      return;
    }

    try {
      setGeneratingCertificate(true);
      
      const response = await elearningApi.generateCertificate(attemptId);
      
      if (response.success && response.data.certificateUrl) {
        setCertificateUrl(response.data.certificateUrl);
        Alert.alert(
          'Certificate Generated!',
          'Your certificate has been generated successfully. You can now download or share it.',
          [{ text: 'OK' }]
        );
      } else {
        throw new Error(response.message || 'Failed to generate certificate');
      }
    } catch (error) {
      console.error('Error generating certificate:', error);
      Alert.alert(
        'Certificate Generation Failed',
        'Unable to generate certificate at this time. Please try again later.',
        [{ text: 'OK' }]
      );
    } finally {
      setGeneratingCertificate(false);
    }
  };

  const handleDownloadCertificate = async () => {
    if (!certificateUrl) {
      handleGenerateCertificate();
      return;
    }

    try {
      setGeneratingCertificate(true);
      
      const fileName = `certificate_${attemptId}.pdf`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      // Use mobile-specific download endpoint
      const { API_BASE_URL } = require('../api/config');
      const authService = require('../api/authService').default;
      const token = await authService.getToken();
      
      const downloadUrl = `${API_BASE_URL}/api/elearning/quiz/attempts/${attemptId}/certificate/download`;
      
      console.log('Downloading certificate from mobile endpoint:', downloadUrl);
      console.log('Saving to:', fileUri);
      
      // Download file with proper headers for mobile
      const downloadResult = await FileSystem.downloadAsync(
        downloadUrl,
        fileUri,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/pdf',
            'Cache-Control': 'no-cache'
          }
        }
      );
      
      console.log('Download result:', downloadResult);
      
      if (downloadResult.status === 200) {
        // Verify file exists and has content
        const fileInfo = await FileSystem.getInfoAsync(downloadResult.uri);
        console.log('File info:', fileInfo);
        
        if (!fileInfo.exists || fileInfo.size === 0) {
          throw new Error('Downloaded file is empty or does not exist');
        }
        
        // Verify and fix PDF format if needed
        try {
          const fileContent = await FileSystem.readAsStringAsync(downloadResult.uri, {
            encoding: FileSystem.EncodingType.Base64
          });
          
          // Convert base64 to binary and check if it's a valid PDF
          const binaryString = atob(fileContent.substring(0, 20));
          
          if (!binaryString.startsWith('%PDF')) {
            console.log('File is not in proper PDF format, attempting to fix...');
            
            // The file might be binary data that needs to be written as PDF
            // Read the raw data and write it back as proper PDF
            const rawData = await FileSystem.readAsStringAsync(downloadResult.uri, {
              encoding: FileSystem.EncodingType.UTF8
            });
            
            // Try multiple approaches to convert binary data to PDF
            let conversionSuccess = false;
            
            // Method 1: Check if raw data contains PDF signature
            if (rawData.includes('%PDF')) {
              console.log('📄 Method 1: Raw data contains PDF signature');
              
              // Extract PDF data from raw content
              const pdfStartIndex = rawData.indexOf('%PDF');
              const pdfData = rawData.substring(pdfStartIndex);
              
              // Convert to base64 and write
              const pdfBase64 = btoa(pdfData);
              await FileSystem.writeAsStringAsync(fileUri, pdfBase64, {
                encoding: FileSystem.EncodingType.Base64
              });
              
              conversionSuccess = true;
              console.log('✅ Method 1: PDF conversion successful');
            }
            
            // Method 2: If base64 content is large, it might be valid PDF data
            else if (fileContent.length > 1000) {
              console.log('📄 Method 2: Large base64 content detected');
              
              // Try to decode and check if it contains PDF signature
              try {
                const decodedData = atob(fileContent);
                if (decodedData.includes('%PDF')) {
                  // Re-encode and write
                  const cleanBase64 = btoa(decodedData);
                  await FileSystem.writeAsStringAsync(fileUri, cleanBase64, {
                    encoding: FileSystem.EncodingType.Base64
                  });
                  
                  conversionSuccess = true;
                  console.log('✅ Method 2: PDF conversion successful');
                }
              } catch (decodeError) {
                console.log('⚠️ Method 2: Base64 decode failed, trying method 3');
              }
            }
            
            // Method 3: Treat the entire content as binary PDF data
            if (!conversionSuccess && fileContent.length > 100) {
              console.log('📄 Method 3: Treating as binary PDF data');
              
              // Write the content as-is (it might already be properly encoded)
              await FileSystem.writeAsStringAsync(fileUri, fileContent, {
                encoding: FileSystem.EncodingType.Base64
              });
              
              conversionSuccess = true;
              console.log('✅ Method 3: PDF written as binary data');
            }
            
            if (!conversionSuccess) {
              throw new Error('Unable to convert binary data to valid PDF format - all methods failed');
            }
            
            // Final verification of the converted PDF
            const finalContent = await FileSystem.readAsStringAsync(fileUri, {
              encoding: FileSystem.EncodingType.Base64,
              length: 20
            });
            
            try {
              const finalBinary = atob(finalContent);
              if (!finalBinary.startsWith('%PDF')) {
                console.log('⚠️ PDF header verification failed, but continuing with share attempt');
              } else {
                console.log('✅ PDF format verification successful');
              }
            } catch (verifyError) {
              console.log('⚠️ PDF verification failed, but continuing with share attempt');
            }
          } else {
            console.log('✅ PDF format is already correct');
          }
        } catch (formatError) {
          console.error('PDF format verification/fix error:', formatError);
          // Continue with sharing attempt even if format check fails
        }
        
        // Try to share the file with enhanced mobile options
        if (await Sharing.isAvailableAsync()) {
          console.log('Attempting to share file...');
          
          const shareOptions = {
            mimeType: 'application/pdf',
            dialogTitle: 'Share Your Certificate',
            UTI: 'com.adobe.pdf' // iOS specific PDF identifier
          };
          
          // Add Android-specific options
          if (Platform.OS === 'android') {
            shareOptions.type = 'application/pdf';
          }
          
          await Sharing.shareAsync(downloadResult.uri, shareOptions);
          
          console.log('File shared successfully');
        } else {
          Alert.alert(
            'Certificate Downloaded! 🎉',
            `Your certificate has been saved successfully and is ready to share.\n\nSaved to: ${fileInfo.uri}\nFile size: ${(fileInfo.size / 1024).toFixed(1)} KB`,
            [
              { text: 'OK' },
              {
                text: 'Open Downloads',
                onPress: () => {
                  // Try to open the downloads folder
                  if (Platform.OS === 'android') {
                    Linking.openURL('content://com.android.externalstorage.documents/root/primary/Download');
                  } else {
                    Linking.openURL('shareddocuments://');
                  }
                }
              }
            ]
          );
        }
      } else {
        throw new Error(`Download failed with status: ${downloadResult.status}`);
      }
    } catch (error) {
      console.error('Error downloading certificate:', error);
      
      // Fallback: Try to open the certificate URL directly in browser
      Alert.alert(
        'Download Issue 📱',
        'Having trouble downloading the certificate to your device. Would you like to view it in your browser instead?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'View in Browser',
            onPress: () => {
              const { API_BASE_URL } = require('../api/config');
              const browserUrl = `${API_BASE_URL}/api/elearning/quiz/attempts/${attemptId}/certificate/download`;
              Linking.openURL(browserUrl);
            }
          }
        ]
      );
    } finally {
      setGeneratingCertificate(false);
    }
  };

  const handleShareResults = async () => {
    if (!quizResults) return;

    const shareMessage = `🎉 I just completed the "${topicTitle}" quiz!\n\n` +
      `📊 Score: ${quizResults.correctAnswers}/${quizResults.totalQuestions} (${quizResults.percentage}%)\n` +
      `${quizResults.passed ? '✅ PASSED!' : '❌ Need to retake'}\n\n` +
      `${quizResults.passed ? 'Certificate available! 🏆' : 'Keep learning! 📚'}\n\n` +
      `#elearning #quiz #${topicTitle.replace(/\s+/g, '')}`;

    try {
      await Share.share({
        message: shareMessage,
        title: 'Quiz Results'
      });
    } catch (error) {
      console.error('Error sharing results:', error);
    }
  };

  const handleRetakeQuiz = () => {
    Alert.alert(
      'Retake Quiz',
      'Are you sure you want to retake this quiz? This will start a new attempt.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Retake', 
          onPress: () => {
            navigation.replace('QuizWelcome', { topicId, topicTitle });
          }
        }
      ]
    );
  };

  const getResultColor = () => {
    if (!quizResults) return '#6366F1';
    
    if (quizResults.percentage >= 90) return '#059669'; // Excellent - Green
    if (quizResults.percentage >= 70) return '#10B981'; // Good - Light Green  
    if (quizResults.percentage >= 50) return '#F59E0B'; // Average - Orange
    return '#DC2626'; // Poor - Red
  };

  const getResultMessage = () => {
    if (!quizResults) return '';
    
    if (quizResults.percentage >= 90) {
      return 'Excellent work! Outstanding performance! 🌟';
    } else if (quizResults.percentage >= 70) {
      return 'Great job! You passed the quiz! 🎉';
    } else if (quizResults.percentage >= 50) {
      return 'Good effort! You\'re getting there. 💪';
    } else {
      return 'Keep studying! You can do better. 📚';
    }
  };

  const getGradeIcon = () => {
    if (!quizResults) return 'help-outline';
    
    if (quizResults.percentage >= 90) return 'stars';
    if (quizResults.percentage >= 70) return 'check-circle';
    if (quizResults.percentage >= 50) return 'trending-up';
    return 'trending-down';
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quiz Results</Text>
        </LinearGradient>
        
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6366F1" />
          <Text style={styles.loadingText}>Loading your results...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!quizResults) {
    return (
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Quiz Results</Text>
        </LinearGradient>
        
        <View style={styles.errorContainer}>
          <MaterialIcons name="error-outline" size={64} color="#E0E0E0" />
          <Text style={styles.errorTitle}>Results Not Available</Text>
          <Text style={styles.errorText}>Unable to load quiz results.</Text>
          <TouchableOpacity style={styles.retryButton} onPress={loadResults}>
            <Text style={styles.retryButtonText}>Retry</Text>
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
        <Text style={styles.headerTitle}>Quiz Results</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShareResults}>
          <MaterialIcons name="share" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </LinearGradient>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Main Result Card */}
        <Animated.View
          style={[
            styles.resultCard,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <LinearGradient
            colors={quizResults.passed ? ['#ECFDF5', '#D1FAE5'] : ['#FEF2F2', '#FECACA']}
            style={styles.resultContent}
          >
            <View style={[styles.gradeIconContainer, { backgroundColor: getResultColor() }]}>
              <MaterialIcons
                name={getGradeIcon()}
                size={32}
                color="#FFFFFF"
              />
            </View>
            
            <Text style={styles.resultTitle}>
              {quizResults.passed ? 'Congratulations!' : 'Better Luck Next Time!'}
            </Text>
            
            <Text style={[styles.resultMessage, { color: getResultColor() }]}>
              {getResultMessage()}
            </Text>

            {/* Score Display */}
            <View style={styles.scoreContainer}>
              <Text style={[styles.scorePercentage, { color: getResultColor() }]}>
                {quizResults.percentage}%
              </Text>
              <Text style={styles.scoreDetails}>
                {quizResults.correctAnswers} out of {quizResults.totalQuestions} correct
              </Text>
            </View>

            {/* Progress Bar */}
            <View style={styles.progressContainer}>
              <View style={styles.progressBackground}>
                <Animated.View
                  style={[
                    styles.progressFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                      backgroundColor: getResultColor(),
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressLabel}>
                Passing score: 70%
              </Text>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Performance Breakdown */}
        <Animated.View style={[styles.breakdownCard, { opacity: fadeAnim }]}>
          <Text style={styles.sectionTitle}>Performance Breakdown</Text>
          
          <LinearGradient colors={['#FFFFFF', '#F8FAFC']} style={styles.breakdownContent}>
            <View style={styles.statRow}>
              <View style={styles.statItem}>
                <MaterialIcons name="check-circle" size={20} color="#10B981" />
                <Text style={styles.statLabel}>Correct</Text>
                <Text style={styles.statValue}>{quizResults.correctAnswers}</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialIcons name="cancel" size={20} color="#DC2626" />
                <Text style={styles.statLabel}>Incorrect</Text>
                <Text style={styles.statValue}>
                  {quizResults.totalQuestions - quizResults.correctAnswers}
                </Text>
              </View>
              <View style={styles.statItem}>
                <MaterialIcons name="access-time" size={20} color="#6366F1" />
                <Text style={styles.statLabel}>Time Taken</Text>
                <Text style={styles.statValue}>
                  {quizResults.timeTaken ? `${Math.floor(quizResults.timeTaken / 60)}m` : 'N/A'}
                </Text>
              </View>
            </View>

            {/* Quiz Metadata */}
            <View style={styles.metadataContainer}>
              <View style={styles.metadataRow}>
                <MaterialIcons name="quiz" size={16} color="#64748B" />
                <Text style={styles.metadataText}>
                  Topic: {topicTitle}
                </Text>
              </View>
              <View style={styles.metadataRow}>
                <MaterialIcons name="calendar-today" size={16} color="#64748B" />
                <Text style={styles.metadataText}>
                  Completed: {new Date(quizResults.completedAt || Date.now()).toLocaleDateString()}
                </Text>
              </View>
              {quizResults.aiGenerated && (
                <View style={styles.metadataRow}>
                  <MaterialIcons name="auto-awesome" size={16} color="#64748B" />
                  <Text style={styles.metadataText}>
                    AI-Generated Questions
                  </Text>
                </View>
              )}
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Certificate Section */}
        {quizResults.passed && (
          <Animated.View style={[styles.certificateCard, { opacity: fadeAnim }]}>
            <LinearGradient colors={['#FEF3C7', '#FDE68A']} style={styles.certificateContent}>
              <MaterialIcons name="card-membership" size={32} color="#F59E0B" />
              <Text style={styles.certificateTitle}>🏆 Certificate Available!</Text>
              <Text style={styles.certificateText}>
                You've successfully passed this quiz. Download your certificate to showcase your achievement!
              </Text>
              
              <TouchableOpacity
                style={styles.certificateButton}
                onPress={certificateUrl ? handleDownloadCertificate : handleGenerateCertificate}
                disabled={generatingCertificate}
              >
                <LinearGradient colors={['#F59E0B', '#D97706']} style={styles.certificateButtonGradient}>
                  {generatingCertificate ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <MaterialIcons 
                      name={certificateUrl ? "download" : "create"} 
                      size={20} 
                      color="#FFFFFF" 
                    />
                  )}
                  <Text style={styles.certificateButtonText}>
                    {generatingCertificate
                      ? 'Generating...'
                      : certificateUrl
                      ? 'Download Certificate'
                      : 'Generate Certificate'
                    }
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </Animated.View>
        )}

        {/* Action Buttons */}
        <Animated.View style={[styles.actionSection, { opacity: fadeAnim }]}>
          {!quizResults.passed && (
            <TouchableOpacity style={styles.retakeButton} onPress={handleRetakeQuiz}>
              <LinearGradient colors={['#6366F1', '#4F46E5']} style={styles.retakeButtonGradient}>
                <MaterialIcons name="refresh" size={24} color="#FFFFFF" />
                <Text style={styles.retakeButtonText}>Retake Quiz</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={styles.continueButton}
            onPress={() => navigation.navigate('Topics')}
          >
            <Text style={styles.continueButtonText}>
              {quizResults.passed ? 'Continue Learning' : 'Back to Topics'}
            </Text>
          </TouchableOpacity>

          {/* Additional Actions */}
          <View style={styles.additionalActions}>
            <TouchableOpacity style={styles.actionIconButton} onPress={handleShareResults}>
              <MaterialIcons name="share" size={20} color="#6366F1" />
              <Text style={styles.actionIconText}>Share</Text>
            </TouchableOpacity>
            
            {quizResults.passed && (
              <TouchableOpacity 
                style={styles.actionIconButton}
                onPress={() => navigation.navigate('Profile')}
              >
                <MaterialIcons name="emoji-events" size={20} color="#6366F1" />
                <Text style={styles.actionIconText}>Achievements</Text>
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>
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
    flex: 1,
  },
  shareButton: {
    padding: 4,
  },
  content: {
    flex: 1,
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
  resultCard: {
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  resultContent: {
    padding: 32,
    alignItems: 'center',
  },
  gradeIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  resultTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    marginBottom: 8,
  },
  resultMessage: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 24,
  },
  scoreContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  scorePercentage: {
    fontSize: 48,
    fontWeight: '900',
    lineHeight: 56,
  },
  scoreDetails: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },
  progressBackground: {
    width: '100%',
    height: 8,
    backgroundColor: '#E2E8F0',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  breakdownCard: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 12,
  },
  breakdownContent: {
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  metadataContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingTop: 16,
    gap: 8,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metadataText: {
    fontSize: 14,
    color: '#64748B',
    marginLeft: 8,
  },
  certificateCard: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  certificateContent: {
    padding: 24,
    alignItems: 'center',
  },
  certificateTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#92400E',
    marginTop: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  certificateText: {
    fontSize: 14,
    color: '#A16207',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  certificateButton: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  certificateButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  certificateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  actionSection: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  retakeButton: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  retakeButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    gap: 8,
  },
  retakeButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  continueButton: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 20,
  },
  continueButtonText: {
    fontSize: 16,
    color: '#6366F1',
    fontWeight: '600',
  },
  additionalActions: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 40,
  },
  actionIconButton: {
    alignItems: 'center',
  },
  actionIconText: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '600',
    marginTop: 4,
  },
});

export default QuizResultsScreen;
