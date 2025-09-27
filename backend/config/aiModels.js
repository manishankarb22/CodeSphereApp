// Comprehensive list of NVIDIA NIM API models
// Based on the latest NVIDIA NIM documentation and available models

const COMPREHENSIVE_MODELS = [
  // ===== META LLAMA MODELS =====
  {
    id: 'meta/llama-3.3-70b-instruct',
    name: 'Llama 3.3 70B Instruct',
    description: 'Latest Meta Llama 3.3 with enhanced capabilities',
    provider: 'Meta',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Text Generation', 'Instruction Following', 'Reasoning'],
    size: '70B',
    useCase: ['general', 'reasoning', 'code'],
    priority: 1
  },
  {
    id: 'meta/llama-3.1-8b-instruct',
    name: 'Llama 3.1 8B Instruct',
    description: 'Fast and efficient instruction-following model',
    provider: 'Meta',
    category: 'Language',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Text Generation', 'Instruction Following'],
    size: '8B',
    useCase: ['fast', 'general'],
    priority: 2
  },
  {
    id: 'meta/llama-3.1-70b-instruct',
    name: 'Llama 3.1 70B Instruct',
    description: 'High-performance instruction-following model',
    provider: 'Meta',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Text Generation', 'Instruction Following', 'Complex Reasoning'],
    size: '70B',
    useCase: ['general', 'reasoning', 'complex'],
    priority: 1
  },
  {
    id: 'meta/llama-3.1-405b-instruct',
    name: 'Llama 3.1 405B Instruct',
    description: 'Meta\'s largest and most capable model',
    provider: 'Meta',
    category: 'Language',
    maxTokens: 16384,
    isMultimodal: false,
    features: ['Text Generation', 'Advanced Reasoning', 'Complex Tasks'],
    size: '405B',
    useCase: ['complex', 'reasoning', 'research'],
    priority: 3
  },
  {
    id: 'meta/llama-3.2-90b-vision-instruct',
    name: 'Llama 3.2 90B Vision Instruct',
    description: 'Multimodal Llama with vision capabilities',
    provider: 'Meta',
    category: 'Vision',
    maxTokens: 8192,
    isMultimodal: true,
    features: ['Text Generation', 'Image Understanding', 'Visual Q&A', 'Document Analysis'],
    size: '90B',
    useCase: ['vision', 'multimodal', 'document'],
    priority: 1
  },
  {
    id: 'meta/llama-3.2-11b-vision-instruct',
    name: 'Llama 3.2 11B Vision Instruct',
    description: 'Efficient multimodal Llama with vision capabilities',
    provider: 'Meta',
    category: 'Vision',
    maxTokens: 8192,
    isMultimodal: true,
    features: ['Text Generation', 'Image Understanding', 'Visual Q&A', 'Efficient Processing'],
    size: '11B',
    useCase: ['vision', 'fast'],
    priority: 2
  },
  {
    id: 'meta/llama-4-scout-17b-16e-instruct',
    name: 'Llama 4 Scout 17B',
    description: 'Early access Llama 4 scout model',
    provider: 'Meta',
    category: 'Vision',
    maxTokens: 8192,
    isMultimodal: true,
    features: ['Text Generation', 'Multimodal Understanding'],
    size: '17B',
    useCase: ['experimental', 'multimodal'],
    priority: 3
  },

  // ===== DEEPSEEK MODELS =====
  {
    id: 'deepseek-ai/deepseek-r1',
    name: 'DeepSeek R1',
    description: 'Latest flagship DeepSeek reasoning model',
    provider: 'DeepSeek',
    category: 'Reasoning',
    maxTokens: 32768,
    isMultimodal: false,
    features: ['Advanced Reasoning', 'Chain of Thought', 'Problem Solving'],
    size: 'Large',
    useCase: ['reasoning', 'complex', 'analysis'],
    priority: 1
  },
  {
    id: 'deepseek-ai/deepseek-r1-distill-llama-8b',
    name: 'DeepSeek R1 Distill Llama 8B',
    description: 'Llama-based distillation of DeepSeek R1',
    provider: 'DeepSeek',
    category: 'Reasoning',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Reasoning', 'Efficient Processing', 'Instruction Following'],
    size: '8B',
    useCase: ['reasoning', 'fast'],
    priority: 2
  },
  {
    id: 'deepseek-ai/deepseek-r1-distill-qwen-32b',
    name: 'DeepSeek R1 Distill Qwen 32B',
    description: 'Qwen 32B distillation with DeepSeek reasoning',
    provider: 'DeepSeek',
    category: 'Reasoning',
    maxTokens: 16384,
    isMultimodal: false,
    features: ['Advanced Reasoning', 'Multilingual Support', 'Mathematical Reasoning'],
    size: '32B',
    useCase: ['reasoning', 'math', 'multilingual'],
    priority: 1
  },
  {
    id: 'deepseek-ai/deepseek-r1-distill-qwen-14b',
    name: 'DeepSeek R1 Distill Qwen 14B',
    description: 'Qwen 14B distillation with DeepSeek capabilities',
    provider: 'DeepSeek',
    category: 'Reasoning',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Reasoning', 'Code Understanding', 'Mathematical Tasks'],
    size: '14B',
    useCase: ['reasoning', 'code', 'math'],
    priority: 2
  },
  {
    id: 'deepseek-ai/deepseek-coder-v2-instruct',
    name: 'DeepSeek Coder v2 Instruct',
    description: 'Advanced coding assistance model',
    provider: 'DeepSeek',
    category: 'Code',
    maxTokens: 16384,
    isMultimodal: false,
    features: ['Code Generation', 'Code Completion', 'Debugging', 'Code Review'],
    size: 'Large',
    useCase: ['code', 'programming', 'debugging'],
    priority: 1
  },
  {
    id: 'deepseek-ai/deepseek-math-7b-instruct',
    name: 'DeepSeek Math 7B Instruct',
    description: 'Specialized mathematical reasoning model',
    provider: 'DeepSeek',
    category: 'Reasoning',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Mathematical Reasoning', 'Problem Solving', 'Step-by-step Solutions'],
    size: '7B',
    useCase: ['math', 'reasoning', 'education'],
    priority: 1
  },
  {
    id: 'deepseek-ai/deepseek-llm-67b-chat',
    name: 'DeepSeek LLM 67B Chat',
    description: 'Large conversational model',
    provider: 'DeepSeek',
    category: 'Language',
    maxTokens: 16384,
    isMultimodal: false,
    features: ['Conversational AI', 'Text Generation', 'Question Answering'],
    size: '67B',
    useCase: ['chat', 'general', 'conversation'],
    priority: 2
  },

  // ===== QWEN MODELS =====
  {
    id: 'qwen/qwen3-coder-480b-a35b-instruct',
    name: 'Qwen 2.5 400B Instruct',
    description: 'Flagship Qwen 400B model with exceptional reasoning capabilities',
    provider: 'Qwen',
    category: 'Reasoning',
    maxTokens: 32768,
    isMultimodal: false,
    features: ['Advanced Reasoning', 'Quiz Generation', 'Educational Content', 'Complex Problem Solving'],
    size: '400B',
    useCase: ['reasoning', 'complex', 'quiz-generation', 'education'],
    priority: 1
  },
  {
    id: 'qwen/qwen2.5-72b-instruct',
    name: 'Qwen 2.5 72B Instruct',
    description: 'Latest Qwen model with enhanced capabilities',
    provider: 'Qwen',
    category: 'Language',
    maxTokens: 32768,
    isMultimodal: false,
    features: ['Text Generation', 'Multilingual Support', 'Instruction Following'],
    size: '72B',
    useCase: ['general', 'multilingual', 'long-context'],
    priority: 1
  },
  {
    id: 'qwen/qwen3-coder-480b',
    name: 'Qwen3 Coder 480B',
    description: 'Massive specialized coding model',
    provider: 'Qwen',
    category: 'Code',
    maxTokens: 32768,
    isMultimodal: false,
    features: ['Advanced Code Generation', 'Multiple Languages', 'Architecture Design'],
    size: '480B',
    useCase: ['code', 'complex', 'architecture'],
    priority: 3
  },
  {
    id: 'qwen/qwen3-235b-a22b',
    name: 'Qwen3 235B A22B',
    description: 'Large-scale Qwen reasoning model',
    provider: 'Qwen',
    category: 'Reasoning',
    maxTokens: 32768,
    isMultimodal: false,
    features: ['Complex Reasoning', 'Advanced Problem Solving', 'Multi-step Tasks'],
    size: '235B',
    useCase: ['reasoning', 'complex', 'research'],
    priority: 2
  },
  {
    id: 'qwen/qwen2-vl-72b-instruct',
    name: 'Qwen2 VL 72B Instruct',
    description: 'Qwen vision-language model',
    provider: 'Qwen',
    category: 'Vision',
    maxTokens: 16384,
    isMultimodal: true,
    features: ['Image Understanding', 'Visual Q&A', 'Document Analysis'],
    size: '72B',
    useCase: ['vision', 'multimodal', 'document'],
    priority: 1
  },
  {
    id: 'qwen/qwen-qwq-32b-preview',
    name: 'Qwen QwQ 32B Preview',
    description: 'Question-with-Question reasoning model',
    provider: 'Qwen',
    category: 'Reasoning',
    maxTokens: 16384,
    isMultimodal: false,
    features: ['Self-Questioning', 'Deep Reasoning', 'Critical Thinking'],
    size: '32B',
    useCase: ['reasoning', 'analysis', 'critical-thinking'],
    priority: 2
  },
  {
    id: 'qwen/qwen2.5-7b-instruct',
    name: 'Qwen 2.5 7B Instruct',
    description: 'Efficient Qwen model for general tasks',
    provider: 'Qwen',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Text Generation', 'Instruction Following', 'Multilingual'],
    size: '7B',
    useCase: ['general', 'fast', 'multilingual'],
    priority: 2
  },

  // ===== NVIDIA MODELS =====
  {
    id: 'nvidia/nemotron-4-340b-instruct',
    name: 'Nemotron 4 340B Instruct',
    description: 'NVIDIA\'s most powerful foundation model',
    provider: 'NVIDIA',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: true,
    features: ['Advanced Reasoning', 'Multimodal Understanding', 'Code Generation'],
    size: '340B',
    useCase: ['complex', 'multimodal', 'enterprise'],
    priority: 3
  },
  {
    id: 'nvidia/nvidia-nemotron-nano-9b-v2',
    name: 'Nemotron Nano 9B v2',
    description: 'Compact and efficient NVIDIA model',
    provider: 'NVIDIA',
    category: 'Language',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Efficient Processing', 'Fast Inference', 'Instruction Following'],
    size: '9B',
    useCase: ['fast', 'efficient', 'edge'],
    priority: 2
  },
  {
    id: 'nvidia/llama-3.3-nemotron-super-49b-v1.5',
    name: 'Llama 3.3 Nemotron Super 49B',
    description: 'NVIDIA optimized Llama 3.3 variant',
    provider: 'NVIDIA',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Enhanced Performance', 'Optimized Inference', 'Advanced Reasoning'],
    size: '49B',
    useCase: ['general', 'optimized', 'reasoning'],
    priority: 1
  },
  {
    id: 'nvidia/nemotron-4-mini-flash-reasoning',
    name: 'Nemotron 4 Mini Flash Reasoning',
    description: 'Fast reasoning-focused model',
    provider: 'NVIDIA',
    category: 'Reasoning',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Fast Reasoning', 'Logical Problem Solving', 'Quick Inference'],
    size: 'Mini',
    useCase: ['reasoning', 'fast', 'logic'],
    priority: 1
  },

  // ===== MICROSOFT MODELS =====
  {
    id: 'microsoft/phi-4-mini-flash-reasoning',
    name: 'Phi-4 Mini Flash Reasoning',
    description: 'Microsoft\'s compact reasoning model',
    provider: 'Microsoft',
    category: 'Reasoning',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Efficient Reasoning', 'Mathematical Problem Solving', 'Code Understanding'],
    size: 'Mini',
    useCase: ['reasoning', 'math', 'efficient'],
    priority: 1
  },
  {
    id: 'microsoft/phi-4-multimodal-instruct',
    name: 'Phi-4 Multimodal Instruct',
    description: 'Microsoft\'s multimodal instruction model',
    provider: 'Microsoft',
    category: 'Vision',
    maxTokens: 8192,
    isMultimodal: true,
    features: ['Image Understanding', 'Document Analysis', 'Visual Reasoning'],
    size: 'Medium',
    useCase: ['vision', 'multimodal', 'document'],
    priority: 2
  },
  {
    id: 'microsoft/phi-3.5-mini-instruct',
    name: 'Phi-3.5 Mini Instruct',
    description: 'Lightweight instruction-following model',
    provider: 'Microsoft',
    category: 'Language',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Instruction Following', 'Efficient Processing', 'General Tasks'],
    size: 'Mini',
    useCase: ['fast', 'efficient', 'general'],
    priority: 2
  },

  // ===== GOOGLE MODELS =====
  {
    id: 'google/gemma-3-27b-it',
    name: 'Gemma 3 27B IT',
    description: 'Google\'s latest Gemma model',
    provider: 'Google',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Text Generation', 'Instruction Following', 'Reasoning'],
    size: '27B',
    useCase: ['general', 'reasoning', 'instruction'],
    priority: 2
  },
  {
    id: 'google/gemma-2-9b-it',
    name: 'Gemma 2 9B IT',
    description: 'Efficient Gemma model for general tasks',
    provider: 'Google',
    category: 'Language',
    maxTokens: 8192,
    isMultimodal: false,
    features: ['Text Generation', 'Efficient Processing', 'Multilingual'],
    size: '9B',
    useCase: ['general', 'efficient', 'multilingual'],
    priority: 2
  },
  {
    id: 'google/gemma-2-2b-it',
    name: 'Gemma 2 2B IT',
    description: 'Compact Gemma model for edge deployment',
    provider: 'Google',
    category: 'Language',
    maxTokens: 4096,
    isMultimodal: false,
    features: ['Lightweight', 'Fast Inference', 'Edge Computing'],
    size: '2B',
    useCase: ['fast', 'lightweight', 'edge'],
    priority: 3
  }
];

