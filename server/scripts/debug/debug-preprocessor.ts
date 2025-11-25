#!/usr/bin/env tsx

/**
 * QUICK SMART PREPROCESSOR DEBUG TEST
 * ==================================
 *
 * Debug test to see what your smart preprocessor is actually returning
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment
config();

console.log('🔍 SMART PREPROCESSOR DEBUG TEST');
console.log('=================================');

async function debugTest() {
  try {
    // Import your smart preprocessor
    const { smartDocumentPreprocessor } = await import('./src/services/ai/smart-preprocessor.js');

    console.log('✅ Smart preprocessor loaded');
    console.log('📋 Available methods:', Object.getOwnPropertyNames(smartDocumentPreprocessor));
    console.log('📋 Available props:', Object.keys(smartDocumentPreprocessor));

    // Check if it has the processDocument method
    console.log('📋 processDocument method exists:', typeof smartDocumentPreprocessor.processDocument);

    // Find a small test file
    const testFile = path.join(__dirname, '..', 'data', 'sample-documents', 'safety', 'DownloadPfdFile.pdf');

    const fileBuffer = await fs.readFile(testFile);
    console.log(`📄 Test file size: ${(fileBuffer.length / 1024).toFixed(1)} KB`);

    // Test the method
    console.log('🔬 Testing processDocument method...');
    const result = await smartDocumentPreprocessor.processDocument(fileBuffer, {
      filename: 'DownloadPfdFile.pdf',
      mimeType: 'application/pdf'
    });

    console.log('📊 Raw result:', result);
    console.log('📊 Result type:', typeof result);
    console.log('📊 Result keys:', result ? Object.keys(result) : 'null/undefined');

    if (result) {
      console.log('📊 Processing method:', result.processingMethod);
      console.log('📊 Processing time:', result.processingTime);
      console.log('📊 Confidence:', result.confidence);
      console.log('📊 Text length:', result.extractedText?.length);
      console.log('📊 Text preview:', result.extractedText?.substring(0, 100));
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('❌ Stack:', error.stack);
  }
}

debugTest();