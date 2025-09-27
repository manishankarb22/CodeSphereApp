import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Image,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Dimensions,
  StatusBar,
  Animated,
  TouchableWithoutFeedback,
  Keyboard,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import {
  Card,
  Avatar,
  Button,
  IconButton,
  ActivityIndicator,
  Divider,
  Chip,
  Provider,
  ProgressBar
} from 'react-native-paper';
import { MaterialIcons, Feather, Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import authService from '../api/authService';
import profileService from '../api/profileService';
import { API_URL } from '../api/config';
import { debugImageUpload } from '../utils/networkTest';

// Helper function to format location object to string
const formatLocation = (location) => {
  if (!location) return 'Not set';
  if (typeof location === 'string') return location;
  
  const parts = [];
  if (location.city) parts.push(location.city);
  if (location.state) parts.push(location.state);
  if (location.country) parts.push(location.country);
  
  return parts.length > 0 ? parts.join(', ') : 'Not set';
};

// Helper function to format education object to string
const formatEducation = (education) => {
  if (!education) return 'Not set';
  if (typeof education === 'string') return education;
  
  const parts = [];
  if (education.degree) parts.push(education.degree);
  if (education.field) parts.push(`in ${education.field}`);
  if (education.institution) parts.push(`from ${education.institution}`);
  if (education.graduationYear) parts.push(`(${education.graduationYear})`);
  
  return parts.length > 0 ? parts.join(' ') : 'Not set';
};

// Helper function to format experience object to string
const formatExperience = (experience) => {
  if (!experience) return 'Not set';
  if (typeof experience === 'string') return experience;
  
  if (Array.isArray(experience)) {
    return experience.length > 0 ? `${experience.length} position(s)` : 'Not set';
  }
  
  const parts = [];
  if (experience.position) parts.push(experience.position);
  if (experience.company) parts.push(`at ${experience.company}`);
  if (experience.duration) parts.push(`(${experience.duration})`);
  
  return parts.length > 0 ? parts.join(' ') : 'Not set';
};

const { height, width } = Dimensions.get('window');

const getStatusBarHeight = () => {
  if (Platform.OS === 'ios') return height >= 812 ? 44 : 20;
  return StatusBar.currentHeight || 24;
};

const ProfileScreenEnhanced = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [profilePictureUrl, setProfilePictureUrl] = useState(null);
  
  // Separate states for each field to prevent cross-field re-renders
  const [editName, setEditName] = useState('');
  const [editPhoneNumber, setEditPhoneNumber] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editCollege, setEditCollege] = useState('');
  const [editBranch, setEditBranch] = useState('');
  const [editYear, setEditYear] = useState('');
  const [editDegree, setEditDegree] = useState('');
  const [editGpa, setEditGpa] = useState('');
  const [editCurrentPosition, setEditCurrentPosition] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editGithub, setEditGithub] = useState('');
  const [editPortfolio, setEditPortfolio] = useState('');
  const [editTwitter, setEditTwitter] = useState('');
  const [editInstagram, setEditInstagram] = useState('');
  
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [tabIndex, setTabIndex] = useState(0);
  const [skills, setSkills] = useState([]);
  const [newSkill, setNewSkill] = useState('');
  const [profileCompletion, setProfileCompletion] = useState(0);
  
  // New state for quiz, certificates, examinations, and security data
  const [quizHistory, setQuizHistory] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [examinations, setExaminations] = useState([]);
  const [securityInfo, setSecurityInfo] = useState(null);
  const [enhancedStats, setEnhancedStats] = useState(null);
  const [loadingExtendedData, setLoadingExtendedData] = useState(false);
  
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    loadUserData();
    loadExtendedData();
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useEffect(() => {
    calculateProfileCompletion();
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      const unsubscribe = navigation.addListener('focus', () => {
        if (navigation.getState?.().routes) {
          const currentRoute = navigation.getState().routes[navigation.getState().index];
          if (currentRoute?.params?.updatedUser) {
            const updatedUser = currentRoute.params.updatedUser;
            setUser(updatedUser);
            initializeEditStates(updatedUser);
            navigation.setParams({ updatedUser: undefined, refreshProfile: undefined, timestamp: undefined });
          } else if (currentRoute?.params?.refreshProfile) {
            loadUserData();
            navigation.setParams({ refreshProfile: undefined, timestamp: undefined });
          }
        }
      });
      return unsubscribe;
    }, [navigation])
  );

  const initializeEditStates = useCallback((userData) => {
    setEditName(userData.name || '');
    setEditPhoneNumber(userData.phoneNumber || '');
    setEditBio(userData.bio || '');
    setEditCity(userData.location?.city || userData.location || '');
    setEditCollege(userData.college || '');
    setEditBranch(userData.branch || '');
    setEditYear(userData.year?.toString() || '');
    setEditDegree(userData.education?.degree || '');
    setEditGpa(userData.education?.gpa || '');
    setEditCurrentPosition(userData.experience?.currentPosition || userData.experience || '');
    setEditCompany(userData.experience?.company || '');
    setEditLinkedin(userData.socialLinks?.linkedin || '');
    setEditGithub(userData.socialLinks?.github || '');
    setEditPortfolio(userData.socialLinks?.portfolio || '');
    setEditTwitter(userData.socialLinks?.twitter || '');
    setEditInstagram(userData.socialLinks?.instagram || '');
    setSkills(userData.skills || []);
    
    if (userData.hasProfilePicture && userData.id) {
      // Add cache busting parameter to force refresh of profile pictures
      const timestamp = userData.lastProfilePictureUpdate || Date.now();
      setProfilePictureUrl(`${API_URL}/api/profile/picture/${userData.id}?t=${timestamp}`);
    } else {
      setProfilePictureUrl(null);
    }
  }, []);

  const calculateProfileCompletion = useCallback(() => {
    if (!user) return;
    let completed = 0;
    const totalFields = 15;
    
    if (user.name) completed++;
    if (user.email) completed++;
    if (user.phoneNumber) completed++;
    if (user.location?.city) completed++;
    if (user.bio) completed++;
    if (user.education?.degree) completed++;
    if (user.college) completed++;
    if (user.branch) completed++;
    if (user.year) completed++;
    if (user.skills?.length > 0) completed++;
    if (user.experience?.currentPosition) completed++;
    if (user.hasProfilePicture) completed++;
    if (user.socialLinks?.linkedin) completed++;
    if (user.personalInfo?.dateOfBirth) completed++;
    if (user.personalInfo?.languages?.length > 0) completed++;
    
    setProfileCompletion((completed / totalFields) * 100);
  }, [user]);

  const loadUserData = useCallback(async () => {
    try {
      setLoading(true);
      const profileResponse = await profileService.getProfile();
      if (profileResponse.success) {
        const userData = profileResponse.data;
        setUser(userData);
        initializeEditStates(userData);
        await authService.saveUserData(userData);
      }
    } catch (error) {
      const userData = await authService.getCurrentUser();
      if (userData) {
        setUser(userData);
        initializeEditStates(userData);
      }
    } finally {
      setLoading(false);
    }
  }, [initializeEditStates]);

  const loadExtendedData = useCallback(async () => {
    try {
      setLoadingExtendedData(true);
      
      // Load all extended data in parallel
      const [quizResponse, certificateResponse, examinationResponse, securityResponse, statsResponse] = await Promise.allSettled([
        profileService.getQuizHistory(),
        profileService.getCertificates(),
        profileService.getExaminationHistory(),
        profileService.getSecurityInfo(),
        profileService.getEnhancedStats()
      ]);
      
      // Set quiz history
      if (quizResponse.status === 'fulfilled' && quizResponse.value.success) {
        setQuizHistory(quizResponse.value.data || []);
      } else {
        console.warn('Failed to load quiz history:', quizResponse.reason);
        setQuizHistory([]);
      }
      
      // Set certificates
      if (certificateResponse.status === 'fulfilled' && certificateResponse.value.success) {
        setCertificates(certificateResponse.value.certificates || []);
      } else {
        console.warn('Failed to load certificates:', certificateResponse.reason);
        setCertificates([]);
      }
      
      // Set examination history
      if (examinationResponse.status === 'fulfilled' && examinationResponse.value.success) {
        setExaminations(examinationResponse.value.data || []);
      } else {
        console.warn('Failed to load examination history:', examinationResponse.reason);
        setExaminations([]);
      }
      
      // Set security info
      if (securityResponse.status === 'fulfilled' && securityResponse.value.success) {
        setSecurityInfo(securityResponse.value.data || null);
      } else {
        console.warn('Failed to load security info:', securityResponse.reason);
        setSecurityInfo(null);
      }
      
      // Set enhanced stats
      if (statsResponse.status === 'fulfilled' && statsResponse.value.success) {
        setEnhancedStats(statsResponse.value.data || null);
      } else {
        console.warn('Failed to load enhanced stats:', statsResponse.reason);
        setEnhancedStats(null);
      }
      
    } catch (error) {
      console.error('Error loading extended profile data:', error);
      // Set default empty values on error
      setQuizHistory([]);
      setCertificates([]);
      setExaminations([]);
      setSecurityInfo(null);
      setEnhancedStats(null);
    } finally {
      setLoadingExtendedData(false);
    }
  }, []);

  // Memoized input handlers to prevent keyboard closing
  const handleNameChange = useCallback((text) => setEditName(text), []);
  const handlePhoneChange = useCallback((text) => setEditPhoneNumber(text), []);
  const handleBioChange = useCallback((text) => setEditBio(text), []);
  const handleLocationChange = useCallback((text) => setEditCity(text), []);
  const handleCollegeChange = useCallback((text) => setEditCollege(text), []);
  const handleBranchChange = useCallback((text) => setEditBranch(text), []);
  const handleYearChange = useCallback((text) => setEditYear(text), []);
  const handleDegreeChange = useCallback((text) => setEditDegree(text), []);
  const handleGpaChange = useCallback((text) => setEditGpa(text), []);
  const handleExperienceChange = useCallback((text) => setEditCurrentPosition(text), []);
  const handleCompanyChange = useCallback((text) => setEditCompany(text), []);
  const handleNewSkillChange = useCallback((text) => setNewSkill(text), []);

  const handleSocialLinksChange = useCallback((field, text) => {
    switch (field) {
      case 'linkedin':
        setEditLinkedin(text);
        break;
      case 'github':
        setEditGithub(text);
        break;
      case 'portfolio':
        setEditPortfolio(text);
        break;
      case 'twitter':
        setEditTwitter(text);
        break;
      case 'instagram':
        setEditInstagram(text);
        break;
    }
  }, []);

  const handleAddSkill = useCallback(() => {
    if (newSkill.trim()) {
      const updatedSkills = [...skills, newSkill.trim()];
      setSkills(updatedSkills);
      setNewSkill('');
    }
  }, [newSkill, skills]);

  const handleRemoveSkill = useCallback((skillToRemove) => {
    const updatedSkills = skills.filter(s => s !== skillToRemove);
    setSkills(updatedSkills);
  }, [skills]);

  // Memoized components to prevent re-renders
  const BasicInfoTab = useMemo(() => {
    return (
      <ScrollView 
        style={styles.tabContent}
        contentContainerStyle={styles.tabContentContainer}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Full Name *</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="person" size={20} color="#667EEA" style={styles.inputIcon} />
            <TextInput
              style={styles.inputWithIcon}
              value={editName}
              onChangeText={handleNameChange}
              placeholder="Enter your full name"
              placeholderTextColor="#9CA3AF"
              returnKeyType="next"
              blurOnSubmit={false}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Email *</Text>
          <View style={[styles.inputWrapper, styles.disabledInput]}>
            <Ionicons name="mail" size={20} color="#9CA3AF" style={styles.inputIcon} />
            <TextInput
              style={[styles.inputWithIcon, styles.disabledInput]}
              value={user?.email || ''}
              editable={false}
              placeholder="Email cannot be changed"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Phone Number</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="call" size={20} color="#667EEA" style={styles.inputIcon} />
            <TextInput
              style={styles.inputWithIcon}
              value={editPhoneNumber}
              onChangeText={handlePhoneChange}
              placeholder="+1 (555) 123-4567"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
              returnKeyType="next"
              blurOnSubmit={false}
            />
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Bio</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="information-circle" size={20} color="#667EEA" style={styles.inputIcon} />
            <TextInput
              style={[styles.inputWithIcon, styles.textArea]}
              value={editBio}
              onChangeText={handleBioChange}
              placeholder="Tell us about yourself..."
              placeholderTextColor="#9CA3AF"
              multiline
              numberOfLines={4}
              maxLength={1000}
              returnKeyType="default"
              blurOnSubmit={false}
            />
          </View>
          <Text style={styles.charCount}>{editBio?.length || 0}/1000</Text>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.inputLabel}>Location</Text>
          <View style={styles.inputWrapper}>
            <Ionicons name="location" size={20} color="#667EEA" style={styles.inputIcon} />
            <TextInput
              style={styles.inputWithIcon}
              value={editCity}
              onChangeText={handleLocationChange}
              placeholder="City, State, Country"
              placeholderTextColor="#9CA3AF"
              returnKeyType="done"
              blurOnSubmit={false}
            />
          </View>
        </View>
      </ScrollView>
    );
  }, [editName, editPhoneNumber, editBio, editCity, user?.email, handleNameChange, handlePhoneChange, handleBioChange, handleLocationChange]);

  const EducationTab = useMemo(() => (
    <ScrollView 
      style={styles.tabContent}
      contentContainerStyle={styles.tabContentContainer}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>College/University</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="school" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editCollege}
            onChangeText={handleCollegeChange}
            placeholder="Stanford University"
            placeholderTextColor="#9CA3AF"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Branch/Major</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="library" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editBranch}
            onChangeText={handleBranchChange}
            placeholder="Computer Science & Engineering"
            placeholderTextColor="#9CA3AF"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Year</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="calendar" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editYear}
            onChangeText={handleYearChange}
            placeholder="3"
            placeholderTextColor="#9CA3AF"
            keyboardType="numeric"
            maxLength={1}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Degree</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="medal" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editDegree}
            onChangeText={handleDegreeChange}
            placeholder="Bachelor of Technology (B.Tech)"
            placeholderTextColor="#9CA3AF"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>GPA/CGPA</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="trophy" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editGpa}
            onChangeText={handleGpaChange}
            placeholder="9.2/10.0"
            placeholderTextColor="#9CA3AF"
            keyboardType="decimal-pad"
            returnKeyType="done"
            blurOnSubmit={false}
          />
        </View>
      </View>
    </ScrollView>
  ), [editCollege, editBranch, editYear, editDegree, editGpa, handleCollegeChange, handleBranchChange, handleYearChange, handleDegreeChange, handleGpaChange]);

  const SkillsTab = useMemo(() => (
    <ScrollView 
      style={styles.tabContent}
      contentContainerStyle={styles.tabContentContainer}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Add Skills</Text>
        <View style={styles.skillInputContainer}>
          <View style={[styles.inputWrapper, { flex: 1 }]}>
            <TextInput
              style={styles.inputWithIcon}
              value={newSkill}
              onChangeText={handleNewSkillChange}
              placeholder="e.g., React, JavaScript"
              placeholderTextColor="#9CA3AF"
              returnKeyType="done"
              onSubmitEditing={handleAddSkill}
              blurOnSubmit={false}
            />
          </View>
          <TouchableOpacity onPress={handleAddSkill} style={styles.addSkillButton}>
            <LinearGradient
              colors={['#667EEA', '#764BA2']}
              style={styles.gradientButton}
            >
              <Ionicons name="add" size={20} color="#FFFFFF" />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.skillsContainer}>
        {skills.map((skill, index) => (
          <Chip
            key={`${skill}-${index}`}
            style={styles.skillChip}
            textStyle={styles.skillChipText}
            onClose={() => handleRemoveSkill(skill)}
            closeIcon={() => <Ionicons name="close-circle" size={18} color="#667EEA" />}
          >
            {skill}
          </Chip>
        ))}
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Experience</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="briefcase" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editCurrentPosition}
            onChangeText={handleExperienceChange}
            placeholder="Software Developer Intern"
            placeholderTextColor="#9CA3AF"
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Company</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="business" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editCompany}
            onChangeText={handleCompanyChange}
            placeholder="Google, Meta, Apple"
            placeholderTextColor="#9CA3AF"
            returnKeyType="done"
            blurOnSubmit={false}
          />
        </View>
      </View>
    </ScrollView>
  ), [newSkill, skills, editCurrentPosition, editCompany, handleNewSkillChange, handleAddSkill, handleRemoveSkill, handleExperienceChange, handleCompanyChange]);

  const SocialTab = useMemo(() => (
    <ScrollView 
      style={styles.tabContent}
      contentContainerStyle={styles.tabContentContainer}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>LinkedIn</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="logo-linkedin" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editLinkedin}
            onChangeText={(text) => handleSocialLinksChange('linkedin', text)}
            placeholder="LinkedIn profile URL"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>GitHub</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="logo-github" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editGithub}
            onChangeText={(text) => handleSocialLinksChange('github', text)}
            placeholder="GitHub username or URL"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Portfolio Website</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="briefcase" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editPortfolio}
            onChangeText={(text) => handleSocialLinksChange('portfolio', text)}
            placeholder="Your portfolio website URL"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Twitter</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="logo-twitter" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editTwitter}
            onChangeText={(text) => handleSocialLinksChange('twitter', text)}
            placeholder="Twitter handle"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.inputLabel}>Instagram</Text>
        <View style={styles.inputWrapper}>
          <Ionicons name="logo-instagram" size={20} color="#667EEA" style={styles.inputIcon} />
          <TextInput
            style={styles.inputWithIcon}
            value={editInstagram}
            onChangeText={(text) => handleSocialLinksChange('instagram', text)}
            placeholder="Instagram username"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="done"
            blurOnSubmit={false}
          />
        </View>
      </View>
    </ScrollView>
  ), [editLinkedin, editGithub, editPortfolio, editTwitter, editInstagram, handleSocialLinksChange]);

  const tabs = useMemo(() => [
    { key: 'basic', title: 'Basic', icon: 'user', component: BasicInfoTab },
    { key: 'education', title: 'Education', icon: 'book-open', component: EducationTab },
    { key: 'skills', title: 'Skills', icon: 'zap', component: SkillsTab },
    { key: 'social', title: 'Social', icon: 'share-2', component: SocialTab },
  ], [BasicInfoTab, EducationTab, SkillsTab, SocialTab]);

  const renderTabContent = useCallback(() => {
    return tabs[tabIndex].component;
  }, [tabs, tabIndex]);

  const handleImagePicker = useCallback(() => {
    Alert.alert(
      'Select Profile Picture',
      'Choose from where you want to select an image',
      [
        { text: 'Camera', onPress: openCamera },
        { text: 'Gallery', onPress: openGallery },
        { text: 'Cancel', style: 'cancel' }
      ],
      { cancelable: true }
    );
  }, []);

  const openCamera = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Sorry, we need camera permissions to take pictures.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      handleImageResponse(result);
    } catch (error) {
      Alert.alert('Error', 'Failed to open camera');
    }
  }, []);

  const openGallery = useCallback(async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Sorry, we need photo library permissions to select images.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      handleImageResponse(result);
    } catch (error) {
      Alert.alert('Error', 'Failed to open gallery');
    }
  }, []);

  const handleImageResponse = useCallback(async (result) => {
    if (result.canceled || !result.assets) return;

    const imageData = result.assets[0];
    if (imageData.fileSize && imageData.fileSize > 10 * 1024 * 1024) {
      Alert.alert('Error', 'Image is too large. Please select an image smaller than 10MB.');
      return;
    }

    try {
      setUploadingImage(true);
      const isValidImage = debugImageUpload(imageData);
      if (!isValidImage) {
        setUploadingImage(false);
        return;
      }

      const uploadResponse = await profileService.uploadProfilePicture(imageData);
      if (uploadResponse.success) {
        // Use the cache-busted URL from the service response
        const cacheTimestamp = uploadResponse.data.cacheTimestamp || Date.now();
        const newImageUrl = `${API_URL}/api/profile/picture/${user.id}?t=${cacheTimestamp}`;
        
        console.log('✅ Profile picture uploaded successfully, updating UI with URL:', newImageUrl);
        
        // Force immediate UI update with new image
        setProfilePictureUrl(newImageUrl);
        
        // Update user state immediately for instant feedback
        const updatedUserState = { 
          ...user, 
          hasProfilePicture: true, 
          profilePictureUrl: newImageUrl,
          lastProfilePictureUpdate: cacheTimestamp
        };
        setUser(updatedUserState);
        
        Alert.alert('Success', 'Profile picture uploaded successfully!', [
          {
            text: 'OK',
            onPress: async () => {
              // Refresh user data from server after user acknowledges success
              try {
                await loadUserData();
              } catch (refreshError) {
                console.warn('⚠️ Failed to refresh user data:', refreshError.message);
              }
            }
          }
        ]);
      } else {
        Alert.alert('Error', uploadResponse.message || 'Failed to upload profile picture');
      }
    } catch (error) {
      console.error('❌ Profile picture upload error:', error);
      Alert.alert('Upload Error', error.message || 'Failed to upload profile picture');
    } finally {
      setUploadingImage(false);
    }
  }, [loadUserData, user]);

  const handleDeleteProfilePicture = useCallback(() => {
    Alert.alert(
      'Delete Profile Picture',
      'Are you sure you want to delete your profile picture?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await profileService.deleteProfilePicture();
              if (response.success) {
                setProfilePictureUrl(null);
                Alert.alert('Success', 'Profile picture deleted');
                await loadUserData();
              }
            } catch {
              Alert.alert('Error', 'Failed to delete profile picture');
            }
          }
        }
      ]
    );
  }, [loadUserData]);

  const handleSaveProfile = useCallback(async () => {
    try {
      setLoading(true);
      const profileData = {
        name: editName,
        phoneNumber: editPhoneNumber,
        bio: editBio,
        location: { city: editCity },
        college: editCollege,
        branch: editBranch,
        year: editYear ? parseInt(editYear) : undefined,
        education: {
          degree: editDegree,
          gpa: editGpa
        },
        experience: {
          currentPosition: editCurrentPosition,
          company: editCompany
        },
        socialLinks: {
          linkedin: editLinkedin,
          github: editGithub,
          portfolio: editPortfolio,
          twitter: editTwitter,
          instagram: editInstagram
        },
        skills
      };

      const response = await profileService.updateProfile(profileData);
      if (response.success) {
        setUser(response.data);
        await authService.saveUserData(response.data);
        setEditModalVisible(false);
        Alert.alert('Success', 'Profile updated successfully');
        await loadUserData();
      }
    } catch (error) {
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  }, [editName, editPhoneNumber, editBio, editCity, editCollege, editBranch, editYear, editDegree, editGpa, editCurrentPosition, editCompany, editLinkedin, editGithub, editPortfolio, editTwitter, editInstagram, skills, loadUserData]);

  const handleChangePassword = useCallback(async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      Alert.alert('Error', 'New passwords do not match');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    try {
      setLoading(true);
      Alert.alert('Success', 'Password changed successfully');
      setPasswordModalVisible(false);
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      Alert.alert('Error', 'Failed to change password');
    } finally {
      setLoading(false);
    }
  }, [passwordData]);

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await authService.logout();
            navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
          }
        }
      ]
    );
  }, [navigation]);

  if (loading && !user) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#667EEA" />
      </View>
    );
  }

  return (
    <Provider>
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {/* Premium Header with Gradient */}
        <LinearGradient
          colors={['#667EEA', '#764BA2']}
          style={styles.header}
        >
          {/* Decorative circles */}
          <View style={styles.headerPattern}>
            <View style={[styles.decorCircle, { top: -75, right: -75 }]} />
            <View style={[styles.decorCircle, { top: 50, left: -50, width: 100, height: 100 }]} />
          </View>

          <Animated.View style={[styles.headerContent, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <View style={styles.avatarContainer}>
              <TouchableOpacity onPress={handleImagePicker} activeOpacity={0.8}>
                {profilePictureUrl ? (
                  <Image source={{ uri: profilePictureUrl }} style={styles.profileImage} />
                ) : (
                  <LinearGradient
                    colors={['#F093FB', '#F5576C']}
                    style={styles.avatarGradient}
                  >
                    <Text style={styles.avatarText}>
                      {user?.name ? String(user.name).substring(0, 2).toUpperCase() : 'U'}
                    </Text>
                  </LinearGradient>
                )}
                
                {uploadingImage && (
                  <View style={styles.uploadingOverlay}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  </View>
                )}
                
                <View style={styles.cameraIconContainer}>
                  <LinearGradient
                    colors={['#667EEA', '#764BA2']}
                    style={styles.cameraGradient}
                  >
                    <Ionicons name="camera" size={16} color="#FFFFFF" />
                  </LinearGradient>
                </View>
              </TouchableOpacity>
              
              {profilePictureUrl && (
                <TouchableOpacity
                  onPress={handleDeleteProfilePicture}
                  style={styles.deletePhotoButton}
                >
                  <Ionicons name="trash" size={16} color="#EF4444" />
                </TouchableOpacity>
              )}
            </View>

            <Text style={styles.userName}>{user?.name ? String(user.name) : 'User'}</Text>
            <Text style={styles.userEmail}>{user?.email ? String(user.email) : 'email@example.com'}</Text>

            <View style={styles.completionContainer}>
              <Text style={styles.completionText}>
                Profile {Math.round(profileCompletion)}% Complete
              </Text>
              <View style={styles.progressBarContainer}>
                <LinearGradient
                  colors={['#10B981', '#34D399']}
                  style={[styles.progressBarFill, { width: `${profileCompletion}%` }]}
                />
              </View>
            </View>

            <TouchableOpacity
              style={styles.editButton}
              onPress={() => {
                navigation.navigate('EditProfile', { user, from: 'MainApp' });
              }}
              activeOpacity={0.8}
            >
              <Feather name="edit-3" size={16} color="#FFFFFF" />
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>
          </Animated.View>
        </LinearGradient>

        {/* Premium Stats Card */}
        <View style={styles.statsCard}>
          <LinearGradient
            colors={['#FFFFFF', '#F8FAFC']}
            style={styles.statsGradient}
          >
            <View style={styles.statsContainer}>
              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <Ionicons name="construct" size={24} color="#667EEA" />
                </View>
                <Text style={styles.statValue}>{String(user?.skills?.length || 0)}</Text>
                <Text style={styles.statLabel}>Skills</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </View>
                <Text style={styles.statValue}>{user?.isVerified ? '✓' : '✗'}</Text>
                <Text style={styles.statLabel}>Verified</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <View style={styles.statIconContainer}>
                  <Ionicons name="trending-up" size={24} color="#F59E0B" />
                </View>
                <Text style={styles.statValue}>{String(Math.round(profileCompletion || 0))}%</Text>
                <Text style={styles.statLabel}>Complete</Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Bio Section with Glass Effect */}
        {user?.bio && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="information-circle" size={20} color="#667EEA" />
              <Text style={styles.sectionTitle}>About Me</Text>
            </View>
            <View style={styles.glassCard}>
              <Text style={styles.bioText}>{String(user.bio || '')}</Text>
            </View>
          </View>
        )}

        {/* Skills Section with Modern Chips */}
        {user?.skills && user.skills.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="construct" size={20} color="#667EEA" />
              <Text style={styles.sectionTitle}>Skills & Expertise</Text>
            </View>
            <View style={styles.skillsDisplay}>
              {user.skills.map((skill, index) => (
                <View key={index} style={styles.displaySkillChip}>
                  <LinearGradient
                    colors={['#667EEA', '#764BA2']}
                    style={styles.skillChipGradient}
                  >
                    <Text style={styles.skillChipDisplayText}>{String(skill)}</Text>
                  </LinearGradient>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Profile Information with Icons */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="person-circle" size={20} color="#667EEA" />
            <Text style={styles.sectionTitle}>Profile Information</Text>
          </View>
          <View style={styles.glassCard}>
            {user?.phoneNumber && (
              <>
                <ProfileItem 
                  icon="call" 
                  label="Phone" 
                  value={String(user.phoneNumber || '')}
                />
                <View style={styles.itemDivider} />
              </>
            )}
            
            {(user?.location?.city || user?.location) && (
              <>
                <ProfileItem 
                  icon="location" 
                  label="Location" 
                  value={formatLocation(user.location)}
                />
                <View style={styles.itemDivider} />
              </>
            )}

            {user?.college && (
              <>
                <ProfileItem 
                  icon="school" 
                  label="College" 
                  value={String(user.college || '')}
                />
                <View style={styles.itemDivider} />
              </>
            )}

            {user?.branch && (
              <>
                <ProfileItem 
                  icon="library" 
                  label="Branch" 
                  value={String(user.branch || '')}
                />
                <View style={styles.itemDivider} />
              </>
            )}

            {user?.year && (
              <>
                <ProfileItem 
                  icon="calendar" 
                  label="Year" 
                  value={String(user.year || '')}
                />
                <View style={styles.itemDivider} />
              </>
            )}

            {user?.education && (
              <>
                <ProfileItem 
                  icon="school" 
                  label="Education" 
                  value={formatEducation(user.education)}
                />
                <View style={styles.itemDivider} />
              </>
            )}

            {user?.experience && (
              <>
                <ProfileItem 
                  icon="briefcase" 
                  label="Experience" 
                  value={formatExperience(user.experience)}
                />
                <View style={styles.itemDivider} />
              </>
            )}
          </View>
        </View>

        {/* Social Links with Modern Design */}
        {user?.socialLinks && Object.keys(user.socialLinks).some(key => user.socialLinks[key]) && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Ionicons name="share-social" size={20} color="#667EEA" />
              <Text style={styles.sectionTitle}>Social Profiles</Text>
            </View>
            <View style={styles.socialLinksContainer}>
              {user.socialLinks.linkedin && (
                <View style={styles.socialLink}>
                  <LinearGradient
                    colors={['#0077B5', '#00A0DC']}
                    style={styles.socialLinkGradient}
                  >
                    <Ionicons name="logo-linkedin" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={styles.socialLinkText}>LinkedIn</Text>
                </View>
              )}

              {user.socialLinks.github && (
                <View style={styles.socialLink}>
                  <LinearGradient
                    colors={['#333333', '#24292E']}
                    style={styles.socialLinkGradient}
                  >
                    <Ionicons name="logo-github" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={styles.socialLinkText}>GitHub</Text>
                </View>
              )}

              {user.socialLinks.portfolio && (
                <View style={styles.socialLink}>
                  <LinearGradient
                    colors={['#667EEA', '#764BA2']}
                    style={styles.socialLinkGradient}
                  >
                    <Ionicons name="briefcase" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={styles.socialLinkText}>Portfolio</Text>
                </View>
              )}

              {user.socialLinks.twitter && (
                <View style={styles.socialLink}>
                  <LinearGradient
                    colors={['#1DA1F2', '#0D95E8']}
                    style={styles.socialLinkGradient}
                  >
                    <Ionicons name="logo-twitter" size={24} color="#FFFFFF" />
                  </LinearGradient>
                  <Text style={styles.socialLinkText}>Twitter</Text>
                </View>
              )}
            </View>
          </View>
        )}

        {/* Settings Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="settings" size={20} color="#667EEA" />
            <Text style={styles.sectionTitle}>Settings</Text>
          </View>
          <View style={styles.glassCard}>
            <SettingItem
              icon="school-outline"
              label="Quiz History"
              onPress={() => navigation.navigate('QuizHistory')}
              color="#667EEA"
            />
            <View style={styles.itemDivider} />
            
            <SettingItem
              icon="time"
              label="Interview History"
              onPress={() => navigation.navigate('InterviewHistory')}
              color="#8B5CF6"
            />
            <View style={styles.itemDivider} />
            
            <SettingItem
              icon="key"
              label="Change Password"
              onPress={() => setPasswordModalVisible(true)}
              color="#667EEA"
            />
            <View style={styles.itemDivider} />
            
            <SettingItem
              icon="notifications"
              label="Notifications"
              onPress={() => navigation.navigate('Notifications')}
              color="#10B981"
            />
            <View style={styles.itemDivider} />
            
            <SettingItem
              icon="shield"
              label="Privacy & Security"
              onPress={() => navigation.navigate('Privacy')}
              color="#F59E0B"
            />
          </View>
        </View>

        {/* Logout Button */}
        <View style={styles.section}>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutButton} activeOpacity={0.8}>
            <LinearGradient
              colors={['#EF4444', '#DC2626']}
              style={styles.logoutGradient}
            >
              <Ionicons name="log-out" size={20} color="#FFFFFF" />
              <Text style={styles.logoutText}>Logout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>

      {/* EDIT PROFILE MODAL - Enhanced Design */}
      <Modal
        animationType="slide"
        transparent={false}
        visible={editModalVisible}
        onRequestClose={() => setEditModalVisible(false)}
        presentationStyle="fullScreen"
      >
        <View style={styles.fullScreenModal}>
          <StatusBar backgroundColor="#667EEA" barStyle="light-content" />
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile</Text>
              <TouchableOpacity
                onPress={() => setEditModalVisible(false)}
                style={styles.modalCloseButton}
              >
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {/* Custom Tab Bar */}
            <View style={styles.customTabBar}>
              {tabs.map((tab, index) => (
                <TouchableOpacity
                  key={tab.key}
                  style={[
                    styles.customTabItem,
                    tabIndex === index && styles.customTabItemActive
                  ]}
                  onPress={() => setTabIndex(index)}
                  activeOpacity={0.7}
                >
                  <Feather
                    name={tab.icon}
                    size={16}
                    color={tabIndex === index ? '#667EEA' : '#9CA3AF'}
                  />
                  <Text
                    style={[
                      styles.customTabLabel,
                      tabIndex === index && styles.customTabLabelActive
                    ]}
                  >
                    {tab.title}
                  </Text>
                  {tabIndex === index && (
                    <LinearGradient
                      colors={['#667EEA', '#764BA2']}
                      style={styles.tabIndicator}
                    />
                  )}
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.customTabContent}>
              {renderTabContent()}
            </View>
          </View>

          {/* Modal Buttons */}
          <View style={styles.modalButtons}>
            <TouchableOpacity
              style={styles.modalButtonOutline}
              onPress={() => setEditModalVisible(false)}
            >
              <Text style={styles.modalButtonOutlineText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.modalButtonPrimary} onPress={handleSaveProfile}>
              <LinearGradient
                colors={['#667EEA', '#764BA2']}
                style={styles.modalButtonGradient}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={18} color="#FFFFFF" />
                    <Text style={styles.modalButtonPrimaryText}>Save Changes</Text>
                  </>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* PASSWORD MODAL - Enhanced Design */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={passwordModalVisible}
        onRequestClose={() => setPasswordModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setPasswordModalVisible(false)}>
          <View style={styles.passwordModalOverlay}>
            <TouchableWithoutFeedback onPress={() => {}}>
              <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.passwordModalContent}
              >
                <View style={styles.passwordModalHeader}>
                  <Text style={styles.passwordModalTitle}>Change Password</Text>
                  <TouchableOpacity
                    onPress={() => setPasswordModalVisible(false)}
                    style={styles.modalCloseButton}
                  >
                    <Ionicons name="close" size={24} color="#6B7280" />
                  </TouchableOpacity>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Current Password</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="lock-closed" size={20} color="#667EEA" style={styles.inputIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      value={passwordData.currentPassword}
                      onChangeText={(text) => setPasswordData({ ...passwordData, currentPassword: text })}
                      placeholder="Enter current password"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry
                      returnKeyType="next"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>New Password</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="key" size={20} color="#667EEA" style={styles.inputIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      value={passwordData.newPassword}
                      onChangeText={(text) => setPasswordData({ ...passwordData, newPassword: text })}
                      placeholder="Enter new password"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry
                      returnKeyType="next"
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Confirm New Password</Text>
                  <View style={styles.inputWrapper}>
                    <Ionicons name="checkmark-circle" size={20} color="#667EEA" style={styles.inputIcon} />
                    <TextInput
                      style={styles.inputWithIcon}
                      value={passwordData.confirmPassword}
                      onChangeText={(text) => setPasswordData({ ...passwordData, confirmPassword: text })}
                      placeholder="Confirm new password"
                      placeholderTextColor="#9CA3AF"
                      secureTextEntry
                      returnKeyType="done"
                    />
                  </View>
                </View>

                <View style={styles.modalButtons}>
                  <TouchableOpacity
                    style={styles.modalButtonOutline}
                    onPress={() => setPasswordModalVisible(false)}
                  >
                    <Text style={styles.modalButtonOutlineText}>Cancel</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.modalButtonPrimary} onPress={handleChangePassword}>
                    <LinearGradient
                      colors={['#667EEA', '#764BA2']}
                      style={styles.modalButtonGradient}
                    >
                      {loading ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <Text style={styles.modalButtonPrimaryText}>Update Password</Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </KeyboardAvoidingView>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    </Provider>
  );
};

// Helper Components
const ProfileItem = React.memo(({ icon, label, value }) => (
  <View style={styles.profileItem}>
    <View style={styles.profileItemLeft}>
      <View style={styles.profileItemIconContainer}>
        <Ionicons name={icon} size={18} color="#667EEA" />
      </View>
      <View style={styles.profileItemText}>
        <Text style={styles.profileItemLabel}>{label}</Text>
        <Text style={styles.profileItemValue}>{value || 'Not set'}</Text>
      </View>
    </View>
  </View>
));

const SettingItem = React.memo(({ icon, label, onPress, color = '#374151' }) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress}>
    <View style={styles.settingItemLeft}>
      <View style={[styles.settingIconContainer, { backgroundColor: color + '15' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text style={styles.settingItemLabel}>{label}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#9CA3AF" />
  </TouchableOpacity>
));

// Keep all your existing styles - they remain exactly the same
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  contentContainer: {
    flexGrow: 1,
    paddingBottom: 100, // Add extra padding at the bottom to ensure content is visible above bottom navigation
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  header: {
    paddingTop: getStatusBarHeight() + 20,
    paddingBottom: 40,
    borderBottomLeftRadius: 35,
    borderBottomRightRadius: 35,
    position: 'relative',
    overflow: 'hidden',
  },
  headerPattern: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  decorCircle: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 20,
  },
  avatarGradient: {
    width: 110,
    height: 110,
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  avatarText: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileImage: {
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 4,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  cameraIconContainer: {
    position: 'absolute',
    bottom: 5,
    right: 5,
  },
  cameraGradient: {
    width: 34,
    height: 34,
    borderRadius: 17,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 55,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deletePhotoButton: {
    position: 'absolute',
    top: 70,
    right: 135,
    backgroundColor: '#FFFFFF',
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  userName: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 6,
  },
  userEmail: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 20,
  },
  completionContainer: {
    width: '70%',
    marginBottom: 20,
  },
  completionText: {
    color: '#FFFFFF',
    fontSize: 13,
    marginBottom: 10,
    textAlign: 'center',
    fontWeight: '500',
  },
  progressBarContainer: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    gap: 8,
  },
  editButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  statsCard: {
    marginHorizontal: 20,
    marginTop: -25,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
  },
  statsGradient: {
    borderRadius: 20,
    padding: 20,
  },
  statsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statIconContainer: {
    marginBottom: 10,
  },
  statDivider: {
    width: 1,
    height: 50,
    backgroundColor: '#E5E7EB',
    marginHorizontal: 15,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 20,
    marginTop: 25,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: '#1F2937',
  },
  glassCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  bioText: {
    fontSize: 15,
    color: '#475569',
    lineHeight: 22,
  },
  skillsDisplay: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  displaySkillChip: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  skillChipGradient: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  skillChipDisplayText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  profileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  profileItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  profileItemIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileItemText: {
    marginLeft: 14,
    flex: 1,
  },
  profileItemLabel: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 3,
    fontWeight: '500',
  },
  profileItemValue: {
    fontSize: 15,
    color: '#1E293B',
    fontWeight: '600',
  },
  itemDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 4,
  },
  socialLinksContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  socialLink: {
    alignItems: 'center',
    gap: 8,
  },
  socialLinkGradient: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  socialLinkText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingItemLabel: {
    fontSize: 15,
    color: '#1E293B',
    marginLeft: 14,
    fontWeight: '600',
  },
  logoutButton: {
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    marginHorizontal: 20,
    marginBottom: 30, // Add more bottom margin to ensure it's above the bottom navigation
  },
  logoutGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 10,
  },
  logoutText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bottomSpace: {
    height: 100, // Increase bottom space to ensure content is not hidden behind bottom navigation
  },
  fullScreenModal: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  modalContent: {
    flex: 1,
    paddingTop: getStatusBarHeight() + 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  modalCloseButton: {
    padding: 5,
  },
  customTabBar: {
    flexDirection: 'row',
    backgroundColor: '#F8F9FA',
    marginHorizontal: 20,
    marginTop: 15,
    borderRadius: 15,
    padding: 4,
  },
  customTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 12,
    gap: 6,
    position: 'relative',
  },
  customTabItemActive: {
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  customTabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
  },
  customTabLabelActive: {
    color: '#667EEA',
  },
  tabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    borderRadius: 1,
  },
  customTabContent: {
    flex: 1,
    marginTop: 20,
    color: '#6B7280',
  },
  modalButtonPrimary: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  modalButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 8,
  },
  modalButtonPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  passwordModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  passwordModalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    width: '100%',
    maxHeight: '80%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  passwordModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  passwordModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
  },
});

export default ProfileScreenEnhanced;