// Helper functions for filtering models
const getModelsByCategory = (category) => {
  return COMPREHENSIVE_MODELS.filter(model => model.category === category);
};

const getModelsByProvider = (provider) => {
  return COMPREHENSIVE_MODELS.filter(model => model.provider === provider);
};

const getMultimodalModels = () => {
  return COMPREHENSIVE_MODELS.filter(model => model.isMultimodal);
};

const getModelsByUseCase = (useCase) => {
  return COMPREHENSIVE_MODELS.filter(model => model.useCase.includes(useCase));
};

const getModelsBySize = (sizeCategory) => {
  const sizeMap = {
    'small': ['2B', '7B', '8B', '9B', 'Mini', 'Small'],
    'medium': ['11B', '14B', '17B', '27B', '32B', 'Medium'],
    'large': ['49B', '67B', '70B', '72B', '90B', '235B', '340B', '400B', '405B', '480B', 'Large']
  };
  
  return COMPREHENSIVE_MODELS.filter(model => 
    sizeMap[sizeCategory]?.includes(model.size)
  );
};

const getRecommendedModels = (useCase, priority = 1) => {
  const models = getModelsByUseCase(useCase);
  return models
    .filter(model => model.priority <= priority)
    .sort((a, b) => a.priority - b.priority);
};

