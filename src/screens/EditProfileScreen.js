import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  TextInput,
  KeyboardAvoidingView,
  Alert,
  StatusBar,
  Dimensions,
  Animated,
  Keyboard,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import authService from '../api/authService';
import profileService from '../api/profileService';

const { width } = Dimensions.get('window');

// MEMOIZED FormInput Component to prevent re-renders
const FormInput = React.memo(({
  label,
  value,
  onChangeText,
  disabled,
  icon,
  multiline = false,
  keyboardType = 'default',
  placeholder,
  autoCapitalize = 'words',
  maxLength,
  required = false
}) => {
  const [isFocused, setIsFocused] = useState(false);
  
  const handleFocus = useCallback(() => setIsFocused(true), []);
  const handleBlur = useCallback(() => setIsFocused(false), []);
  
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>
        {label} {required && <Text style={styles.required}>*</Text>}
      </Text>
      <View style={[
        styles.inputWrapper,
        isFocused && styles.inputWrapperFocused,
        disabled && styles.inputWrapperDisabled
      ]}>
        {icon && (
          <Ionicons 
            name={icon} 
            size={20} 
            color={isFocused ? '#6C5CE7' : '#A8A8A8'} 
            style={styles.inputIcon} 
          />
        )}
        <TextInput
          style={[
            styles.input,
            multiline && styles.textArea,
            disabled && styles.disabledInput
          ]}
          value={value}
          onChangeText={onChangeText}
          editable={!disabled}
          multiline={multiline}
          keyboardType={keyboardType}
          placeholder={placeholder}
          autoCapitalize={autoCapitalize}
          maxLength={maxLength}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor="#A8A8A8"
          blurOnSubmit={false}
          returnKeyType={multiline ? 'default' : 'done'}
          enablesReturnKeyAutomatically={false}
          underlineColorAndroid="transparent"
        />
      </View>
    </View>
  );
});

// MEMOIZED FormSwitch Component
const FormSwitch = React.memo(({ label, value, onValueChange, description }) => (
  <View style={styles.switchGroup}>
    <View style={styles.switchContent}>
      <Text style={styles.switchLabel}>{label}</Text>
      {description && <Text style={styles.switchDescription}>{description}</Text>}
    </View>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#E2E8F0', true: '#A78BFA' }}
      thumbColor={value ? '#6C5CE7' : '#CBD5E0'}
      ios_backgroundColor="#E2E8F0"
    />
  </View>
));

