#!/usr/bin/env node

/**
 * Test OCR with a real IMAGE file (not PDF)
 * This tests Google Vision API only
 */

import 'dotenv/config';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🖼️  Testing IMAGE OCR...\n');

async function testImageOCR() {
  try {
    const { ocrService } = await import('../src/services/ocrService.ts');

    const imagePath = path.join(__dirname, '../../data/sample-documents/multilingual/mixed.png');

    console.log(`📂 Loading: ${path.basename(imagePath)}`);
    const imageBuffer = await fs.readFile(imagePath);
    console.log(`   Size: ${(imageBuffer.length / 1024).toFixed(2)} KB\n`);

    console.log('⚡ Running OCR...');
    const result = await ocrService.extractTextFromDocument(imageBuffer);

    if (result.success) {
      console.log('✅ SUCCESS!\n');
      console.log(`Text: "${result.fullText.substring(0, 200)}..."`);
      console.log(`\nLanguage: ${result.language}`);
      console.log(`Confidence: ${(result.confidence * 100).toFixed(1)}%`);
      console.log(`Method: ${result.metadata.apiProvider}`);
      console.log(`Time: ${result.metadata.processingTime}ms`);
      return true;
    } else {
      console.log('❌ FAILED');
      return false;
    }

  } catch (error) {
    console.log(`❌ Error: ${error.message}`);
    console.error(error);
    return false;
  }
}

testImageOCR().then(success => {
  process.exit(success ? 0 : 1);
});