// Smart model selection based on request characteristics
const selectBestModel = (requestContext) => {
  const {
    type = 'general', // general, code, reasoning, vision, math, fast
    complexity = 'medium', // simple, medium, complex
    needsVision = false,
    prefersFast = false,
    longContext = false,
    language = 'en'
  } = requestContext;

  let candidates = COMPREHENSIVE_MODELS;

  // Filter by vision requirement
  if (needsVision) {
    candidates = candidates.filter(model => model.isMultimodal);
  }

  // Filter by use case
  if (type !== 'general') {
    const useCaseCandidates = candidates.filter(model => model.useCase.includes(type));
    if (useCaseCandidates.length > 0) {
      candidates = useCaseCandidates;
    }
  }

  // Filter by context length requirement
  if (longContext) {
    candidates = candidates.filter(model => model.maxTokens >= 16384);
  }

  // Sort by preference
  if (prefersFast) {
    candidates = candidates.filter(model => 
      model.useCase.includes('fast') || 
      ['Mini', 'Small', '2B', '7B', '8B', '9B'].includes(model.size)
    );
  }

  // Sort by complexity requirement
  if (complexity === 'complex') {
    candidates = candidates.filter(model => 
      model.useCase.includes('complex') || 
      ['Large', '70B', '72B', '90B', '235B', '340B', '405B', '480B'].includes(model.size)
    );
  } else if (complexity === 'simple') {
    candidates = candidates.filter(model => 
      model.priority <= 2 && 
      !model.useCase.includes('complex')
    );
  }

  // Default selections by type - Using Qwen 3 Coder 480B for all operations
  const defaultModels = {
    general: 'qwen/qwen3-coder-480b-a35b-instruct',
    code: 'qwen/qwen3-coder-480b-a35b-instruct',
    reasoning: 'qwen/qwen3-coder-480b-a35b-instruct',
    math: 'qwen/qwen3-coder-480b-a35b-instruct',
    vision: 'meta/llama-3.2-90b-vision-instruct', // Keep vision model for multimodal needs
    fast: 'qwen/qwen3-coder-480b-a35b-instruct',
    chat: 'qwen/qwen3-coder-480b-a35b-instruct',
    'quiz-generation': 'qwen/qwen3-coder-480b-a35b-instruct',
    education: 'qwen/qwen3-coder-480b-a35b-instruct',
    complex: 'qwen/qwen3-coder-480b-a35b-instruct',
    'study-plan': 'qwen/qwen3-coder-480b-a35b-instruct'
  };

  // Return best candidate or default
  if (candidates.length > 0) {
    // Sort by priority and return best match
    candidates.sort((a, b) => a.priority - b.priority);
    return candidates[0];
  }

  // Fallback to default model for type
  const defaultModelId = defaultModels[type] || defaultModels.general;
  return COMPREHENSIVE_MODELS.find(model => model.id === defaultModelId) || COMPREHENSIVE_MODELS[0];
};

// Get model by ID
const getModelById = (modelId) => {
  return COMPREHENSIVE_MODELS.find(model => model.id === modelId);
};

// Get available categories
const getAvailableCategories = () => {
  return [...new Set(COMPREHENSIVE_MODELS.map(model => model.category))];
};

// Get available providers
const getAvailableProviders = () => {
  return [...new Set(COMPREHENSIVE_MODELS.map(model => model.provider))];
};

// Get featured models (priority 1)
const getFeaturedModels = () => {
  return COMPREHENSIVE_MODELS.filter(model => model.priority === 1);
};

module.exports = {
  COMPREHENSIVE_MODELS,
  getModelsByCategory,
  getModelsByProvider,
  getMultimodalModels,
  getModelsByUseCase,
  getModelsBySize,
  getRecommendedModels,
  selectBestModel,
  getModelById,
  getAvailableCategories,
  getAvailableProviders,
  getFeaturedModels
};
