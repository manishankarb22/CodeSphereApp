import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider, DefaultTheme } from 'react-native-paper';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View, Text } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MaterialIcons } from '@expo/vector-icons';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Animated, View as RNView } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

// Import screens
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import HomeScreen from './src/screens/HomeScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import OTPVerificationScreen from './src/screens/OTPVerificationScreen';
import ResetPasswordScreen from './src/screens/ResetPasswordScreen';
import ProfileScreenEnhanced from './src/screens/ProfileScreenEnhanced';
import InterviewHistoryScreen from './src/screens/InterviewHistoryScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import InterviewSetupScreen from './src/screens/InterviewSetupScreen';
import InterviewWelcomeScreen from './src/screens/InterviewWelcomeScreen';
import InterviewFlowScreen from './src/screens/InterviewFlowScreen';
import InterviewQuestionsScreen from './src/screens/InterviewQuestionsScreen';
import InterviewResultsScreen from './src/screens/InterviewResultsScreen';

import ResumeAnalysisScreen from './src/screens/ResumeAnalysisScreen';
import ResumeAnalysisDetailsScreen from './src/screens/ResumeAnalysisDetailsScreen';
import PlacementsHomeScreen from './src/screens/PlacementsHomeScreen';
import CompanyRolesScreen from './src/screens/CompanyRolesScreen';
import RoleDetailsScreen from './src/screens/RoleDetailsScreen';
import LearningHomeScreen from './src/screens/LearningHomeScreen';
import TopicDetailsScreen from './src/screens/TopicDetailsScreen';
import ModuleDetailsScreen from './src/screens/ModuleDetailsScreen';
import QuizWelcomeScreen from './src/screens/QuizWelcomeScreen';
import QuizQuestionsScreen from './src/screens/QuizQuestionsScreen';
import QuizResultsScreen from './src/screens/QuizResultsScreen';
import QuizHistoryScreen from './src/screens/QuizHistoryScreen';
import AIMentorScreen from './src/screens/AIMentorScreen';
import authService from './src/api/authService';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

// Custom theme
const theme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: '#6200ee',
    accent: '#03dac4',
  },
};

// Enhanced Bottom Tab Navigator Component with Animations and Badges
function MainTabNavigator() {
  const insets = useSafeAreaInsets();
  const [notificationCount, setNotificationCount] = React.useState(3);
  const [newResumeUpdates, setNewResumeUpdates] = React.useState(true);

  const TabBarIcon = ({ focused, color, size, route, badgeCount = 0, showDot = false }) => {
    let iconName;
    if (route.name === 'Home') {
      iconName = 'home';
    } else if (route.name === 'Learning') {
      iconName = 'school';
    } else if (route.name === 'Resume') {
      iconName = 'description';
    } else if (route.name === 'Placements') {
      iconName = 'work';
    } else if (route.name === 'Profile') {
      iconName = 'person';
    }

    return (
      <View style={{ alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <MaterialIcons name={iconName} size={size} color={color} />
        {badgeCount > 0 && (
          <View style={{
            position: 'absolute',
            top: -5,
            right: -8,
            backgroundColor: '#FF4444',
            borderRadius: 10,
            minWidth: 18,
            height: 18,
            justifyContent: 'center',
            alignItems: 'center',
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }}>
            <Text style={{
              color: 'white',
              fontSize: 10,
              fontWeight: 'bold',
              textAlign: 'center',
            }}>
              {badgeCount > 9 ? '9+' : badgeCount}
            </Text>
          </View>
        )}
        {showDot && !badgeCount && (
          <View style={{
            position: 'absolute',
            top: -2,
            right: -2,
            width: 8,
            height: 8,
            borderRadius: 4,
            backgroundColor: '#00C851',
          }} />
        )}
      </View>
    );
  };

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let badgeCount = 0;
          let showDot = false;
          
          if (route.name === 'Home' && notificationCount > 0) {
            badgeCount = notificationCount;
          } else if (route.name === 'Resume' && newResumeUpdates) {
            showDot = true;
          }
          
          return (
            <TabBarIcon 
              focused={focused} 
              color={color} 
              size={size} 
              route={route}
              badgeCount={badgeCount}
              showDot={showDot}
            />
          );
        },
        tabBarActiveTintColor: '#6200ee',
        tabBarInactiveTintColor: '#8E8E93',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopWidth: 1,
          borderTopColor: '#E5E5E7',
          paddingTop: 8,
          paddingBottom: Math.max(insets.bottom, 8),
          height: 70 + Math.max(insets.bottom - 8, 0),
          elevation: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.1,
          shadowRadius: 10,
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen 
        name="Learning" 
        component={LearningHomeScreen} 
        options={{ title: 'Learning' }}
      />
      <Tab.Screen 
        name="Resume" 
        component={ResumeAnalysisScreen} 
        options={{ title: 'Resume' }}
      />
      <Tab.Screen 
        name="Placements" 
        component={PlacementsHomeScreen} 
        options={{ title: 'Placements' }}
      />
      <Tab.Screen name="Profile" component={ProfileScreenEnhanced} />
    </Tab.Navigator>
  );
}

