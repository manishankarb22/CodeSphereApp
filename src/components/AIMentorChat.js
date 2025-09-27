import React, { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Animated,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import aiMentorService from '../api/aiMentorService';
import QuizComponent from './QuizComponent';

const { width, height } = Dimensions.get('window');

const AIMentorChat = forwardRef(({
  mentorId,
  initialConversation = [],
  onClose,
  visible = false,
  topicTitle = 'Learning Session',
  moduleTitle = null
}, ref) => {
  const [messages, setMessages] = useState(initialConversation);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [mentor, setMentor] = useState(null);
  const [loading, setLoading] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState(null);
  const [activeStudyPlan, setActiveStudyPlan] = useState(null);
  const scrollViewRef = useRef();
  const inputRef = useRef();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Expose methods to parent component via ref
  useImperativeHandle(ref, () => ({
    sendMessage: (messageText) => {
      if (messageText?.trim()) {
        sendMessageInternal(messageText);
      }
    },
    generateQuiz: () => {
      generateQuizDirect();
    },
    generateStudyPlan: () => {
      generateStudyPlanDirect();
    }
  }));

  useEffect(() => {
    if (visible) {
      showModal();
      loadMentorData();
      loadSuggestions();
    } else {
      hideModal();
    }
  }, [visible]);

  useEffect(() => {
    if (messages.length > 0) {
      scrollToBottom();
    }
  }, [messages]);

  const showModal = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const hideModal = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const loadMentorData = async () => {
    try {
      const response = await aiMentorService.getMentor(mentorId);
      if (response.success) {
        setMentor(response.data.mentor);
        if (response.data.mentor.conversations?.length > 0) {
          setMessages(response.data.mentor.conversations || []);
        }
      }
    } catch (error) {
      console.error('Error loading mentor data:', error);
    }
  };

  const loadSuggestions = async () => {
    try {
      const response = await aiMentorService.getSmartSuggestions(mentorId, 4);
      if (response.success && response.data.suggestions) {
        setSuggestions(response.data.suggestions);
      }
    } catch (error) {
      console.error('Error loading suggestions:', error);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const sendMessageInternal = async (messageText) => {
    if (!messageText || isTyping) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: messageText,
      timestamp: new Date(),
      messageType: 'text'
    };

    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    setShowSuggestions(false);

    try {
      const response = await aiMentorService.askQuestion(mentorId, messageText);
      if (response.success) {
        const mentorMessage = {
          id: (Date.now() + 1).toString(),
          role: 'mentor',
          content: response.data.response.content,
          timestamp: new Date(),
          messageType: response.data.response.messageType || 'text',
          metadata: response.data.response.metadata || {}
        };

        setMessages(prev => [...prev, mentorMessage]);

        // Update suggestions if provided
        if (response.data.suggestions?.length > 0) {
          setSuggestions(response.data.suggestions.slice(0, 4));
          setShowSuggestions(true);
        }
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Error sending message:', error);
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        role: 'mentor',
        content: "I apologize, but I'm having trouble responding right now. Please try again in a moment.",
        timestamp: new Date(),
        messageType: 'text',
        metadata: { error: true }
      };
      setMessages(prev => [...prev, errorMessage]);
      Alert.alert('Error', 'Failed to send message. Please try again.');
    } finally {
      setIsTyping(false);
    }
  };

  const sendMessage = async (messageText = inputText.trim()) => {
    if (!messageText || isTyping) return;

    // Clear input if using the input text
    if (messageText === inputText.trim()) {
      setInputText('');
    }

    await sendMessageInternal(messageText);
  };

  const generateQuizDirect = async () => {
    if (isTyping) return;

    setIsTyping(true);
    setShowSuggestions(false);

    try {
      const response = await aiMentorService.generateQuiz(mentorId, {
        difficulty: 'medium',
        questionCount: 5
      });

      if (response.success) {
        // Create a quiz message with the quiz data
        const quizMessage = {
          id: Date.now().toString(),
          role: 'mentor',
          content: response.data.quiz, // This should be the quiz JSON object
          timestamp: new Date(),
          messageType: 'quiz',
          metadata: {
            difficulty: response.data.quiz.difficulty || 'medium',
            questionCount: response.data.quiz.questions?.length || 0
          }
        };

        setMessages(prev => [...prev, quizMessage]);

        // Update suggestions if provided
        if (response.data.suggestions?.length > 0) {
          setSuggestions(response.data.suggestions.slice(0, 4));
          setShowSuggestions(true);
        }
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      const errorMessage = {
        id: Date.now().toString(),
        role: 'mentor',
        content: "I apologize, but I'm having trouble generating a quiz right now. Please try again in a moment.",
        timestamp: new Date(),
        messageType: 'text',
        metadata: { error: true }
      };
      setMessages(prev => [...prev, errorMessage]);
      Alert.alert('Error', 'Failed to generate quiz. Please try again.');
    } finally {
      setIsTyping(false);
    }
  };

  const generateStudyPlanDirect = async () => {
    if (isTyping) return;

    setIsTyping(true);
    setShowSuggestions(false);

    try {
      const response = await aiMentorService.generateStudyPlan(mentorId, {
        duration: '2 weeks',
        difficulty: 'medium',
        focusAreas: ['concepts', 'practice']
      });

      if (response.success) {
        // Create a study plan message with the plan data
        const studyPlanMessage = {
          id: Date.now().toString(),
          role: 'mentor',
          content: response.data.studyPlan, // This should be the study plan JSON object
          timestamp: new Date(),
          messageType: 'study-plan',
          metadata: {
            duration: response.data.studyPlan.duration || '2 weeks',
            stepCount: response.data.studyPlan.steps?.length || 0,
            difficulty: response.data.studyPlan.difficulty || 'medium'
          }
        };

        setMessages(prev => [...prev, studyPlanMessage]);

        // Update suggestions if provided
        if (response.data.suggestions?.length > 0) {
          setSuggestions(response.data.suggestions.slice(0, 4));
          setShowSuggestions(true);
        }
      } else {
        throw new Error(response.error);
      }
    } catch (error) {
      console.error('Error generating study plan:', error);
      const errorMessage = {
        id: Date.now().toString(),
        role: 'mentor',
        content: "I apologize, but I'm having trouble generating a study plan right now. Please try again in a moment.",
        timestamp: new Date(),
        messageType: 'text',
        metadata: { error: true }
      };
      setMessages(prev => [...prev, errorMessage]);
      Alert.alert('Error', 'Failed to generate study plan. Please try again.');
    } finally {
      setIsTyping(false);
    }
  };

  const handleSuggestionPress = (suggestion) => {
    switch (suggestion.action) {
      case 'explain-concept':
        sendMessage(`Can you explain ${suggestion.concept || 'this concept'} in detail?`);
        break;
      case 'create-quiz':
        generateQuizDirect();
        break;
      case 'create-study-plan':
        sendMessage('Create a personalized study plan for me');
        break;
      case 'review-concepts':
        sendMessage('Help me review the key concepts we\'ve covered');
        break;
      case 'analyze-progress':
        sendMessage('Show me my learning progress and analytics');
        break;
      default:
        sendMessage(suggestion.title);
        break;
    }
  };

  const rateMessage = async (messageId, rating) => {
    try {
      const response = await aiMentorService.rateResponse(mentorId, messageId, rating);
      if (response.success) {
        // Update message with rating
        setMessages(prev => prev.map(msg =>
          msg.id === messageId
            ? { ...msg, userRating: rating }
            : msg
        ));
      }
    } catch (error) {
      console.error('Error rating message:', error);
    }
  };

  const parseQuizFromMessage = (message) => {
    try {
      if (message.messageType !== 'quiz') return null;

      // Validate that content looks like JSON before parsing
      let content = message.content;
      if (typeof content === 'string') {
        // Remove BOM and whitespace
        content = content.replace(/^\uFEFF/, '').trim();
        
        // Check if it starts with { or [ (valid JSON)
        if (!content.startsWith('{') && !content.startsWith('[')) {
          console.log('Content does not appear to be JSON, skipping parse');
          return null;
        }
      }

      // Try to parse the content as JSON
      let quizData;
      if (typeof content === 'string') {
        try {
          quizData = JSON.parse(content);
        } catch (parseError) {
          console.log('Failed to parse quiz JSON:', parseError.message);
          return null;
        }
      } else {
        quizData = content;
      }

      // Validate quiz structure
      if (quizData && quizData.questions && Array.isArray(quizData.questions)) {
        return {
          ...quizData,
          messageId: message.id
        };
      }

      return null;
    } catch (error) {
      console.error('Error parsing quiz from message:', error);
      return null;
    }
  };

  const handleQuizComplete = (quizResults) => {
    // Add quiz results as a new message
    const resultsMessage = {
      id: Date.now().toString(),
      role: 'mentor',
      content: `🎉 Quiz completed! Score: ${quizResults.score}% (${quizResults.correctAnswers}/${quizResults.totalQuestions}). Great work!`,
      timestamp: new Date(),
      messageType: 'text',
      metadata: {
        quizResults: quizResults,
        isQuizResult: true
      }
    };

    setMessages(prev => [...prev, resultsMessage]);
    setActiveQuiz(null);

    // Show new suggestions after quiz completion
    loadSuggestions();
  };

  const handleQuizClose = () => {
    setActiveQuiz(null);
  };

  const renderMessage = (message, index) => {
    const isUser = message.role === 'user';
    const isLastMessage = index === messages.length - 1;

    return (
      <View key={message.id} style={[
        styles.messageContainer,
        isUser ? styles.userMessageContainer : styles.mentorMessageContainer
      ]}>
        {!isUser && (
          <View style={styles.mentorAvatar}>
            <LinearGradient
              colors={['#6366F1', '#8B5CF6']}
              style={styles.avatarGradient}
            >
              <MaterialIcons name="psychology" size={18} color="#FFFFFF" />
            </LinearGradient>
          </View>
        )}

        <View style={{ flex: 1 }}>
          {!isUser && mentor?.personality?.name && (
            <Text style={styles.mentorName}>
              {mentor.personality.name}
            </Text>
          )}

          <View style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.mentorBubble
          ]}>
            {/* Render quiz button for quiz messages */}
            {!isUser && message.messageType === 'quiz' ? (
              <View>
                <Text style={[styles.messageText, styles.mentorMessageText]}>
                  🎯 I've generated a practice quiz for you! Click below to start:
                </Text>
                <TouchableOpacity
                  style={styles.quizButton}
                  onPress={() => {
                    const quiz = parseQuizFromMessage(message);
                    if (quiz) {
                      setActiveQuiz(quiz);
                    } else {
                      Alert.alert('Error', 'Unable to load quiz. Please try generating a new one.');
                    }
                  }}
                >
                  <LinearGradient
                    colors={['#6366F1', '#8B5CF6']}
                    style={styles.quizButtonGradient}
                  >
                    <MaterialIcons name="quiz" size={20} color="#FFFFFF" />
                    <Text style={styles.quizButtonText}>Start Quiz</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={[
                styles.messageText,
                isUser ? styles.userMessageText : styles.mentorMessageText
              ]}>
                {message.content}
              </Text>
            )}

            {message.metadata?.concepts?.length > 0 && (
              <View style={styles.conceptsContainer}>
                {message.metadata.concepts.map((concept, idx) => (
                  <View key={idx} style={styles.conceptChip}>
                    <Text style={styles.conceptText}>{concept}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.messageFooter}>
            <Text style={styles.messageTime}>
              {new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              })}
            </Text>

            {!isUser && !message.userRating && (
              <View style={styles.ratingButtons}>
                <TouchableOpacity
                  style={styles.ratingButton}
                  onPress={() => rateMessage(message.id, 5)}
                >
                  <MaterialIcons name="thumb-up" size={14} color="#9CA3AF" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.ratingButton}
                  onPress={() => rateMessage(message.id, 2)}
                >
                  <MaterialIcons name="thumb-down" size={14} color="#9CA3AF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>

        {isUser && (
          <View style={styles.userAvatar}>
            <MaterialIcons name="person" size={18} color="#6366F1" />
          </View>
        )}
      </View>
    );
  };

  const renderTypingIndicator = () => (
    <View style={[styles.messageContainer, styles.mentorMessageContainer]}>
      <View style={styles.mentorAvatar}>
        <LinearGradient
          colors={['#6366F1', '#8B5CF6']}
          style={styles.avatarGradient}
        >
          <MaterialIcons name="psychology" size={18} color="#FFFFFF" />
        </LinearGradient>
      </View>
      <View style={[styles.messageBubble, styles.mentorBubble, styles.typingBubble]}>
        <View style={styles.typingIndicator}>
          <View style={styles.typingDot} />
          <View style={styles.typingDot} />
          <View style={styles.typingDot} />
          <Text style={[styles.messageText, styles.mentorMessageText, { marginLeft: 8 }]}>
            Thinking...
          </Text>
        </View>
      </View>
    </View>
  );

  const renderSuggestions = () => {
    if (!showSuggestions || suggestions.length === 0) return null;

    return (
      <View style={styles.suggestionsContainer}>
        <Text style={styles.suggestionsTitle}>💡 Suggestions</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.suggestionsScroll}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionChip}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <Text style={styles.suggestionText}>{suggestion.title}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: fadeAnim,
          transform: [{
            translateY: slideAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [height, 0]
            })
          }]
        }
      ]}
    >
      <BlurView intensity={20} style={styles.blurView} />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <LinearGradient colors={['#6366F1', '#8B5CF6']} style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.headerLeft}>
              <View style={styles.headerIcon}>
                <MaterialIcons name="psychology" size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.headerTitle}>
                  {mentor?.personality?.name || 'AI Mentor'}
                </Text>
                <Text style={styles.headerSubtitle}>
                  {moduleTitle || topicTitle}
                </Text>
              </View>
            </View>
            <TouchableOpacity style={styles.closeButton} onPress={onClose}>
              <MaterialIcons name="close" size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {mentor && (
            <View style={styles.mentorStats}>
              <View style={styles.statItem}>
                <MaterialIcons name="help" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={styles.statText}>{mentor.analytics?.questionsAsked || 0} questions</Text>
              </View>
              <View style={styles.statItem}>
                <MaterialIcons name="local-fire-department" size={12} color="rgba(255,255,255,0.8)" />
                <Text style={styles.statText}>{mentor.analytics?.learningStreak || 0} day streak</Text>
              </View>
            </View>
          )}
        </LinearGradient>

        {/* Chat Messages */}
        <View style={styles.chatContainer}>
          <ScrollView
            ref={scrollViewRef}
            style={styles.messagesContainer}
            contentContainerStyle={styles.messagesContent}
            showsVerticalScrollIndicator={false}
          >
            {messages.length === 0 && (
              <View style={styles.welcomeContainer}>
                <Text style={styles.welcomeText}>
                  👋 Hi! I'm your AI learning mentor. I'm here to help you understand concepts,
                  answer questions, and guide your learning journey.
                </Text>
                <Text style={styles.welcomeSubtext}>
                  Ask me anything about {topicTitle}!
                </Text>
              </View>
            )}

            {messages.map((message, index) => renderMessage(message, index))}
            {isTyping && renderTypingIndicator()}
          </ScrollView>

          {/* Suggestions */}
          {renderSuggestions()}

          {/* Input Area */}
          <View style={styles.inputContainer}>
            <View style={styles.inputWrapper}>
              <TextInput
                ref={inputRef}
                style={styles.textInput}
                value={inputText}
                onChangeText={setInputText}
                placeholder="Ask me anything..."
                placeholderTextColor="#9CA3AF"
                multiline
                returnKeyType="send"
                onSubmitEditing={() => sendMessage()}
                blurOnSubmit={false}
              />
              <TouchableOpacity
                style={[
                  styles.sendButton,
                  inputText.trim() && !isTyping ? styles.sendButtonActive : styles.sendButtonInactive
                ]}
                onPress={() => sendMessage()}
                disabled={!inputText.trim() || isTyping}
              >
                {isTyping ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <MaterialIcons
                    name="send"
                    size={18}
                    color={inputText.trim() ? "#FFFFFF" : "#9CA3AF"}
                  />
                )}
              </TouchableOpacity>
            </View>

            {/* Quick Actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.quickActions}>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => generateQuizDirect()}
              >
                <MaterialIcons name="quiz" size={14} color="#6366F1" />
                <Text style={styles.quickActionText}>Quiz</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => sendMessage('Create a study plan')}
              >
                <MaterialIcons name="schedule" size={14} color="#6366F1" />
                <Text style={styles.quickActionText}>Study Plan</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => sendMessage('Show my progress')}
              >
                <MaterialIcons name="analytics" size={14} color="#6366F1" />
                <Text style={styles.quickActionText}>Progress</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.quickActionButton}
                onPress={() => sendMessage('Help me understand this better')}
              >
                <MaterialIcons name="lightbulb" size={14} color="#6366F1" />
                <Text style={styles.quickActionText}>Explain</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>

        {/* Quiz Overlay */}
        {activeQuiz && (
          <View style={styles.quizOverlay}>
            <QuizComponent
              quiz={activeQuiz}
              onQuizComplete={handleQuizComplete}
              onQuizClose={handleQuizClose}
              visible={true}
            />
          </View>
        )}
      </KeyboardAvoidingView>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  blurView: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    marginTop: 50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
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
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mentorStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginLeft: 4,
  },
  chatContainer: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  messagesContent: {
    paddingTop: 20,
    paddingBottom: 20,
  },
  welcomeContainer: {
    alignItems: 'center',
    padding: 20,
    marginBottom: 20,
  },
  welcomeText: {
    fontSize: 16,
    color: '#374151',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 8,
  },
  welcomeSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  messageContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    alignItems: 'flex-end',
  },
  userMessageContainer: {
    justifyContent: 'flex-end',
  },
  mentorMessageContainer: {
    justifyContent: 'flex-start',
  },
  mentorAvatar: {
    marginRight: 8,
    marginBottom: 4,
  },
  userAvatar: {
    marginLeft: 8,
    marginBottom: 4,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarGradient: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: width * 0.75,
    padding: 12,
    borderRadius: 18,
  },
  userBubble: {
    backgroundColor: '#6366F1',
    borderBottomRightRadius: 4,
  },
  mentorBubble: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  mentorName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6366F1',
    marginBottom: 4,
  },
  messageText: {
    fontSize: 15,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  mentorMessageText: {
    color: '#374151',
  },
  conceptsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 4,
  },
  conceptChip: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  conceptText: {
    fontSize: 11,
    color: '#6366F1',
    fontWeight: '500',
  },
  messageFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  messageTime: {
    fontSize: 11,
    color: '#9CA3AF',
  },
  ratingButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingButton: {
    padding: 4,
  },
  typingBubble: {
    paddingVertical: 16,
  },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#6366F1',
  },
  suggestionsContainer: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  suggestionsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  suggestionsScroll: {
    marginHorizontal: -4,
  },
  suggestionChip: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginHorizontal: 4,
  },
  suggestionText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    padding: 16,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: '#F9FAFB',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginBottom: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#374151',
    maxHeight: 100,
    paddingVertical: 8,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  sendButtonActive: {
    backgroundColor: '#6366F1',
  },
  sendButtonInactive: {
    backgroundColor: '#E5E7EB',
  },
  quickActions: {
    marginHorizontal: -4,
  },
  quickActionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    marginHorizontal: 4,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  quickActionText: {
    fontSize: 12,
    color: '#374151',
    fontWeight: '500',
    marginLeft: 4,
  },
  quizButton: {
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#6366F1',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  quizButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  quizButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginLeft: 8,
  },
  quizOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2000,
  },
});

export default AIMentorChat;
