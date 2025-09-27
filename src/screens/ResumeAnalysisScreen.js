import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Dimensions,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import LottieView from 'lottie-react-native';
import resumeAnalysisService from '../api/resumeAnalysisService';

const { width, height } = Dimensions.get('window');

const ResumeAnalysisScreen = ({ navigation }) => {
  const [selectedFile, setSelectedFile] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [analysisHistory, setAnalysisHistory] = useState([]);

  useEffect(() => {
    loadAnalysisHistory();
    requestPermissions();
  }, []);

  const requestPermissions = async () => {
    const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
    const { status: libraryStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (cameraStatus !== 'granted' || libraryStatus !== 'granted') {
      Alert.alert(
        'Permissions Required',
        'Camera and photo library permissions are needed to capture and select resume images.',
        [{ text: 'OK' }]
      );
    }
  };

  const loadAnalysisHistory = async () => {
    try {
      const history = await resumeAnalysisService.getAnalysisHistory();
      setAnalysisHistory(history.slice(0, 3));
    } catch (error) {
      console.error('Error loading analysis history:', error);
    }
  };

  const showUploadOptions = () => {
    Alert.alert(
      'Upload Resume',
      'Choose how you want to upload your resume',
      [
        { text: 'Take Photo', onPress: capturePhoto },
        { text: 'Choose from Gallery', onPress: pickImageFromGallery },
        { text: 'Upload PDF/DOC', onPress: pickDocument },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true }
    );
  };

  const capturePhoto = async () => {
    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
        base64: false,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          type: 'image',
          name: `resume_photo_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          size: asset.fileSize || 0,
        });
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
      Alert.alert('Error', 'Failed to capture photo. Please try again.');
    }
  };

  const pickImageFromGallery = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.8,
        base64: false,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          type: 'image',
          name: asset.fileName || `resume_image_${Date.now()}.jpg`,
          mimeType: asset.mimeType || 'image/jpeg',
          size: asset.fileSize || 0,
        });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          type: 'document',
          name: asset.name,
          mimeType: asset.mimeType,
          size: asset.size,
        });
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document. Please try again.');
    }
  };

  const analyzeResume = async () => {
    if (!selectedFile) {
      Alert.alert('No File Selected', 'Please select a resume file first.');
      return;
    }
    try {
      setIsAnalyzing(true);
      setUploadProgress(0);
      setAnalysisResult(null);
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => Math.min(prev + 10, 90));
      }, 200);
      const analysisData = await resumeAnalysisService.analyzeResume(selectedFile, {
        targetRole: 'Software Developer',
        targetIndustry: 'Technology',
      });
      clearInterval(progressInterval);
      setUploadProgress(100);
      setTimeout(() => {
        setAnalysisResult(analysisData);
        setIsAnalyzing(false);
        loadAnalysisHistory();
      }, 1000);
    } catch (error) {
      console.error('Analysis error:', error);
      setIsAnalyzing(false);
      Alert.alert('Analysis Failed', error.message || 'Failed to analyze resume. Please try again.');
    }
  };

  const removeSelectedFile = () => {
    setSelectedFile(null);
    setAnalysisResult(null);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getGradeColor = (grade) => {
    const colors = {
      'A+': '#10B981',
      A: '#10B981',
      'A-': '#10B981',
      'B+': '#3B82F6',
      B: '#3B82F6',
      'B-': '#3B82F6',
      'C+': '#F59E0B',
      C: '#F59E0B',
      'C-': '#F59E0B',
      D: '#EF4444',
      F: '#EF4444',
    };
    return colors[grade] || '#6B7280';
  };

  const getATSCompatibilityColor = (compatibility) => {
    const colors = {
      excellent: '#10B981',
      good: '#3B82F6',
      fair: '#F59E0B',
      poor: '#EF4444',
      unknown: '#6B7280',
    };
    return colors[compatibility?.toLowerCase()] || '#6B7280';
  };

  const getATSScoreColor = (score) => {
    if (score >= 80) return '#10B981';
    if (score >= 60) return '#3B82F6';
    if (score >= 40) return '#F59E0B';
    return '#EF4444';
  };

  const getATSScoreDescription = (score) => {
    if (score >= 85) return 'Excellent ATS compatibility';
    if (score >= 70) return 'Good ATS compatibility';
    if (score >= 50) return 'Fair ATS compatibility';
    if (score >= 30) return 'Poor ATS compatibility';
    return 'Very poor ATS compatibility';
  };

  const getFormattingScoreDescription = (score) => {
    if (score >= 85) return 'Professional formatting';
    if (score >= 70) return 'Good formatting';
    if (score >= 50) return 'Acceptable formatting';
    if (score >= 30) return 'Poor formatting';
    return 'Needs major formatting fixes';
  };

  const getKeywordDensityStatus = (density) => {
    if (density >= 3 && density <= 5) return 'Optimal';
    if (density >= 2 && density < 3) return 'Low';
    if (density > 5 && density <= 8) return 'High';
    if (density > 8) return 'Too high';
    return 'Too low';
  };

  const handleDeleteAnalysis = (analysisId, filename) => {
    Alert.alert(
      'Delete Analysis',
      `Are you sure you want to delete the analysis for "${filename}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await resumeAnalysisService.deleteAnalysis(analysisId);
              Alert.alert('Success', 'Analysis deleted successfully');
              loadAnalysisHistory();
              if (analysisResult && analysisResult.id === analysisId) {
                setAnalysisResult(null);
              }
            } catch (error) {
              console.error('Error deleting analysis:', error);
              Alert.alert('Error', 'Failed to delete analysis. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleViewAnalysisDetails = async (analysisId) => {
    try {
      console.log('Attempting to view analysis with ID:', analysisId);
      if (!analysisId) {
        Alert.alert('Error', 'Invalid analysis ID');
        return;
      }
      const detailedAnalysis = await resumeAnalysisService.getAnalysisById(analysisId);
      console.log('Detailed analysis loaded:', detailedAnalysis);
      if (!detailedAnalysis) {
        Alert.alert('Error', 'No analysis data found');
        return;
      }
      const transformedAnalysis = {
        id: detailedAnalysis.id,
        filename: detailedAnalysis.filename,
        overall: detailedAnalysis.analysis?.overall || {
          score: 0,
          grade: 'N/A',
          summary: 'Analysis data not available'
        },
        sections: detailedAnalysis.analysis?.sections || {},
        recommendations: detailedAnalysis.analysis?.recommendations || {
          immediate: ['Analysis data not available'],
          longTerm: []
        },
        strengths: detailedAnalysis.analysis?.strengths || ['Analysis data not available'],
        weaknesses: detailedAnalysis.analysis?.weaknesses || ['Analysis data not available'],
        technicalAnalysis: detailedAnalysis.analysis?.technicalAnalysis || {},
        competitiveAnalysis: detailedAnalysis.analysis?.competitiveAnalysis || {},
        industrySpecific: detailedAnalysis.analysis?.industrySpecific || {},
        improvementPlan: detailedAnalysis.analysis?.improvementPlan || {},
        atsAnalysis: detailedAnalysis.atsAnalysis || {
          score: 0,
          compatibility: 'unknown',
          issues: ['ATS analysis not available'],
          improvements: []
        },
        analysisDate: detailedAnalysis.analysisDate
      };
      navigation.navigate('ResumeAnalysisDetails', { analysis: transformedAnalysis });
    } catch (error) {
      console.error('Error fetching analysis details:', error);
      Alert.alert('Error', 'Failed to load analysis details. Please try again.');
    }
  };

  const renderAnalysisCard = (analysis) => (
    <TouchableOpacity
      key={analysis.id}
      style={styles.historyCard}
      onPress={() => handleViewAnalysisDetails(analysis.id)}
      activeOpacity={0.7}
    >
      <View style={styles.historyCardContent}>
        <View style={styles.historyHeader}>
          <View style={styles.fileIconContainer}>
            <MaterialIcons name="description" size={24} color="#6366F1" />
          </View>
          <View style={styles.historyTextContainer}>
            <Text style={styles.historyTitle} numberOfLines={1} ellipsizeMode="tail">
              {analysis.filename || 'Resume Analysis'}
            </Text>
            <Text style={styles.historyDate}>
              {new Date(analysis.date).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric',
                year: 'numeric'
              })}
            </Text>
          </View>
          <View style={styles.scoreContainer}>
            <View style={[styles.gradeChip, { backgroundColor: getGradeColor(analysis.grade) }]}>
              <Text style={styles.gradeText}>{analysis.grade}</Text>
            </View>
            <Text style={styles.historyScore}>{analysis.score || 0}/100</Text>
          </View>
        </View>
        <View style={styles.historyActions}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => handleViewAnalysisDetails(analysis.id)}
          >
            <MaterialIcons name="visibility" size={16} color="#6366F1" />
            <Text style={styles.actionButtonText}>View Details</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.deleteButton]}
            onPress={() => handleDeleteAnalysis(analysis.id, analysis.filename)}
          >
            <MaterialIcons name="delete" size={16} color="#EF4444" />
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <MaterialIcons name="arrow-back-ios" size={22} color="#111827" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Resume Analysis</Text>
          <Text style={styles.headerSubtitle}>AI-Powered Insights</Text>
        </View>
        <TouchableOpacity 
          style={styles.helpButton} 
          onPress={() => Alert.alert('Help', 'Upload your resume and get AI-powered analysis with detailed feedback and improvement suggestions.')}
        >
          <MaterialIcons name="help-outline" size={22} color="#111827" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* AI Banner */}
        <View style={styles.bannerContainer}>
          <View style={styles.banner}>
            <View style={styles.bannerGradient}>
              <View style={styles.bannerIconContainer}>
                <MaterialIcons name="psychology" size={32} color="#6366F1" />
              </View>
              <View style={styles.bannerContent}>
                <View style={styles.bannerBadge}>
                  <MaterialIcons name="flash-on" size={12} color="#6366F1" />
                  <Text style={styles.bannerBadgeText}>AI Powered</Text>
                </View>
                <Text style={styles.bannerTitle}>Advanced Resume Analysis</Text>
                <Text style={styles.bannerSubtitle}>Get detailed feedback with NVIDIA AI technology</Text>
                <View style={styles.featureList}>
                  <View style={styles.featureItem}>
                    <MaterialIcons name="speed" size={14} color="#10B981" />
                    <Text style={styles.featureText}>Instant Results</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <MaterialIcons name="verified" size={14} color="#10B981" />
                    <Text style={styles.featureText}>ATS Compatible</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* Upload Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upload Resume</Text>
          {!selectedFile ? (
            <TouchableOpacity 
              style={styles.uploadArea} 
              onPress={showUploadOptions}
              activeOpacity={0.7}
            >
              <View style={styles.uploadIconContainer}>
                <View style={styles.uploadIconBg} />
                <MaterialIcons name="cloud-upload" size={40} color="#6366F1" />
              </View>
              <Text style={styles.uploadTitle}>Drop your resume here</Text>
              <Text style={styles.uploadSubtitle}>Support for PDF, DOC, DOCX and image formats</Text>
              
              <View style={styles.uploadOptionsDivider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>or choose from</Text>
                <View style={styles.dividerLine} />
              </View>
              
              <View style={styles.uploadOptions}>
                <TouchableOpacity style={styles.uploadOption} onPress={capturePhoto}>
                  <View style={styles.uploadOptionIcon}>
                    <MaterialIcons name="camera-alt" size={24} color="#6366F1" />
                  </View>
                  <Text style={styles.uploadOptionText}>Camera</Text>
                  <Text style={styles.uploadOptionSubtext}>Take photo</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.uploadOption} onPress={pickImageFromGallery}>
                  <View style={styles.uploadOptionIcon}>
                    <MaterialIcons name="photo-library" size={24} color="#6366F1" />
                  </View>
                  <Text style={styles.uploadOptionText}>Gallery</Text>
                  <Text style={styles.uploadOptionSubtext}>Choose image</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.uploadOption} onPress={pickDocument}>
                  <View style={styles.uploadOptionIcon}>
                    <MaterialIcons name="insert-drive-file" size={24} color="#6366F1" />
                  </View>
                  <Text style={styles.uploadOptionText}>Files</Text>
                  <Text style={styles.uploadOptionSubtext}>PDF/DOC</Text>
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          ) : (
            <View style={styles.selectedFileContainer}>
              <View style={styles.selectedFileHeader}>
                <View style={styles.fileInfo}>
                  <View style={styles.fileIconWrapper}>
                    <MaterialIcons
                      name={selectedFile.type === 'image' ? 'image' : 'description'}
                      size={28}
                      color="#6366F1"
                    />
                  </View>
                  <View style={styles.fileDetails}>
                    <Text style={styles.fileName} numberOfLines={1} ellipsizeMode="tail">
                      {selectedFile.name}
                    </Text>
                    <View style={styles.fileMetadata}>
                      <Text style={styles.fileSize}>{formatFileSize(selectedFile.size)}</Text>
                      <View style={styles.fileTypeBadge}>
                        <Text style={styles.fileTypeText}>
                          {selectedFile.type === 'image' ? 'Image' : 'Document'}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>
                <TouchableOpacity onPress={removeSelectedFile} style={styles.removeButton}>
                  <MaterialIcons name="close" size={20} color="#EF4444" />
                </TouchableOpacity>
              </View>

              {selectedFile.type === 'image' && (
                <View style={styles.imagePreviewContainer}>
                  <Image source={{ uri: selectedFile.uri }} style={styles.previewImage} />
                  <View style={styles.imageOverlay}>
                    <MaterialIcons name="zoom-in" size={20} color="#FFFFFF" />
                  </View>
                </View>
              )}

              <TouchableOpacity
                style={[styles.analyzeButton, isAnalyzing && styles.analyzeButtonDisabled]}
                onPress={analyzeResume}
                disabled={isAnalyzing}
                activeOpacity={0.8}
              >
                {isAnalyzing ? (
                  <View style={styles.analyzingContent}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.analyzeButtonText}>
                      {uploadProgress < 100 ? `Processing ${uploadProgress}%` : 'Analyzing with AI...'}
                    </Text>
                  </View>
                ) : (
                  <>
                    <MaterialIcons name="analytics" size={20} color="#FFFFFF" />
                    <Text style={styles.analyzeButtonText}>Start AI Analysis</Text>
                  </>
                )}
              </TouchableOpacity>

              {isAnalyzing && (
                <View style={styles.progressContainer}>
                  <View style={styles.progressBar}>
                    <View style={[styles.progressFill, { width: `${uploadProgress}%` }]} />
                  </View>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Analysis Results */}
        {analysisResult && (
          <View style={styles.section}>
            <View style={styles.resultCard}>
              <View style={styles.resultHeader}>
                <Text style={styles.sectionTitle}>Analysis Results</Text>
                <View style={styles.scoreSection}>
                  <View style={styles.scoreCircle}>
                    <Text style={styles.scoreNumber}>{analysisResult.overall?.score || 0}</Text>
                    <Text style={styles.scoreLabel}>Score</Text>
                    <View style={styles.scoreRing} />
                  </View>
                  <View style={styles.gradeSection}>
                    <Text style={[styles.grade, { color: getGradeColor(analysisResult.overall?.grade) }]}>
                      Grade {analysisResult.overall?.grade || 'N/A'}
                    </Text>
                    <Text style={styles.gradeDescription}>
                      {analysisResult.overall?.summary || 'Analysis completed successfully'}
                    </Text>
                    <View style={styles.gradeBadge}>
                      <MaterialIcons name="trending-up" size={16} color="#10B981" />
                      <Text style={[styles.gradeBadgeText, { color: '#10B981' }]}>Above Average</Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Section Scores */}
              <View style={styles.sectionsContainer}>
                <Text style={styles.sectionsTitle}>Section Breakdown</Text>
                <View style={styles.sectionsGrid}>
                  {Object.entries(analysisResult.sections || {}).map(([key, section]) => (
                    <View key={key} style={styles.sectionScoreCard}>
                      <View style={styles.sectionScoreHeader}>
                        <Text style={styles.sectionName}>
                          {key.charAt(0).toUpperCase() + key.slice(1)}
                        </Text>
                        <Text style={styles.sectionScoreValue}>{section.score || 0}</Text>
                      </View>
                      <View style={styles.sectionScoreBar}>
                        <View style={[styles.sectionScoreFill, { width: `${section.score || 0}%` }]} />
                      </View>
                    </View>
                  ))}
                </View>
              </View>

              {/* Enhanced ATS Analysis */}
              {analysisResult.atsAnalysis && (
                <View style={styles.atsContainer}>
                  <View style={styles.atsHeader}>
                    <View style={styles.atsIconContainer}>
                      <MaterialIcons name="verified-user" size={20} color="#10B981" />
                    </View>
                    <Text style={styles.atsTitle}>ATS Compatibility Analysis</Text>
                    <View style={[styles.atsCompatibilityBadge, 
                      { backgroundColor: getATSCompatibilityColor(analysisResult.atsAnalysis.compatibility) }]}>
                      <Text style={styles.atsCompatibilityText}>
                        {(analysisResult.atsAnalysis.compatibility || 'UNKNOWN').toUpperCase()}
                      </Text>
                    </View>
                  </View>
                  
                  {/* ATS Scores Grid */}
                  <View style={styles.atsScoreGrid}>
                    <View style={styles.atsScoreItem}>
                      <View style={styles.atsScoreHeader}>
                        <Text style={styles.atsScoreLabel}>Overall ATS Score</Text>
                        <Text style={[styles.atsScoreValue, { 
                          color: getATSScoreColor(analysisResult.atsAnalysis.score || 0) 
                        }]}>
                          {analysisResult.atsAnalysis.score || 0}/100
                        </Text>
                      </View>
                      <View style={styles.atsScoreBar}>
                        <View style={[styles.atsScoreFill, { 
                          width: `${analysisResult.atsAnalysis.score || 0}%`,
                          backgroundColor: getATSScoreColor(analysisResult.atsAnalysis.score || 0)
                        }]} />
                      </View>
                      <Text style={styles.atsScoreDescription}>
                        {getATSScoreDescription(analysisResult.atsAnalysis.score || 0)}
                      </Text>
                    </View>
                    
                    <View style={styles.atsScoreItem}>
                      <View style={styles.atsScoreHeader}>
                        <Text style={styles.atsScoreLabel}>Formatting Score</Text>
                        <Text style={[styles.atsScoreValue, { 
                          color: getATSScoreColor(analysisResult.atsAnalysis.formatting?.score || 0) 
                        }]}>
                          {analysisResult.atsAnalysis.formatting?.score || 0}/100
                        </Text>
                      </View>
                      <View style={styles.atsScoreBar}>
                        <View style={[styles.atsScoreFill, { 
                          width: `${analysisResult.atsAnalysis.formatting?.score || 0}%`,
                          backgroundColor: getATSScoreColor(analysisResult.atsAnalysis.formatting?.score || 0)
                        }]} />
                      </View>
                      <Text style={styles.atsScoreDescription}>
                        {getFormattingScoreDescription(analysisResult.atsAnalysis.formatting?.score || 0)}
                      </Text>
                    </View>
                  </View>
                  
                  {/* Keywords Analysis */}
                  <View style={styles.atsKeywordsContainer}>
                    <Text style={styles.atsSubtitle}>Keywords & Content Analysis</Text>
                    
                    <View style={styles.keywordStatsGrid}>
                      <View style={styles.keywordStatCard}>
                        <View style={styles.keywordStatHeader}>
                          <MaterialIcons name="check-circle" size={18} color="#10B981" />
                          <Text style={styles.keywordStatNumber}>
                            {analysisResult.atsAnalysis.keywords?.found?.length || 0}
                          </Text>
                        </View>
                        <Text style={styles.keywordStatLabel}>Keywords Found</Text>
                        <Text style={styles.keywordStatSubtext}>Industry relevant</Text>
                      </View>
                      
                      <View style={styles.keywordStatCard}>
                        <View style={styles.keywordStatHeader}>
                          <MaterialIcons name="error" size={18} color="#EF4444" />
                          <Text style={styles.keywordStatNumber}>
                            {analysisResult.atsAnalysis.keywords?.missing?.length || 0}
                          </Text>
                        </View>
                        <Text style={styles.keywordStatLabel}>Missing Keywords</Text>
                        <Text style={styles.keywordStatSubtext}>To optimize</Text>
                      </View>
                      
                      <View style={styles.keywordStatCard}>
                        <View style={styles.keywordStatHeader}>
                          <MaterialIcons name="analytics" size={18} color="#3B82F6" />
                          <Text style={styles.keywordStatNumber}>
                            {analysisResult.atsAnalysis.keywords?.density || 0}%
                          </Text>
                        </View>
                        <Text style={styles.keywordStatLabel}>Keyword Density</Text>
                        <Text style={styles.keywordStatSubtext}>
                          {getKeywordDensityStatus(analysisResult.atsAnalysis.keywords?.density || 0)}
                        </Text>
                      </View>
                    </View>
                  </View>
                  
                  {/* ATS Issues & Improvements */}
                  {analysisResult.atsAnalysis.issues && analysisResult.atsAnalysis.issues.length > 0 && (
                    <View style={styles.atsIssuesContainer}>
                      <View style={styles.atsIssuesHeader}>
                        <MaterialIcons name="warning" size={16} color="#F59E0B" />
                        <Text style={styles.atsIssuesTitle}>ATS Compatibility Issues</Text>
                      </View>
                      {analysisResult.atsAnalysis.issues.slice(0, 3).map((issue, index) => (
                        <View key={index} style={styles.atsIssueItem}>
                          <View style={styles.atsIssueIcon}>
                            <MaterialIcons name="error-outline" size={14} color="#F59E0B" />
                          </View>
                          <Text style={styles.atsIssueText}>{issue}</Text>
                        </View>
                      ))}
                    </View>
                  )}
                  
                  {/* Platform Info */}
                  <View style={styles.atsPlatformInfo}>
                    <MaterialIcons name="info" size={14} color="#6B7280" />
                    <Text style={styles.atsPlatformText}>
                      Optimized for {(analysisResult.atsAnalysis.platform || 'Workday').charAt(0).toUpperCase() + 
                      (analysisResult.atsAnalysis.platform || 'Workday').slice(1)} ATS
                    </Text>
                  </View>
                </View>
              )}

              {/* Recommendations */}
              {analysisResult.recommendations?.immediate && (
                <View style={styles.recommendationsContainer}>
                  <View style={styles.recommendationsHeader}>
                    <MaterialIcons name="lightbulb" size={20} color="#F59E0B" />
                    <Text style={styles.recommendationsTitle}>Key Improvements</Text>
                  </View>
                  {analysisResult.recommendations.immediate.slice(0, 3).map((rec, index) => (
                    <View key={index} style={styles.recommendationItem}>
                      <View style={styles.recommendationBullet}>
                        <Text style={styles.recommendationNumber}>{index + 1}</Text>
                      </View>
                      <Text style={styles.recommendationText}>{rec}</Text>
                    </View>
                  ))}
                </View>
              )}

              <TouchableOpacity
                style={styles.detailsButton}
                onPress={() => navigation.navigate('ResumeAnalysisDetails', { analysis: analysisResult })}
                activeOpacity={0.8}
              >
                <MaterialIcons name="article" size={18} color="#6366F1" />
                <Text style={styles.detailsButtonText}>View Detailed Report</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Recent Analyses */}
        {analysisHistory.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionTitle}>Recent Analyses</Text>
                <Text style={styles.sectionSubtitle}>Your analysis history</Text>
              </View>
              <TouchableOpacity 
                onPress={() => navigation.navigate('ResumeHistory')} 
                style={styles.viewAllButton}
              >
                <Text style={styles.viewAllText}>View All</Text>
                <MaterialIcons name="arrow-forward-ios" size={14} color="#6366F1" />
              </TouchableOpacity>
            </View>
            <View style={styles.historyContainer}>
              {analysisHistory.map(renderAnalysisCard)}
            </View>
          </View>
        )}

        <View style={styles.bottomSpace} />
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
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
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginTop: 1,
  },
  helpButton: {
    padding: 8,
    marginRight: -8,
    borderRadius: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  bannerContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  banner: {
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  bannerGradient: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  bannerContent: {
    flex: 1,
  },
  bannerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
    marginBottom: 6,
    gap: 4,
  },
  bannerBadgeText: {
    fontSize: 10,
    color: '#6366F1',
    fontWeight: '600',
  },
  bannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 4,
  },
  bannerSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 18,
  },
  featureList: {
    flexDirection: 'row',
    gap: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  featureText: {
    fontSize: 11,
    color: '#10B981',
    fontWeight: '600',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewAllText: {
    fontSize: 13,
    color: '#6366F1',
    fontWeight: '600',
  },
  uploadArea: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 28,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  uploadIconContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  uploadIconBg: {
    position: 'absolute',
    top: -8,
    left: -8,
    right: -8,
    bottom: -8,
    backgroundColor: '#EEF2FF',
    borderRadius: 32,
    opacity: 0.7,
    zIndex: -1,
  },
  uploadTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 6,
  },
  uploadSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 20,
    textAlign: 'center',
    lineHeight: 20,
  },
  uploadOptionsDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  dividerText: {
    fontSize: 11,
    color: '#9CA3AF',
    paddingHorizontal: 12,
    fontWeight: '500',
  },
  uploadOptions: {
    flexDirection: 'row',
    gap: 20,
    width: '100%',
  },
  uploadOption: {
    alignItems: 'center',
    flex: 1,
  },
  uploadOptionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadOptionText: {
    fontSize: 13,
    color: '#111827',
    fontWeight: '600',
    marginBottom: 2,
  },
  uploadOptionSubtext: {
    fontSize: 11,
    color: '#6B7280',
  },
  selectedFileContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  selectedFileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  fileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  fileIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileDetails: {
    flex: 1,
  },
  fileName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  fileMetadata: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fileSize: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  fileTypeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  fileTypeText: {
    fontSize: 10,
    color: '#475569',
    fontWeight: '600',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePreviewContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  previewImage: {
    width: '100%',
    height: 200,
    borderRadius: 12,
    resizeMode: 'contain',
    backgroundColor: '#F8FAFC',
  },
  imageOverlay: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analyzeButton: {
    backgroundColor: '#6366F1',
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 2,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  analyzeButtonDisabled: {
    backgroundColor: '#94A3B8',
  },
  analyzingContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  analyzeButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  progressContainer: {
    marginTop: 12,
  },
  progressBar: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 2,
  },
  resultCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  resultHeader: {
    marginBottom: 24,
  },
  scoreSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
  },
  scoreCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 4,
    borderColor: '#6366F1',
  },
  scoreRing: {
    position: 'absolute',
    width: 98,
    height: 98,
    borderRadius: 49,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    top: -8,
    left: -8,
  },
  scoreNumber: {
    fontSize: 24,
    fontWeight: '800',
    color: '#6366F1',
  },
  scoreLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '600',
    marginTop: 2,
  },
  gradeSection: {
    flex: 1,
  },
  grade: {
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 6,
  },
  gradeDescription: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 10,
  },
  gradeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  gradeBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  sectionsContainer: {
    marginBottom: 24,
  },
  sectionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  sectionsGrid: {
    gap: 12,
  },
  sectionScoreCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 14,
  },
  sectionScoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  sectionName: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '600',
  },
  sectionScoreValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#111827',
  },
  sectionScoreBar: {
    height: 5,
    backgroundColor: '#E2E8F0',
    borderRadius: 2.5,
    overflow: 'hidden',
  },
  sectionScoreFill: {
    height: '100%',
    backgroundColor: '#6366F1',
    borderRadius: 2.5,
  },
  recommendationsContainer: {
    marginBottom: 24,
  },
  recommendationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  recommendationsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  recommendationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 10,
    gap: 10,
  },
  recommendationBullet: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#6366F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recommendationNumber: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  recommendationText: {
    fontSize: 14,
    color: '#374151',
    flex: 1,
    lineHeight: 20,
  },
  detailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 14,
    borderWidth: 2,
    borderColor: '#6366F1',
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
  },
  detailsButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#6366F1',
  },
  historyContainer: {
    gap: 12,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  historyCardContent: {
    padding: 16,
  },
  historyHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  fileIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 2,
  },
  historyDate: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  scoreContainer: {
    alignItems: 'flex-end',
  },
  gradeChip: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 4,
  },
  gradeText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  historyScore: {
    fontSize: 12,
    color: '#6366F1',
    fontWeight: '700',
  },
  historyActions: {
    flexDirection: 'row',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#F8FAFC',
    gap: 4,
    flex: 1,
    justifyContent: 'center',
  },
  deleteButton: {
    backgroundColor: '#FEF2F2',
    flex: 0,
    paddingHorizontal: 10,
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6366F1',
  },
  bottomSpace: {
    height: 30,
  },
  // ATS Analysis Styles
  atsContainer: {
    marginBottom: 24,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  atsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 8,
  },
  atsIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  atsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  atsCompatibilityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  atsCompatibilityText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  atsScoreContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  atsScoreItem: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  atsScoreLabel: {
    fontSize: 11,
    color: '#6B7280',
    fontWeight: '500',
    marginBottom: 6,
  },
  atsScoreValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  atsScoreBar: {
    height: 4,
    backgroundColor: '#F1F5F9',
    borderRadius: 2,
    overflow: 'hidden',
  },
  atsScoreFill: {
    height: '100%',
    borderRadius: 2,
  },
  atsKeywordsContainer: {
    marginBottom: 12,
  },
  atsSubtitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 10,
  },
  keywordStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  keywordStat: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    gap: 6,
  },
  keywordStatText: {
    fontSize: 11,
    color: '#374151',
    fontWeight: '600',
  },
  atsPlatformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  atsPlatformText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
  // Enhanced ATS Analysis Styles
  atsScoreGrid: {
    flexDirection: 'column',
    gap: 12,
    marginBottom: 16,
  },
  atsScoreHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  atsScoreDescription: {
    fontSize: 11,
    color: '#6B7280',
    marginTop: 4,
    fontStyle: 'italic',
  },
  keywordStatsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  keywordStatCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
  },
  keywordStatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 6,
  },
  keywordStatNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#111827',
  },
  keywordStatLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#374151',
    textAlign: 'center',
    marginBottom: 2,
  },
  keywordStatSubtext: {
    fontSize: 9,
    color: '#6B7280',
    textAlign: 'center',
  },
  atsIssuesContainer: {
    backgroundColor: '#FFFBEB',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  atsIssuesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  atsIssuesTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E',
  },
  atsIssueItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 6,
    gap: 8,
  },
  atsIssueIcon: {
    marginTop: 1,
  },
  atsIssueText: {
    fontSize: 12,
    color: '#92400E',
    flex: 1,
    lineHeight: 18,
  },
});

export default ResumeAnalysisScreen;
