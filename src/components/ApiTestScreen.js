import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert
} from 'react-native';
import apiTester from '../utils/apiTest';

/**
 * API Test Screen Component
 * Use this to test API connectivity and advanced progress tracking features
 */
const ApiTestScreen = () => {
  const [isTestRunning, setIsTestRunning] = useState(false);
  const [testResults, setTestResults] = useState(null);
  const [logs, setLogs] = useState([]);
  const scrollViewRef = useRef();

  const addLog = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prevLogs => [...prevLogs, `[${timestamp}] ${message}`]);
  };

  const runTests = async () => {
    setIsTestRunning(true);
    setTestResults(null);
    setLogs([]);
    
    addLog('🚀 Starting API tests...');
    
    try {
      const results = await apiTester.runAllTests();
      setTestResults(results);
      
      if (results.summary.failed === 0) {
        addLog('✅ All tests passed!');
        Alert.alert('Success!', `All ${results.summary.total} tests passed successfully!`);
      } else {
        addLog(`⚠️ ${results.summary.failed} tests failed`);
        Alert.alert(
          'Tests Completed', 
          `${results.summary.passed}/${results.summary.total} tests passed\n${results.summary.successRate} success rate`
        );
      }
    } catch (error) {
      addLog(`❌ Test runner failed: ${error.message}`);
      Alert.alert('Error', `Test runner failed: ${error.message}`);
    } finally {
      setIsTestRunning(false);
    }
  };

  const testSpecificEndpoint = async (endpointName) => {
    setIsTestRunning(true);
    addLog(`🔍 Testing ${endpointName}...`);
    
    try {
      const tester = new apiTester.constructor();
      let result;
      
      switch (endpointName) {
        case 'Learning Streaks':
          result = await tester.testLearningStreaks();
          break;
        case 'Learning Milestones':
          result = await tester.testLearningMilestones();
          break;
        case 'Session Management':
          result = await tester.testSessionManagement();
          break;
        case 'Offline Sync Status':
          result = await tester.testOfflineSyncStatus();
          break;
        default:
          throw new Error('Unknown endpoint');
      }
      
      addLog(`✅ ${endpointName}: SUCCESS`);
      Alert.alert('Success!', `${endpointName} test passed`);
      
    } catch (error) {
      addLog(`❌ ${endpointName}: ${error.message}`);
      Alert.alert('Test Failed', `${endpointName}: ${error.message}`);
    } finally {
      setIsTestRunning(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
    setTestResults(null);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.title}>API Test Dashboard</Text>
      <Text style={styles.subtitle}>Test advanced progress tracking features</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={runTests}
          disabled={isTestRunning}
        >
          {isTestRunning ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={styles.buttonText}>Run All Tests</Text>
          )}
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={clearLogs}
          disabled={isTestRunning}
        >
          <Text style={styles.buttonText}>Clear Logs</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>Quick Tests</Text>
      <View style={styles.quickTestContainer}>
        {['Learning Streaks', 'Learning Milestones', 'Session Management', 'Offline Sync Status'].map(endpoint => (
          <TouchableOpacity
            key={endpoint}
            style={[styles.button, styles.smallButton]}
            onPress={() => testSpecificEndpoint(endpoint)}
            disabled={isTestRunning}
          >
            <Text style={styles.smallButtonText}>{endpoint}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {testResults && (
        <View style={styles.resultsContainer}>
          <Text style={styles.sectionTitle}>Test Results</Text>
          <View style={styles.summaryContainer}>
            <Text style={styles.summaryText}>
              Total: {testResults.summary.total} | 
              Passed: {testResults.summary.passed} | 
              Failed: {testResults.summary.failed}
            </Text>
            <Text style={[styles.successRate, testResults.summary.failed === 0 ? styles.success : styles.warning]}>
              Success Rate: {testResults.summary.successRate}
            </Text>
          </View>
        </View>
      )}

      <Text style={styles.sectionTitle}>Logs</Text>
      <View style={styles.logsContainer}>
        <ScrollView 
          ref={scrollViewRef}
          style={styles.logScrollView}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {logs.length === 0 ? (
            <Text style={styles.logText}>No logs yet. Run tests to see output.</Text>
          ) : (
            logs.map((log, index) => (
              <Text key={index} style={styles.logText}>{log}</Text>
            ))
          )}
        </ScrollView>
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Server Information</Text>
        <Text style={styles.infoText}>Backend URL: http://172.7.37.0:5000</Text>
        <Text style={styles.infoText}>Health Check: /health</Text>
        <Text style={styles.infoText}>API Prefix: /api/progress-advanced</Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  contentContainer: {
    padding: 20,
    paddingBottom: 50,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 30,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
  },
  primaryButton: {
    backgroundColor: '#007AFF',
  },
  secondaryButton: {
    backgroundColor: '#FF6B6B',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 15,
    marginTop: 20,
  },
  quickTestContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  smallButton: {
    backgroundColor: '#4ECDC4',
    padding: 10,
    margin: 5,
    minWidth: '45%',
  },
  smallButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  resultsContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryContainer: {
    alignItems: 'center',
  },
  summaryText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  successRate: {
    fontSize: 16,
    fontWeight: '600',
  },
  success: {
    color: '#4CAF50',
  },
  warning: {
    color: '#FF9800',
  },
  logsContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 15,
    height: 200,
    marginVertical: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  logScrollView: {
    flex: 1,
  },
  logText: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'monospace',
    marginBottom: 2,
  },
  infoContainer: {
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    padding: 15,
    marginTop: 20,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1976d2',
    marginBottom: 10,
  },
  infoText: {
    fontSize: 14,
    color: '#1976d2',
    marginBottom: 5,
    fontFamily: 'monospace',
  },
});

export default ApiTestScreen;
