#!/usr/bin/env node

/**
 * REAL PDF/Image Test
 * Tests the COMPLETE pipeline: File → OCR → Classification → Entities → Priority
 */

import 'dotenv/config';
import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('📁 DataTrack - REAL FILE PROCESSING TEST');
console.log('==========================================\n');

// Check environment
const hasGemini = !!process.env.GEMINI_API_KEY;
const hasGoogle = !!process.env.GOOGLE_APPLICATION_CREDENTIALS;

console.log('📋 Environment Check:');
console.log(`   GEMINI_API_KEY: ${hasGemini ? '✅' : '❌'}`);
console.log(`   GOOGLE_APPLICATION_CREDENTIALS: ${hasGoogle ? '✅' : '❌'}\n`);

if (!hasGemini || !hasGoogle) {
  console.log('❌ Missing required API keys. Exiting...\n');
  process.exit(1);
}

// Test with a real PDF file
async function testRealPDFProcessing() {
  console.log('📄 Testing REAL PDF Processing...\n');

  try {
    // Load AI services
    const { ocrService } = await import('../src/services/ocrService.ts');
    const { classificationService } = await import('../src/services/classificationService.ts');
    const { entityExtractionService } = await import('../src/services/entityExtractionService.ts');
    const { priorityCalculationService } = await import('../src/services/priorityCalculationService.ts');

    // Find a real PDF file
    const testPdfPath = path.join(__dirname, '../../data/sample-documents/safety/TermsOfUse.pdf');

    console.log(`📂 Loading file: ${path.basename(testPdfPath)}`);

    let fileBuffer;
    try {
      fileBuffer = await fs.readFile(testPdfPath);
      console.log(`   ✅ File loaded: ${(fileBuffer.length / 1024).toFixed(2)} KB\n`);
    } catch (error) {
      console.log(`   ❌ Failed to read file: ${error.message}\n`);
      console.log('   Available test files:');
      try {
        const safetyDir = path.join(__dirname, '../../data/sample-documents/safety');
        const files = await fs.readdir(safetyDir);
        files.filter(f => f.endsWith('.pdf')).forEach(f => console.log(`      - ${f}`));
      } catch (e) {
        console.log('      Could not list files');
      }
      return false;
    }

    // STEP 1: OCR
    console.log('1️⃣ OCR Processing (extracting text from PDF)...');
    const ocrStart = Date.now();

    try {
      const ocrResult = await ocrService.extractTextFromDocument(fileBuffer);
      const ocrTime = Date.now() - ocrStart;

      if (!ocrResult.success) {
        console.log(`   ❌ OCR FAILED\n`);
        return false;
      }

      console.log(`   ✅ OCR SUCCESS!`);
      console.log(`   📝 Extracted ${ocrResult.fullText.length} characters`);
      console.log(`   🌐 Language: ${ocrResult.language}`);
      console.log(`   ⚡ Method: ${ocrResult.metadata.apiProvider}`);
      console.log(`   ⏱️  Time: ${ocrTime}ms`);
      console.log(`   Preview: "${ocrResult.fullText.substring(0, 150).replace(/\n/g, ' ')}..."\n`);

      const extractedText = ocrResult.fullText;

      // STEP 2: Classification
      console.log('2️⃣ Document Classification...');
      const classStart = Date.now();

      const classResult = await classificationService.classifyDocument(extractedText);
      const classTime = Date.now() - classStart;

      if (!classResult.success) {
        console.log(`   ❌ Classification FAILED\n`);
        return false;
      }

      console.log(`   ✅ Classification SUCCESS!`);
      console.log(`   📁 Category: ${classResult.category}`);
      console.log(`   📊 Confidence: ${(classResult.confidence * 100).toFixed(1)}%`);
      console.log(`   ⏱️  Time: ${classTime}ms\n`);

      // STEP 3: Entity Extraction
      console.log('3️⃣ Entity Extraction...');
      const entityStart = Date.now();

      const entityResult = await entityExtractionService.extractEntities(extractedText, classResult.category);
      const entityTime = Date.now() - entityStart;

      if (!entityResult.success) {
        console.log(`   ❌ Entity Extraction FAILED\n`);
        return false;
      }

      console.log(`   ✅ Entity Extraction SUCCESS!`);
      const entities = entityResult.entities;

      if (entities.dates?.length > 0) {
        console.log(`   📅 Dates: ${entities.dates.slice(0, 3).map(d => d.text || d).join(', ')}`);
      }
      if (entities.amounts?.length > 0) {
        console.log(`   💰 Amounts: ${entities.amounts.slice(0, 3).map(a => a.text || a).join(', ')}`);
      }
      if (entities.locations?.length > 0) {
        console.log(`   📍 Locations: ${entities.locations.slice(0, 3).map(l => l.text || l.location || l).join(', ')}`);
      }
      console.log(`   ⏱️  Time: ${entityTime}ms\n`);

      // STEP 4: Priority Calculation
      console.log('4️⃣ Priority Calculation...');
      const priorityStart = Date.now();

      const priorityResult = await priorityCalculationService.calculatePriority(
        classResult.category,
        entityResult.entities,
        extractedText
      );
      const priorityTime = Date.now() - priorityStart;

      if (!priorityResult.success) {
        console.log(`   ❌ Priority Calculation FAILED\n`);
        return false;
      }

      console.log(`   ✅ Priority Calculation SUCCESS!`);
      console.log(`   ⚡ Priority Score: ${priorityResult.priority}/10`);
      console.log(`   ⏱️  Time: ${priorityTime}ms\n`);

      // SUMMARY
      const totalTime = ocrTime + classTime + entityTime + priorityTime;

      console.log('═══════════════════════════════════════════');
      console.log('📊 COMPLETE PIPELINE TEST SUMMARY:\n');
      console.log(`   ✅ All steps completed successfully!`);
      console.log(`   📄 Input: PDF file (${(fileBuffer.length / 1024).toFixed(2)} KB)`);
      console.log(`   📝 Text extracted: ${extractedText.length} characters`);
      console.log(`   📁 Category: ${classResult.category}`);
      console.log(`   ⚡ Priority: ${priorityResult.priority}/10`);
      console.log(`   ⏱️  Total Time: ${totalTime}ms (${(totalTime / 1000).toFixed(2)}s)`);
      console.log('   Breakdown:');
      console.log(`      OCR: ${ocrTime}ms (${((ocrTime / totalTime) * 100).toFixed(1)}%)`);
      console.log(`      Classification: ${classTime}ms (${((classTime / totalTime) * 100).toFixed(1)}%)`);
      console.log(`      Entity Extraction: ${entityTime}ms (${((entityTime / totalTime) * 100).toFixed(1)}%)`);
      console.log(`      Priority: ${priorityTime}ms (${((priorityTime / totalTime) * 100).toFixed(1)}%)`);
      console.log('═══════════════════════════════════════════\n');

      return true;

    } catch (error) {
      console.log(`   ❌ OCR Error: ${error.message}`);
      console.error(error);
      return false;
    }

  } catch (error) {
    console.log(`❌ Service Loading Error: ${error.message}\n`);
    console.error(error);
    return false;
  }
}

// Run the test
async function main() {
  const success = await testRealPDFProcessing();

  if (success) {
    console.log('🎉 REAL FILE PROCESSING TEST PASSED!\n');
    console.log('✅ Your system can:');
    console.log('   • Extract text from actual PDF files');
    console.log('   • Classify documents using Gemini AI');
    console.log('   • Extract entities from real content');
    console.log('   • Calculate priority scores');
    console.log('   • Process complete end-to-end pipeline\n');
    process.exit(0);
  } else {
    console.log('❌ REAL FILE PROCESSING TEST FAILED!\n');
    console.log('⚠️  Issues found:');
    console.log('   • OCR service may have bugs (pdf-parse or Vision API)');
    console.log('   • Check error messages above for details');
    console.log('   • Your text-only services work, but file upload won\'t\n');
    process.exit(1);
  }
}

main().catch(error => {
  console.error('\n❌ Fatal Error:', error);
  process.exit(1);
});
