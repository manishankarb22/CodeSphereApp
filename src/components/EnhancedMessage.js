import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';

const EnhancedMessage = ({ message, isUser, isError }) => {
  // Parse message for code blocks and format accordingly
  const parseMessageContent = (text) => {
    if (!text) return [];
    
    const parts = [];
    const codeBlockRegex = /```(\w+)?\n?([\s\S]*?)```/g;
    const inlineCodeRegex = /`([^`]+)`/g;
    
    let lastIndex = 0;
    let match;
    
    // First, handle code blocks
    const codeBlocks = [];
    while ((match = codeBlockRegex.exec(text)) !== null) {
      codeBlocks.push({
        start: match.index,
        end: match.index + match[0].length,
        language: match[1] || 'text',
        code: match[2].trim(),
        fullMatch: match[0]
      });
    }
    
    // Process text, replacing code blocks
    let processedText = text;
    codeBlocks.forEach((block, index) => {
      processedText = processedText.replace(block.fullMatch, `__CODE_BLOCK_${index}__`);
    });
    
    // Now split by paragraphs and handle inline code
    const paragraphs = processedText.split('\n\n');
    
    paragraphs.forEach((paragraph, paragraphIndex) => {
      if (paragraph.trim() === '') return;
      
      // Check if this paragraph is a code block placeholder
      const codeBlockMatch = paragraph.match(/__CODE_BLOCK_(\d+)__/);
      if (codeBlockMatch) {
        const blockIndex = parseInt(codeBlockMatch[1]);
        const codeBlock = codeBlocks[blockIndex];
        if (codeBlock) {
          parts.push({
            type: 'codeBlock',
            content: codeBlock.code,
            language: codeBlock.language,
            key: `code-block-${paragraphIndex}`
          });
        }
      } else {
        // Handle inline code and regular text
        const inlineParts = [];
        let lastInlineIndex = 0;
        let inlineMatch;
        
        const tempRegex = new RegExp(inlineCodeRegex.source, inlineCodeRegex.flags);
        while ((inlineMatch = tempRegex.exec(paragraph)) !== null) {
          // Add text before inline code
          if (inlineMatch.index > lastInlineIndex) {
            const beforeText = paragraph.substring(lastInlineIndex, inlineMatch.index);
            if (beforeText.trim()) {
              inlineParts.push({
                type: 'text',
                content: beforeText,
                key: `text-${paragraphIndex}-${inlineParts.length}`
              });
            }
          }
          
          // Add inline code
          inlineParts.push({
            type: 'inlineCode',
            content: inlineMatch[1],
            key: `inline-code-${paragraphIndex}-${inlineParts.length}`
          });
          
          lastInlineIndex = inlineMatch.index + inlineMatch[0].length;
        }
        
        // Add remaining text
        if (lastInlineIndex < paragraph.length) {
          const remainingText = paragraph.substring(lastInlineIndex);
          if (remainingText.trim()) {
            inlineParts.push({
              type: 'text',
              content: remainingText,
              key: `text-final-${paragraphIndex}`
            });
          }
        }
        
        // If no inline code was found, treat as regular text
        if (inlineParts.length === 0) {
          inlineParts.push({
            type: 'text',
            content: paragraph,
            key: `text-simple-${paragraphIndex}`
          });
        }
        
        parts.push({
          type: 'paragraph',
          parts: inlineParts,
          key: `paragraph-${paragraphIndex}`
        });
      }
    });
    
    return parts;
  };

  const copyCodeToClipboard = async (code) => {
    try {
      await Clipboard.setStringAsync(code);
      Alert.alert('Success', 'Code copied to clipboard!');
    } catch (error) {
      Alert.alert('Error', 'Failed to copy code to clipboard');
    }
  };

  const renderCodeBlock = (code, language, key) => (
    <View key={key} style={styles.codeBlockContainer}>
      <View style={styles.codeBlockHeader}>
        <Text style={styles.codeLanguage}>{language}</Text>
        <TouchableOpacity 
          onPress={() => copyCodeToClipboard(code)}
          style={styles.copyButton}
        >
          <MaterialIcons name="content-copy" size={16} color="#666" />
          <Text style={styles.copyButtonText}>Copy</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.codeBlock}>
        <Text style={styles.codeText}>{code}</Text>
      </View>
    </View>
  );

  const renderInlineCode = (code, key) => (
    <Text key={key} style={styles.inlineCode}>{code}</Text>
  );

  const renderParagraph = (paragraphData) => (
    <View key={paragraphData.key} style={styles.paragraphContainer}>
      <Text style={[styles.messageText, isUser ? styles.userMessageText : styles.aiMessageText]}>
        {paragraphData.parts.map(part => {
          switch (part.type) {
            case 'text':
              return <Text key={part.key}>{part.content}</Text>;
            case 'inlineCode':
              return renderInlineCode(part.content, part.key);
            default:
              return <Text key={part.key}>{part.content}</Text>;
          }
        })}
      </Text>
    </View>
  );

  const renderContent = () => {
    const parts = parseMessageContent(message.text);
    
    return parts.map(part => {
      switch (part.type) {
        case 'codeBlock':
          return renderCodeBlock(part.content, part.language, part.key);
        case 'paragraph':
          return renderParagraph(part);
        default:
          return (
            <Text 
              key={part.key} 
              style={[styles.messageText, isUser ? styles.userMessageText : styles.aiMessageText]}
            >
              {part.content}
            </Text>
          );
      }
    });
  };

  return (
    <View
      style={[
        styles.messageContainer,
        isUser ? styles.userMessage : styles.aiMessage,
        isError && styles.errorMessage
      ]}
    >
      {!isUser && (
        <MaterialIcons 
          name="smart-toy" 
          size={20} 
          color={isError ? "#F44336" : "#6200ee"} 
          style={styles.aiIcon} 
        />
      )}
      
      <View style={[styles.messageContent, isUser && styles.userMessageContent]}>
        {renderContent()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    marginBottom: 16,
    maxWidth: '85%',
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  userMessage: {
    alignSelf: 'flex-end',
    justifyContent: 'flex-end',
  },
  aiMessage: {
    alignSelf: 'flex-start',
  },
  errorMessage: {
    backgroundColor: '#ffebee',
    borderColor: '#F44336',
    borderWidth: 1,
  },
  aiIcon: {
    marginRight: 8,
    marginTop: 6,
  },
  messageContent: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 18,
    borderBottomLeftRadius: 4,
    padding: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  userMessageContent: {
    backgroundColor: '#6200ee',
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 4,
  },
  paragraphContainer: {
    marginBottom: 8,
  },
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  userMessageText: {
    color: '#fff',
  },
  aiMessageText: {
    color: '#1a1a1a',
  },
  codeBlockContainer: {
    marginVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f8f9fa',
    borderWidth: 1,
    borderColor: '#e1e5e9',
    overflow: 'hidden',
  },
  codeBlockHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#e9ecef',
    borderBottomWidth: 1,
    borderBottomColor: '#dee2e6',
  },
  codeLanguage: {
    fontSize: 12,
    fontWeight: '600',
    color: '#495057',
    textTransform: 'uppercase',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  copyButtonText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 4,
  },
  codeBlock: {
    padding: 12,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: 14,
    lineHeight: 20,
    color: '#212529',
  },
  inlineCode: {
    fontFamily: 'monospace',
    fontSize: 14,
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 4,
    color: '#e83e8c',
  },
});

export default EnhancedMessage;
