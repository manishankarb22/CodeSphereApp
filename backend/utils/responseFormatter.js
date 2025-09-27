// Response formatting utilities for AI chat responses
// Handles markdown parsing, code block formatting, and removes unwanted symbols

class ResponseFormatter {
  constructor() {
    // Common patterns for cleaning responses
    this.cleanupPatterns = [
      // Remove markdown symbols that display as text
      { pattern: /\*\*(.*?)\*\*/g, replacement: '$1' }, // Bold markdown
      { pattern: /__(.*?)__/g, replacement: '$1' }, // Bold underscore
      { pattern: /\*(.*?)\*/g, replacement: '$1' }, // Italic markdown
      { pattern: /_(.*?)_/g, replacement: '$1' }, // Italic underscore
      { pattern: /#{1,6}\s/g, replacement: '' }, // Header markdown
      { pattern: /^>\s/gm, replacement: '' }, // Blockquote
      { pattern: /^\s*[\-\*\+]\s/gm, replacement: '• ' }, // List items
      { pattern: /^\s*\d+\.\s/gm, replacement: (match) => match.replace(/\d+/, (num) => `${num}`) }, // Numbered lists
    ];

    // Code block patterns
    this.codeBlockPatterns = {
      fenced: /```(\w+)?\n?([\s\S]*?)```/g,
      inline: /`([^`]+)`/g,
      generic: /```([\s\S]*?)```/g
    };

    // Language aliases for syntax highlighting
    this.languageAliases = {
      'js': 'javascript',
      'ts': 'typescript',
      'py': 'python',
      'rb': 'ruby',
      'sh': 'bash',
      'yml': 'yaml',
      'md': 'markdown',
      'htm': 'html',
      'css': 'css',
      'json': 'json',
      'xml': 'xml',
      'sql': 'sql',
      'php': 'php',
      'java': 'java',
      'cpp': 'cpp',
      'c': 'c',
      'go': 'go',
      'rust': 'rust',
      'kotlin': 'kotlin',
      'swift': 'swift'
    };
  }

  // Main formatting function
  formatResponse(rawResponse, options = {}) {
    const {
      preserveCodeBlocks = true,
      removeMarkdown = true,
      enhanceFormatting = true,
      maxLength = null,
      cleanSymbols = true
    } = options;

    let formatted = rawResponse;

    try {
      // Step 1: Extract and preserve code blocks
      const codeBlocks = [];
      if (preserveCodeBlocks) {
        formatted = this.extractCodeBlocks(formatted, codeBlocks);
      }

      // Step 2: Clean unwanted symbols and markdown
      if (cleanSymbols) {
        formatted = this.cleanUnwantedSymbols(formatted);
      }

      if (removeMarkdown) {
        formatted = this.removeMarkdownSyntax(formatted);
      }

      // Step 3: Enhance formatting
      if (enhanceFormatting) {
        formatted = this.enhanceTextFormatting(formatted);
      }

      // Step 4: Restore code blocks
      if (preserveCodeBlocks) {
        formatted = this.restoreCodeBlocks(formatted, codeBlocks);
      }

      // Step 5: Final cleanup
      formatted = this.finalCleanup(formatted);

      // Step 6: Truncate if needed
      if (maxLength && formatted.length > maxLength) {
        formatted = this.truncateResponse(formatted, maxLength);
      }

      return formatted;

    } catch (error) {
      console.error('Error formatting response:', error);
      return rawResponse; // Return original on error
    }
  }

  // Extract code blocks and replace with placeholders
  extractCodeBlocks(text, codeBlocks) {
    let result = text;

    // Extract fenced code blocks
    result = result.replace(this.codeBlockPatterns.fenced, (match, language, code) => {
      const index = codeBlocks.length;
      const normalizedLanguage = this.languageAliases[language?.toLowerCase()] || language || 'text';
      
      codeBlocks.push({
        type: 'fenced',
        language: normalizedLanguage,
        code: code.trim(),
        original: match
      });
      
      return `__CODE_BLOCK_${index}__`;
    });

    // Extract inline code
    result = result.replace(this.codeBlockPatterns.inline, (match, code) => {
      const index = codeBlocks.length;
      
      codeBlocks.push({
        type: 'inline',
        code: code.trim(),
        original: match
      });
      
      return `__INLINE_CODE_${index}__`;
    });

    return result;
  }

  // Restore code blocks from placeholders
  restoreCodeBlocks(text, codeBlocks) {
    let result = text;

    codeBlocks.forEach((block, index) => {
      if (block.type === 'fenced') {
        const placeholder = `__CODE_BLOCK_${index}__`;
        const formatted = this.formatCodeBlock(block.code, block.language);
        result = result.replace(placeholder, formatted);
      } else if (block.type === 'inline') {
        const placeholder = `__INLINE_CODE_${index}__`;
        result = result.replace(placeholder, `\`${block.code}\``);
      }
    });

    return result;
  }

  // Format code blocks for better display
  formatCodeBlock(code, language) {
    // Add proper formatting for React Native display
    return `\`\`\`${language}\n${code}\n\`\`\``;
  }

  // Clean unwanted symbols like ##, **, etc.
  cleanUnwantedSymbols(text) {
    let cleaned = text;

    // Remove excessive markdown symbols
    cleaned = cleaned.replace(/#{2,}\s*/g, ''); // Multiple hash symbols
    cleaned = cleaned.replace(/\*{3,}/g, ''); // Three or more asterisks
    cleaned = cleaned.replace(/_{3,}/g, ''); // Three or more underscores
    cleaned = cleaned.replace(/`{3,}(?!\w)/g, ''); // Orphaned code fences
    cleaned = cleaned.replace(/^[\*\-_=]{3,}$/gm, ''); // Horizontal rules
    
    return cleaned;
  }

  // Remove markdown syntax while preserving content
  removeMarkdownSyntax(text) {
    let cleaned = text;

    this.cleanupPatterns.forEach(({ pattern, replacement }) => {
      if (typeof replacement === 'function') {
        cleaned = cleaned.replace(pattern, replacement);
      } else {
        cleaned = cleaned.replace(pattern, replacement);
      }
    });

    return cleaned;
  }

  // Enhance text formatting for better readability
  enhanceTextFormatting(text) {
    let enhanced = text;

    // Improve paragraph spacing
    enhanced = enhanced.replace(/\n{3,}/g, '\n\n');

    // Format numbered lists better
    enhanced = enhanced.replace(/^(\d+)\.\s+(.+)$/gm, '$1. $2');

    // Improve bullet points
    enhanced = enhanced.replace(/^[\-\*\+]\s+(.+)$/gm, '• $1');

    // Clean up extra spaces
    enhanced = enhanced.replace(/[ \t]+/g, ' ');
    enhanced = enhanced.replace(/\n[ \t]+/g, '\n');

    return enhanced;
  }

  // Final cleanup
  finalCleanup(text) {
    return text
      .replace(/^\s+|\s+$/g, '') // Trim start and end
      .replace(/\n{3,}/g, '\n\n') // Max 2 consecutive newlines
      .replace(/[ \t]{2,}/g, ' '); // Single spaces only
  }

  // Truncate response if too long
  truncateResponse(text, maxLength) {
    if (text.length <= maxLength) return text;

    const truncated = text.substring(0, maxLength - 3);
    const lastSpace = truncated.lastIndexOf(' ');
    
    return lastSpace > maxLength * 0.8 
      ? truncated.substring(0, lastSpace) + '...'
      : truncated + '...';
  }

  // Parse response for structured content
  parseStructuredContent(text) {
    const result = {
      plainText: '',
      codeBlocks: [],
      lists: [],
      headings: [],
      links: [],
      hasStructure: false
    };

    try {
      // Extract code blocks
      const codeMatches = [...text.matchAll(this.codeBlockPatterns.fenced)];
      result.codeBlocks = codeMatches.map(match => ({
        language: this.languageAliases[match[1]?.toLowerCase()] || match[1] || 'text',
        code: match[2].trim(),
        fullMatch: match[0]
      }));

      // Extract lists
      const listItems = [...text.matchAll(/^[\s]*[\-\*\+•]\s+(.+)$/gm)];
      if (listItems.length > 0) {
        result.lists.push({
          type: 'unordered',
          items: listItems.map(match => match[1])
        });
      }

      const numberedItems = [...text.matchAll(/^[\s]*(\d+)\.\s+(.+)$/gm)];
      if (numberedItems.length > 0) {
        result.lists.push({
          type: 'ordered',
          items: numberedItems.map(match => ({ number: match[1], text: match[2] }))
        });
      }

      // Extract headings
      const headings = [...text.matchAll(/^(#{1,6})\s+(.+)$/gm)];
      result.headings = headings.map(match => ({
        level: match[1].length,
        text: match[2]
      }));

      // Extract links
      const links = [...text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)];
      result.links = links.map(match => ({
        text: match[1],
        url: match[2]
      }));

      // Remove structured content for plain text
      result.plainText = text
        .replace(this.codeBlockPatterns.fenced, '')
        .replace(/^[\s]*[\-\*\+•]\s+.+$/gm, '')
        .replace(/^[\s]*\d+\.\s+.+$/gm, '')
        .replace(/^#{1,6}\s+.+$/gm, '')
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
        .replace(/\n{2,}/g, '\n')
        .trim();

      result.hasStructure = result.codeBlocks.length > 0 || 
                           result.lists.length > 0 || 
                           result.headings.length > 0 || 
                           result.links.length > 0;

      return result;

    } catch (error) {
      console.error('Error parsing structured content:', error);
      result.plainText = text;
      return result;
    }
  }

  // Detect response type and suggest formatting
  detectResponseType(text) {
    const codeBlockCount = (text.match(this.codeBlockPatterns.fenced) || []).length;
    const inlineCodeCount = (text.match(this.codeBlockPatterns.inline) || []).length;
    const listCount = (text.match(/^[\s]*[\-\*\+•]\s+/gm) || []).length;
    const questionCount = (text.match(/\?/g) || []).length;
    const exclamationCount = (text.match(/!/g) || []).length;

    const wordCount = text.split(/\s+/).length;
    const hasNumbers = /\b\d+\b/.test(text);
    const hasTechnicalTerms = /\b(function|class|method|variable|array|object|API|HTTP|JSON|database|server|client|algorithm|code|programming|development)\b/i.test(text);

    // Determine response type
    if (codeBlockCount >= 2 || (codeBlockCount >= 1 && inlineCodeCount >= 3)) {
      return { type: 'code-heavy', confidence: 0.9 };
    } else if (codeBlockCount >= 1 || inlineCodeCount >= 2) {
      return { type: 'technical', confidence: 0.8 };
    } else if (listCount >= 3) {
      return { type: 'structured', confidence: 0.8 };
    } else if (questionCount >= 2 && wordCount < 100) {
      return { type: 'clarification', confidence: 0.7 };
    } else if (hasTechnicalTerms && hasNumbers) {
      return { type: 'instructional', confidence: 0.7 };
    } else if (exclamationCount >= 2) {
      return { type: 'enthusiastic', confidence: 0.6 };
    } else if (wordCount > 200) {
      return { type: 'detailed-explanation', confidence: 0.6 };
    } else {
      return { type: 'conversational', confidence: 0.5 };
    }
  }

  // Format for specific use cases
  formatForContext(text, context) {
    const baseFormatted = this.formatResponse(text);

    switch (context) {
      case 'education':
        return this.formatForEducation(baseFormatted);
      case 'code-help':
        return this.formatForCodeHelp(baseFormatted);
      case 'troubleshooting':
        return this.formatForTroubleshooting(baseFormatted);
      case 'explanation':
        return this.formatForExplanation(baseFormatted);
      default:
        return baseFormatted;
    }
  }

  // Educational formatting
  formatForEducation(text) {
    // Add clear section breaks and emphasis on key points
    return text.replace(/\n([A-Z][^.!?]*[:.])/, '\n\n**$1**');
  }

  // Code help formatting
  formatForCodeHelp(text) {
    // Ensure code examples are well-separated
    return text.replace(/(```)(\w+)?\n/g, '\n$1$2\n');
  }

  // Troubleshooting formatting
  formatForTroubleshooting(text) {
    // Emphasize steps and solutions
    return text
      .replace(/^(\d+\.\s*)(.*)/gm, '**Step $1** $2')
      .replace(/(Solution|Fix|Try this):/gi, '\n**$1:**');
  }

  // Explanation formatting
  formatForExplanation(text) {
    // Add clear paragraph breaks for better readability
    return text.replace(/\.\s+([A-Z])/g, '.\n\n$1');
  }
}

// Singleton instance
const responseFormatter = new ResponseFormatter();

module.exports = responseFormatter;
