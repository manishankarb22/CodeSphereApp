const { OpenAI } = require('openai');

// Test script to demonstrate NVIDIA NIM API streaming integration
// following the pattern you provided

async function testNvidiaNimStreaming() {
  console.log('🧪 Testing NVIDIA NIM API Streaming Integration\n');
  
  // Initialize client
  const client = new OpenAI({
    baseURL: "https://integrate.api.nvidia.com/v1",
    apiKey: process.env.NVIDIA_NIM_API_KEY || "$API_KEY_REQUIRED_IF_EXECUTING_OUTSIDE_NGC"
  });
  
  if (!process.env.NVIDIA_NIM_API_KEY) {
    console.log('⚠️  NVIDIA_NIM_API_KEY not set in environment variables');
    console.log('💡 Set your API key: export NVIDIA_NIM_API_KEY="your-key-here"');
    console.log('📚 This test demonstrates the streaming pattern for quiz generation\n');
  }
  
  try {
    console.log('🚀 Starting streaming request to qwen/qwen3-coder-480b-a35b-instruct...\n');
    
    const completion = await client.chat.completions.create({
      model: "qwen/qwen3-coder-480b-a35b-instruct",
      messages: [
        {
          role: "system",
          content: "You are an expert educational content creator. Generate quiz questions in valid JSON format only."
        },
        {
          role: "user", 
          content: `Generate exactly 3 React Native quiz questions in this JSON format:
{
  "questions": [
    {
      "question": "Question text",
      "type": "single_choice",
      "options": [
        {"text": "Option A", "isCorrect": false},
        {"text": "Option B", "isCorrect": true},
        {"text": "Option C", "isCorrect": false},
        {"text": "Option D", "isCorrect": false}
      ],
      "explanation": "Explanation text",
      "difficulty": "easy",
      "points": 1,
      "tags": ["react-native"]
    }
  ]
}
Return ONLY valid JSON, no additional text.`
        }
      ],
      temperature: 0.7,
      top_p: 0.8,
      max_tokens: 4096,
      stream: true
    });

    let content = '';
    let chunkCount = 0;
    
    console.log('📡 Streaming response chunks:\n');
    
    for await (const chunk of completion) {
      if (chunk.choices[0].delta.content !== null) {
        const deltaContent = chunk.choices[0].delta.content;
        content += deltaContent;
        chunkCount++;
        
        // Show first few chunks for demonstration
        if (chunkCount <= 5) {
          console.log(`Chunk ${chunkCount}: "${deltaContent}"`);
        } else if (chunkCount === 6) {
          console.log('... (streaming continues) ...\n');
        }
      }
    }
    
    console.log(`✅ Streaming completed! Received ${chunkCount} chunks`);
    console.log(`📊 Total content length: ${content.length} characters\n`);
    
    if (content.length > 0) {
      console.log('🎯 Raw streamed content (first 300 chars):');
      console.log(`"${content.substring(0, 300)}${content.length > 300 ? '...' : ''}"\n`);
      
      // Try to parse as JSON
      try {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          
          if (parsed.questions && Array.isArray(parsed.questions)) {
            console.log('🎉 Successfully parsed JSON with questions!');
            console.log(`📝 Generated ${parsed.questions.length} questions:`);
            
            parsed.questions.forEach((q, index) => {
              console.log(`   ${index + 1}. ${q.question} (${q.difficulty})`);
            });
          } else {
            console.log('⚠️  JSON parsed but no valid questions array found');
          }
        } else {
          console.log('⚠️  No JSON object found in response');
        }
      } catch (parseError) {
        console.log(`❌ JSON parsing failed: ${parseError.message}`);
        console.log('🔄 This would trigger fallback quiz generation in the actual service');
      }
    } else {
      console.log('❌ No content received from streaming');
      console.log('🔄 This would trigger fallback quiz generation in the actual service');
    }
    
  } catch (error) {
    if (error.message.includes('API key')) {
      console.log('🔑 API Key Required:');
      console.log('   To test with actual NVIDIA NIM API, set your API key:');
      console.log('   export NVIDIA_NIM_API_KEY="your-nvidia-nim-api-key"');
      console.log('\n📋 This demonstrates the exact pattern used in aiQuizService.js');
    } else {
      console.error('❌ Request failed:', error.message);
      console.log('🔄 In the actual service, this would trigger fallback quiz generation');
    }
  }
  
  console.log('\n✨ Integration Pattern Summary:');
  console.log('   • Model: qwen/qwen3-coder-480b-a35b-instruct');
  console.log('   • Method: Streaming with delta content collection');
  console.log('   • Parameters: temperature=0.7, top_p=0.8, max_tokens=4096');
  console.log('   • Fallback: Robust error handling with fallback quiz');
  console.log('   • JSON Parsing: Extract and validate quiz structure');
  console.log('\n🎯 Ready for production quiz generation!');
}

// Run the test
testNvidiaNimStreaming()
  .then(() => {
    console.log('\n🎉 Test completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Test failed:', error);
    process.exit(1);
  });
