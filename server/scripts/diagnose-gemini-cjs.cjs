/**
 * Direct test of Gemini API - CommonJS version
 */

require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const { GoogleGenerativeAI } = require('@google/generative-ai');

console.log('🔍 Diagnosing Gemini API...\n');

async function testGeminiAPI() {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.log('❌ GEMINI_API_KEY not found in environment');
      return false;
    }

    console.log(`✅ API Key found: ${apiKey.substring(0, 10)}...${apiKey.substring(apiKey.length - 4)}`);

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

    console.log('\n📤 Sending test prompt: "Say Hello from Gemini!"');
    const prompt = 'Say "Hello from Gemini!" and nothing else.';

    const result = await model.generateContent(prompt);
    const response = result.response.text();

    console.log(`📥 Response: "${response}"`);
    console.log(`📏 Response length: ${response.length} characters`);

    if (response && response.length > 0) {
      console.log('\n✅ Gemini API is working!\n');

      // Now test with a longer prompt like classification would use
      console.log('Testing with classification-like prompt...');
      const classPrompt = `Classify this text into a category: "KMRL Safety Report"`;
      const classResult = await model.generateContent(classPrompt);
      const classResponse = classResult.response.text();
      console.log(`Response: "${classResponse.substring(0, 100)}..."`);
      console.log(`Length: ${classResponse.length}`);

      return true;
    } else {
      console.log('\n❌ Gemini returned empty response');
      return false;
    }

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}`);
    if (error.response) {
      console.log('API Response:', error.response);
    }
    console.error(error);
    return false;
  }
}

testGeminiAPI().then(success => {
  process.exit(success ? 0 : 1);
}).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