const EditProfileScreen = ({ navigation, route }) => {
  const { user } = route.params;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [loading, setLoading] = useState(false);
  const [tabIndex, setTabIndex] = useState(0);
  const [skills, setSkills] = useState(user?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [editedProfile, setEditedProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phoneNumber: user?.phoneNumber || '',
    bio: user?.bio || '',
    college: user?.college || '',
    branch: user?.branch || '',
    year: user?.year || '',
    location: {
      city: user?.location?.city || '',
      state: user?.location?.state || '',
      country: user?.location?.country || '',
      zipCode: user?.location?.zipCode || '',
    },
    education: {
      degree: user?.education?.degree || '',
      field: user?.education?.field || '',
      institution: user?.education?.institution || '',
      graduationYear: user?.education?.graduationYear || '',
      gpa: user?.education?.gpa || '',
    },
    experience: {
      currentPosition: user?.experience?.currentPosition || '',
      company: user?.experience?.company || '',
      yearsOfExperience: user?.experience?.yearsOfExperience || '',
      industry: user?.experience?.industry || '',
      workType: user?.experience?.workType || 'full-time',
    },
    contactInfo: {
      alternateEmail: user?.contactInfo?.alternateEmail || '',
      emergencyContact: {
        name: user?.contactInfo?.emergencyContact?.name || '',
        phone: user?.contactInfo?.emergencyContact?.phone || '',
        relationship: user?.contactInfo?.emergencyContact?.relationship || '',
      },
    },
    socialLinks: {
      linkedin: user?.socialLinks?.linkedin || '',
      github: user?.socialLinks?.github || '',
      twitter: user?.socialLinks?.twitter || '',
      instagram: user?.socialLinks?.instagram || '',
      facebook: user?.socialLinks?.facebook || '',
      portfolio: user?.socialLinks?.portfolio || '',
      personalWebsite: user?.socialLinks?.personalWebsite || '',
      youtube: user?.socialLinks?.youtube || '',
    },
    preferences: {
      emailNotifications: user?.preferences?.emailNotifications ?? true,
      pushNotifications: user?.preferences?.pushNotifications ?? true,
      smsNotifications: user?.preferences?.smsNotifications ?? false,
      marketingEmails: user?.preferences?.marketingEmails ?? false,
      privacy: {
        profileVisibility: user?.preferences?.privacy?.profileVisibility || 'public',
        showEmail: user?.preferences?.privacy?.showEmail ?? false,
        showPhone: user?.preferences?.privacy?.showPhone ?? false,
        showLocation: user?.preferences?.privacy?.showLocation ?? true,
      },
    },
    skills: user?.skills || [],
  });

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  // OPTIMIZED handleInputChange with value comparison
  const handleInputChange = useCallback((section, field, value, nested = null) => {
    setEditedProfile(prev => {
      if (nested) {
        // Check if nested value has actually changed
        if (prev[section] && prev[section][field] && prev[section][field][nested] === value) {
          return prev; // No change, prevent re-render
        }
        return {
          ...prev,
          [section]: {
            ...prev[section],
            [field]: {
              ...prev[section][field],
              [nested]: value
            }
          }
        };
      } else if (section) {
        // Check if section value has actually changed
        if (prev[section] && prev[section][field] === value) {
          return prev; // No change, prevent re-render
        }
        return {
          ...prev,
          [section]: {
            ...prev[section],
            [field]: value
          }
        };
      } else {
        // Check if root value has actually changed
        if (prev[field] === value) {
          return prev; // No change, prevent re-render
        }
        return {
          ...prev,
          [field]: value
        };
      }
    });
  }, []);

  const handleAddSkill = useCallback(() => {
    if (newSkill.trim()) {
      const updatedSkills = [...skills, newSkill.trim()];
      setSkills(updatedSkills);
      setEditedProfile(prev => ({ ...prev, skills: updatedSkills }));
      setNewSkill('');
    }
  }, [newSkill, skills]);

  const handleRemoveSkill = useCallback((skillToRemove) => {
    const updatedSkills = skills.filter(skill => skill !== skillToRemove);
    setSkills(updatedSkills);
    setEditedProfile(prev => ({ ...prev, skills: updatedSkills }));
  }, [skills]);

  const handleSaveProfile = useCallback(async () => {
    try {
      setLoading(true);
      const profileData = { ...editedProfile, skills };
      const response = await profileService.updateProfile(profileData);
      
      if (response.success) {
        await authService.saveUserData(response.data);
        const updatedUser = response.data;
        
        Alert.alert('Success', 'Profile updated successfully! ✨', [
          {
            text: 'OK',
            onPress: () => {
              if (route.params?.from) {
                navigation.navigate(route.params.from, {
                  updatedUser: updatedUser,
                  refreshProfile: true,
                  timestamp: Date.now()
                });
              } else {
                navigation.navigate('MainApp', {
                  screen: 'Profile',
                  params: {
                    updatedUser: updatedUser,
                    refreshProfile: true,
                    timestamp: Date.now()
                  }
                });
              }
            },
          },
        ]);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      Alert.alert('Error', error.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  }, [editedProfile, skills, route.params, navigation]);

  // MEMOIZED social links configuration
  const socialLinksConfig = useMemo(() => [
    { key: 'linkedin', icon: 'logo-linkedin', placeholder: 'linkedin.com/in/yourusername', label: 'LinkedIn' },
    { key: 'github', icon: 'logo-github', placeholder: 'github.com/yourusername', label: 'GitHub' },
    { key: 'portfolio', icon: 'briefcase', placeholder: 'yourportfolio.com', label: 'Portfolio' },
    { key: 'personalWebsite', icon: 'globe', placeholder: 'yourwebsite.com', label: 'Personal Website' },
    { key: 'twitter', icon: 'logo-twitter', placeholder: 'twitter.com/yourusername', label: 'Twitter' },
    { key: 'instagram', icon: 'logo-instagram', placeholder: 'instagram.com/yourusername', label: 'Instagram' },
  ], []);

  // MEMOIZED input change handlers
  const handleNameChange = useCallback((text) => handleInputChange(null, 'name', text), [handleInputChange]);
  const handlePhoneChange = useCallback((text) => handleInputChange(null, 'phoneNumber', text), [handleInputChange]);
  const handleBioChange = useCallback((text) => handleInputChange(null, 'bio', text), [handleInputChange]);
  const handleCityChange = useCallback((text) => handleInputChange('location', 'city', text), [handleInputChange]);
  const handleStateChange = useCallback((text) => handleInputChange('location', 'state', text), [handleInputChange]);
  const handleCountryChange = useCallback((text) => handleInputChange('location', 'country', text), [handleInputChange]);
  const handleZipCodeChange = useCallback((text) => handleInputChange('location', 'zipCode', text), [handleInputChange]);
  const handleCollegeChange = useCallback((text) => handleInputChange(null, 'college', text), [handleInputChange]);
  const handleBranchChange = useCallback((text) => handleInputChange(null, 'branch', text), [handleInputChange]);
  const handleYearChange = useCallback((text) => handleInputChange(null, 'year', parseInt(text) || ''), [handleInputChange]);
  const handleDegreeChange = useCallback((text) => handleInputChange('education', 'degree', text), [handleInputChange]);
  const handleFieldChange = useCallback((text) => handleInputChange('education', 'field', text), [handleInputChange]);
  const handleGpaChange = useCallback((text) => handleInputChange('education', 'gpa', text), [handleInputChange]);
  const handlePositionChange = useCallback((text) => handleInputChange('experience', 'currentPosition', text), [handleInputChange]);
  const handleCompanyChange = useCallback((text) => handleInputChange('experience', 'company', text), [handleInputChange]);
  const handleYearsExpChange = useCallback((text) => handleInputChange('experience', 'yearsOfExperience', parseInt(text) || ''), [handleInputChange]);
  const handleIndustryChange = useCallback((text) => handleInputChange('experience', 'industry', text), [handleInputChange]);
  const handleAltEmailChange = useCallback((text) => handleInputChange('contactInfo', 'alternateEmail', text), [handleInputChange]);
  const handleEmergencyNameChange = useCallback((text) => handleInputChange('contactInfo', 'emergencyContact', text, 'name'), [handleInputChange]);
  const handleEmergencyPhoneChange = useCallback((text) => handleInputChange('contactInfo', 'emergencyContact', text, 'phone'), [handleInputChange]);
  const handleRelationshipChange = useCallback((text) => handleInputChange('contactInfo', 'emergencyContact', text, 'relationship'), [handleInputChange]);

  // Social link handlers
  const handleSocialLinkChange = useCallback((key, text) => handleInputChange('socialLinks', key, text), [handleInputChange]);

  // Preference handlers
  const handleEmailNotificationChange = useCallback((value) => handleInputChange('preferences', 'emailNotifications', value), [handleInputChange]);
  const handlePushNotificationChange = useCallback((value) => handleInputChange('preferences', 'pushNotifications', value), [handleInputChange]);
  const handleSmsNotificationChange = useCallback((value) => handleInputChange('preferences', 'smsNotifications', value), [handleInputChange]);
  const handleMarketingEmailChange = useCallback((value) => handleInputChange('preferences', 'marketingEmails', value), [handleInputChange]);
  const handleShowEmailChange = useCallback((value) => handleInputChange('preferences', 'privacy', value, 'showEmail'), [handleInputChange]);
  const handleShowPhoneChange = useCallback((value) => handleInputChange('preferences', 'privacy', value, 'showPhone'), [handleInputChange]);
  const handleShowLocationChange = useCallback((value) => handleInputChange('preferences', 'privacy', value, 'showLocation'), [handleInputChange]);

  return (
    <KeyboardAvoidingView 
      style={styles.container} 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
    >
      <StatusBar backgroundColor="#6C5CE7" barStyle="light-content" />
      <SafeAreaView style={styles.container}>
        <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <TouchableOpacity
                onPress={() => navigation.goBack()}
                style={styles.backButton}
                activeOpacity={0.7}
              >
                <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
              </TouchableOpacity>
              
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle}>Edit Profile</Text>
                <Text style={styles.headerSubtitle}>Complete your profile ✨</Text>
              </View>
              
              <View style={styles.headerRight} />
            </View>
          </View>

          {/* Content */}
          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.formContainer}>
              
              <Text style={styles.sectionTitle}>👤 Basic Information</Text>
              
              <FormInput
                label="Full Name"
                value={editedProfile.name}
                onChangeText={handleNameChange}
                placeholder="Enter your full name"
                icon="person"
                maxLength={50}
                required
              />

              <FormInput
                label="Email Address"
                value={editedProfile.email}
                onChangeText={() => {}}
                placeholder="Email cannot be changed"
                icon="mail"
                disabled
              />

              <FormInput
                label="Phone Number"
                value={editedProfile.phoneNumber}
                onChangeText={handlePhoneChange}
                placeholder="+1 (555) 123-4567"
                keyboardType="phone-pad"
                icon="call"
                maxLength={15}
              />

              <FormInput
                label="Bio"
                value={editedProfile.bio}
                onChangeText={handleBioChange}
                placeholder="Tell us about yourself..."
                multiline
                icon="information-circle"
                maxLength={1000}
              />

              <Text style={styles.sectionTitle}>📍 Location</Text>

              <FormInput
                label="City"
                value={editedProfile.location.city}
                onChangeText={handleCityChange}
                placeholder="San Francisco"
                icon="location"
              />

              <FormInput
                label="State/Province"
                value={editedProfile.location.state}
                onChangeText={handleStateChange}
                placeholder="California"
                icon="map"
              />

              <FormInput
                label="Country"
                value={editedProfile.location.country}
                onChangeText={handleCountryChange}
                placeholder="United States"
                icon="globe"
              />

              <FormInput
                label="Zip Code"
                value={editedProfile.location.zipCode}
                onChangeText={handleZipCodeChange}
                placeholder="94102"
                keyboardType="numeric"
                icon="pin"
              />

              <Text style={styles.sectionTitle}>🎓 Education</Text>

              <FormInput
                label="College/University"
                value={editedProfile.college}
                onChangeText={handleCollegeChange}
                placeholder="Stanford University"
                icon="school"
                maxLength={100}
              />

              <FormInput
                label="Branch/Major"
                value={editedProfile.branch}
                onChangeText={handleBranchChange}
                placeholder="Computer Science & Engineering"
                icon="library"
                maxLength={50}
              />

              <FormInput
                label="Current Year"
                value={editedProfile.year.toString()}
                onChangeText={handleYearChange}
                placeholder="3"
                keyboardType="numeric"
                icon="calendar"
                maxLength={1}
              />

              <FormInput
                label="Degree"
                value={editedProfile.education.degree}
                onChangeText={handleDegreeChange}
                placeholder="Bachelor of Technology (B.Tech)"
                icon="medal"
                maxLength={50}
              />

              <FormInput
                label="Field of Study"
                value={editedProfile.education.field}
                onChangeText={handleFieldChange}
                placeholder="Computer Science"
                icon="book"
                maxLength={50}
              />

              <FormInput
                label="GPA/CGPA"
                value={editedProfile.education.gpa}
                onChangeText={handleGpaChange}
                placeholder="9.2/10.0"
                keyboardType="decimal-pad"
                icon="trophy"
                maxLength={10}
              />

              <Text style={styles.sectionTitle}>💼 Professional Experience</Text>

              <FormInput
                label="Current Position"
                value={editedProfile.experience.currentPosition}
                onChangeText={handlePositionChange}
                placeholder="Software Developer Intern"
                icon="briefcase"
                maxLength={50}
              />

              <FormInput
                label="Company"
                value={editedProfile.experience.company}
                onChangeText={handleCompanyChange}
                placeholder="Google, Meta, Apple"
                icon="business"
                maxLength={50}
              />

              <FormInput
                label="Years of Experience"
                value={editedProfile.experience.yearsOfExperience.toString()}
                onChangeText={handleYearsExpChange}
                placeholder="2"
                keyboardType="numeric"
                icon="time"
                maxLength={2}
              />

              <FormInput
                label="Industry"
                value={editedProfile.experience.industry}
                onChangeText={handleIndustryChange}
                placeholder="Technology, Healthcare, Finance"
                icon="trending-up"
                maxLength={50}
              />

              <Text style={styles.sectionTitle}>🛠️ Skills</Text>

              <View style={styles.skillInputContainer}>
                <View style={styles.skillInputWrapper}>
                  <TextInput
                    style={styles.skillInput}
                    value={newSkill}
                    onChangeText={setNewSkill}
                    placeholder="Add a skill (e.g., React, JavaScript)"
                    placeholderTextColor="#A8A8A8"
                    returnKeyType="done"
                    onSubmitEditing={handleAddSkill}
                  />
                </View>
                <TouchableOpacity
                  onPress={handleAddSkill}
                  style={styles.addSkillButton}
                  activeOpacity={0.8}
                >
                  <Ionicons name="add" size={24} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <View style={styles.skillsContainer}>
                {skills.map((skill, index) => (
                  <View key={index} style={styles.skillChip}>
                    <Text style={styles.skillChipText}>{skill}</Text>
                    <TouchableOpacity
                      onPress={() => handleRemoveSkill(skill)}
                      style={styles.skillChipCloseButton}
                    >
                      <Ionicons name="close-circle" size={18} color="#5A67D8" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <Text style={styles.sectionTitle}>🔗 Social Links</Text>

              {socialLinksConfig.map((social) => (
                <FormInput
                  key={social.key}
                  label={social.label}
                  value={editedProfile.socialLinks[social.key]}
                  onChangeText={(text) => handleSocialLinkChange(social.key, text)}
                  placeholder={social.placeholder}
                  autoCapitalize="none"
                  icon={social.icon}
                  maxLength={200}
                />
              ))}

              <Text style={styles.sectionTitle}>📞 Contact Information</Text>

              <FormInput
                label="Alternate Email"
                value={editedProfile.contactInfo.alternateEmail}
                onChangeText={handleAltEmailChange}
                placeholder="alternate@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                icon="mail-outline"
              />

              <FormInput
                label="Emergency Contact Name"
                value={editedProfile.contactInfo.emergencyContact.name}
                onChangeText={handleEmergencyNameChange}
                placeholder="John Doe"
                icon="person"
              />

              <FormInput
                label="Emergency Contact Phone"
                value={editedProfile.contactInfo.emergencyContact.phone}
                onChangeText={handleEmergencyPhoneChange}
                placeholder="+1 (555) 123-4567"
                keyboardType="phone-pad"
                icon="call"
              />

              <FormInput
                label="Relationship"
                value={editedProfile.contactInfo.emergencyContact.relationship}
                onChangeText={handleRelationshipChange}
                placeholder="Father, Mother, Spouse"
                icon="heart"
              />

              <Text style={styles.sectionTitle}>🔔 Notification Preferences</Text>

              <FormSwitch
                label="Email Notifications"
                value={editedProfile.preferences.emailNotifications}
                onValueChange={handleEmailNotificationChange}
                description="Receive important updates via email"
              />

              <FormSwitch
                label="Push Notifications"
                value={editedProfile.preferences.pushNotifications}
                onValueChange={handlePushNotificationChange}
                description="Get notified on your device"
              />

              <FormSwitch
                label="SMS Notifications"
                value={editedProfile.preferences.smsNotifications}
                onValueChange={handleSmsNotificationChange}
                description="Receive text messages for urgent updates"
              />

              <FormSwitch
                label="Marketing Emails"
                value={editedProfile.preferences.marketingEmails}
                onValueChange={handleMarketingEmailChange}
                description="Get promotional content and offers"
              />

              <Text style={styles.sectionTitle}>🔒 Privacy Settings</Text>

              <FormSwitch
                label="Show Email Publicly"
                value={editedProfile.preferences.privacy.showEmail}
                onValueChange={handleShowEmailChange}
                description="Display your email on your profile"
              />

              <FormSwitch
                label="Show Phone Publicly"
                value={editedProfile.preferences.privacy.showPhone}
                onValueChange={handleShowPhoneChange}
                description="Display your phone number on your profile"
              />

              <FormSwitch
                label="Show Location"
                value={editedProfile.preferences.privacy.showLocation}
                onValueChange={handleShowLocationChange}
                description="Display your location on your profile"
              />

            </View>
          </ScrollView>

          {/* Bottom Buttons */}
          <View style={styles.bottomButtons}>
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              style={[styles.cancelButton, loading && styles.disabledButton]}
              disabled={loading}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleSaveProfile}
              style={[styles.saveButton, loading && styles.disabledButton]}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading && (
                <View style={styles.loadingIndicator}>
                  <Text style={styles.loadingDot}>•</Text>
                  <Text style={styles.loadingDot}>•</Text>
                  <Text style={styles.loadingDot}>•</Text>
                </View>
              )}
              <Text style={styles.saveButtonText}>
                {loading ? 'Saving...' : 'Save Changes'}
              </Text>
            </TouchableOpacity>
          </View>

        </Animated.View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFF'
  },
  // Header
  header: {
    backgroundColor: '#6C5CE7',
    paddingVertical: 16,
    paddingHorizontal: 20,
    elevation: 8,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 8,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  headerTitleContainer: {
    alignItems: 'center',
    flex: 1
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  headerRight: {
    width: 40
  },
  // Content
  content: {
    flex: 1,
    backgroundColor: '#F8FAFF'
  },
  formContainer: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 120,
  },
  // Sections
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3748',
    marginBottom: 16,
    marginTop: 24,
    letterSpacing: 0.3,
  },
  // Inputs
  inputGroup: {
    marginBottom: 20
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 8,
    letterSpacing: 0.2,
  },
  required: {
    color: '#E53E3E',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 4,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  inputWrapperFocused: {
    borderColor: '#6C5CE7',
    shadowOpacity: 0.15,
    elevation: 4,
  },
  inputWrapperDisabled: {
    backgroundColor: '#F7FAFC',
    borderColor: '#CBD5E0',
  },
  inputIcon: {
    marginRight: 10
  },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#2D3748',
    lineHeight: 20,
  },
  disabledInput: {
    color: '#A0AEC0'
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
    paddingTop: 14,
  },
  // Skills
  skillInputContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
    alignItems: 'center',
  },
  skillInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  skillInput: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 16,
    color: '#2D3748',
  },
  addSkillButton: {
    backgroundColor: '#6C5CE7',
    borderRadius: 12,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  skillsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 24,
  },
  skillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F4FF',
    borderWidth: 2,
    borderColor: '#D6E4FF',
    borderRadius: 25,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  skillChipText: {
    color: '#5A67D8',
    fontWeight: '600',
    fontSize: 13,
  },
  skillChipCloseButton: {
    padding: 2,
  },
  // Switches
  switchGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  switchContent: {
    flex: 1,
    marginRight: 16,
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2D3748',
    marginBottom: 4,
  },
  switchDescription: {
    fontSize: 14,
    color: '#718096',
    lineHeight: 18,
  },
  // Bottom Buttons
  bottomButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 24,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F3F9',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
  },
  cancelButton: {
    flex: 1,
    borderColor: '#CBD5E0',
    borderWidth: 2,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#6C5CE7',
    borderRadius: 12,
    elevation: 6,
    shadowColor: '#6C5CE7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  disabledButton: {
    opacity: 0.6,
  },
  loadingIndicator: {
    flexDirection: 'row',
    marginRight: 8,
  },
  loadingDot: {
    color: '#FFFFFF',
    fontSize: 8,
    marginHorizontal: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#718096',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
});

export default EditProfileScreen;
