#!/usr/bin/env node

/**
 * OCR PDF Test - Focused PDF debugging
 */

import 'dotenv/config';
import { OCRService } from './src/services/ai/ocr.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testPDFOCR() {
  console.log('🔍 PDF OCR Diagnostic Test');
  console.log('============================');

  const ocrService = new OCRService();

  // Test with a small PDF first
  const testPDF = path.join(__dirname, '..', 'data', 'sample-documents', 'safety', 'DownloadPfdFile.pdf');

  if (fs.existsSync(testPDF)) {
    console.log(`Testing: ${testPDF}`);

    const fileBuffer = fs.readFileSync(testPDF);
    console.log(`File size: ${(fileBuffer.length/1024).toFixed(1)}KB`);

    try {
      console.log('🔄 Attempting OCR extraction...');

      const result = await ocrService.extractText(
        fileBuffer,
        'application/pdf',
        {
          maxFileSize: 10 * 1024 * 1024,
          languageHints: ['en', 'ml'],
          timeout: 60000
        }
      );

      console.log('📊 OCR Result:');
      console.log(`   Success: ${result.success}`);
      console.log(`   Text Length: ${result.text?.length || 0}`);
      console.log(`   Confidence: ${result.confidence}`);
      console.log(`   Language: ${result.language}`);
      console.log(`   Quality: ${result.quality}`);

      if (result.text && result.text.length > 0) {
        console.log(`   Preview: ${result.text.substring(0, 200)}...`);
      }

      if (result.issues && result.issues.length > 0) {
        console.log(`   Issues: ${result.issues.join(', ')}`);
      }

    } catch (error) {
      console.error('❌ OCR Failed:', error.message);
      console.error('   Stack:', error.stack);
    }
  } else {
    console.log('❌ Test PDF not found');
  }
}

testPDFOCR().catch(console.error);
