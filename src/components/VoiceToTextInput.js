import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Animated,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';

const VoiceToTextInput = ({ onTranscriptionComplete, isDisabled = false }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recordingTimer = useRef(null);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    Animated.timing(pulseAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const startRecording = () => {
    if (isDisabled) return;

    setIsRecording(true);
    setRecordingDuration(0);
    startPulseAnimation();

    // Start timer
    recordingTimer.current = setInterval(() => {
      setRecordingDuration(prev => prev + 1);
    }, 1000);

    console.log('Voice input simulation started');
  };

  const stopRecording = () => {
    console.log('Stopping voice input simulation...');
    setIsRecording(false);
    stopPulseAnimation();
    
    if (recordingTimer.current) {
      clearInterval(recordingTimer.current);
      recordingTimer.current = null;
    }

    console.log('Voice input simulation stopped');
    
    // Show transcription options
    showTranscriptionOptions();
  };

  const showTranscriptionOptions = () => {
    Alert.alert(
      'Voice Recording Complete',
      `Recording duration: ${formatDuration(recordingDuration)}\n\nChoose how you'd like to convert this to text:`,
      [
        {
          text: 'Manual Type',
          onPress: () => handleManualTranscription()
        },
        {
          text: 'Auto-Transcribe',
          onPress: () => handleAutoTranscription()
        },
        {
          text: 'Re-record',
          onPress: () => {
            setRecordingDuration(0);
          }
        }
      ]
    );
  };

  const handleManualTranscription = () => {
    Alert.prompt(
      'Manual Transcription',
      'Please type what you spoke:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Done',
          onPress: (text) => {
            if (text && text.trim()) {
              onTranscriptionComplete(text.trim());
              setRecordingDuration(0);
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const handleAutoTranscription = () => {
    Alert.alert(
      'Auto-Transcription',
      'Auto-transcription feature would integrate with a speech-to-text service like Google Speech API, Azure Cognitive Services, or AWS Transcribe.\n\nFor now, please use manual transcription.',
      [
        { text: 'Manual Type', onPress: () => handleManualTranscription() },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const cancelRecording = () => {
    setIsRecording(false);
    stopPulseAnimation();
    if (recordingTimer.current) {
      clearInterval(recordingTimer.current);
      recordingTimer.current = null;
    }
    setRecordingDuration(0);
  };

  return (
    <View style={styles.container}>
      {!isRecording && (
        <TouchableOpacity
          style={[styles.micButton, isDisabled && styles.micButtonDisabled]}
          onPress={startRecording}
          disabled={isDisabled}
        >
          <MaterialIcons
            name="mic"
            size={24}
            color={isDisabled ? '#9CA3AF' : '#4F46E5'}
          />
          <Text style={[styles.micButtonText, isDisabled && styles.micButtonTextDisabled]}>
            Tap to Record
          </Text>
        </TouchableOpacity>
      )}

      {isRecording && (
        <View style={styles.recordingContainer}>
          <Animated.View style={[styles.recordingIndicator, { transform: [{ scale: pulseAnim }] }]}>
            <MaterialIcons name="mic" size={32} color="#FFFFFF" />
          </Animated.View>
          <View style={styles.recordingInfo}>
            <Text style={styles.recordingText}>Recording...</Text>
            <Text style={styles.durationText}>{formatDuration(recordingDuration)}</Text>
          </View>
          <TouchableOpacity style={styles.stopButton} onPress={stopRecording}>
            <MaterialIcons name="stop" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.cancelButton} onPress={cancelRecording}>
            <MaterialIcons name="close" size={20} color="#EF4444" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  micButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#4F46E5',
    gap: 8,
  },
  micButtonDisabled: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
  },
  micButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4F46E5',
  },
  micButtonTextDisabled: {
    color: '#9CA3AF',
  },
  recordingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#EF4444',
    gap: 12,
  },
  recordingIndicator: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  recordingInfo: {
    flex: 1,
  },
  recordingText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  durationText: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  stopButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#EF4444',
  },
  playbackContainer: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 12,
  },
  playButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#EEF2FF',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4F46E5',
    gap: 6,
  },
  playButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#4F46E5',
  },
  transcribeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4F46E5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 6,
  },
  transcribeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  transcribingContainer: {
    alignItems: 'center',
    padding: 16,
  },
  transcribingText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});

export default VoiceToTextInput;