export default function App() {
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    checkAuthStatus();
  }, []);

  const checkAuthStatus = async () => {
    try {
      const loggedIn = await authService.isLoggedIn();
      setIsLoggedIn(loggedIn);
    } catch (error) {
      console.error('Auth check error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#6200ee" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <PaperProvider theme={theme}>
        <NavigationContainer>
          <StatusBar style="auto" />
          <Stack.Navigator
            initialRouteName={isLoggedIn ? 'MainApp' : 'Login'}
            screenOptions={{
              headerStyle: {
                backgroundColor: '#6200ee',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
            }}
          >
            {/* Auth Screens */}
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Signup"
              component={SignupScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="OTPVerification"
              component={OTPVerificationScreen}
              options={{ 
                title: 'Verify Email',
                headerLeft: null
              }}
            />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
              options={{ 
                title: 'Forgot Password',
                headerBackTitle: 'Back'
              }}
            />
            <Stack.Screen
              name="ResetPassword"
              component={ResetPasswordScreen}
              options={{ 
                title: 'Reset Password',
                headerLeft: null
              }}
            />
            
            {/* Main App Screens */}
            <Stack.Screen
              name="MainApp"
              component={MainTabNavigator}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="InterviewHistory"
              component={InterviewHistoryScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="QuizHistory"
              component={QuizHistoryScreen}
              options={{ headerShown: false }}
            />
            
            {/* AI Interview Screens */}
            <Stack.Screen
              name="InterviewSetup"
              component={InterviewSetupScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="InterviewWelcome"
              component={InterviewWelcomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="InterviewFlow"
              component={InterviewFlowScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="InterviewQuestions"
              component={InterviewQuestionsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="InterviewResults"
              component={InterviewResultsScreen}
              options={{ headerShown: false }}
            />
            
            
            {/* Resume Analysis Screens */}
            <Stack.Screen
              name="ResumeAnalysis"
              component={ResumeAnalysisScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ResumeAnalysisDetails"
              component={ResumeAnalysisDetailsScreen}
              options={{ headerShown: false }}
            />
            
            {/* Placements Screens */}
            <Stack.Screen
              name="PlacementsHome"
              component={PlacementsHomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="CompanyRoles"
              component={CompanyRolesScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="RoleDetails"
              component={RoleDetailsScreen}
              options={{ headerShown: false }}
            />
            
            {/* E-Learning Screens */}
            <Stack.Screen
              name="TopicDetails"
              component={TopicDetailsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ModuleDetails"
              component={ModuleDetailsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="AIMentor"
              component={AIMentorScreen}
              options={{ headerShown: false }}
            />
            
            {/* Quiz Screens */}
            <Stack.Screen
              name="QuizWelcome"
              component={QuizWelcomeScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="QuizQuestions"
              component={QuizQuestionsScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="QuizResults"
              component={QuizResultsScreen}
              options={{ headerShown: false }}
            />
            
          </Stack.Navigator>
        </NavigationContainer>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
