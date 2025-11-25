#!/usr/bin/env node

/**
 * Direct test of Gemini API to diagnose empty response issue
 */

import { GoogleGenerativeAI } from '@google/generative-ai';
import { config } from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables
config({ path: path.join(__dirname, '../.env') });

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
    const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });

    console.log('\n📤 Sending test prompt...');
    const prompt = 'Say "Hello from Gemini!" and nothing else.';

    const result = await model.generateContent(prompt);
    const response = result.response.text();

    console.log(`📥 Response: "${response}"`);
    console.log(`📏 Response length: ${response.length} characters`);

    if (response && response.length > 0) {
      console.log('\n✅ Gemini API is working!');
      return true;
    } else {
      console.log('\n❌ Gemini returned empty response');
      return false;
    }

  } catch (error) {
    console.log(`\n❌ Error: ${error.message}`);
    console.error(error);
    return false;
  }
}

testGeminiAPI().then(success => {
  process.exit(success ? 0 : 1);
});
