#!/usr/bin/env node

/**
 * Real AI Services Test - Simple & Working
 * Tests with actual documents and real API calls
 */

import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('🔥 DataTrack AI Services - Real World Test');
console.log('==========================================\n');

// Check environment
const hasGemini = !!process.env.GEMINI_API_KEY;
const hasGoogle = !!process.env.GOOGLE_APPLICATION_CREDENTIALS;

console.log('📋 Environment Check:');
console.log(`   GEMINI_API_KEY: ${hasGemini ? '✅' : '❌'}`);
console.log(`   GOOGLE_APPLICATION_CREDENTIALS: ${hasGoogle ? '✅' : '❌'}\n`);

if (!hasGemini) {
  console.log('⚠️  GEMINI_API_KEY not found - classification will fail\n');
}

// Test with simple text classification first
async function testClassificationService() {
  console.log('📊 Testing Classification Service...\n');

  try {
    const { classificationService } = await import('../src/services/classificationService.ts');

    const testText = `
    KMRL Safety Report
    Date: 24/11/2024
    Station: Aluva Metro Station

    Emergency maintenance required on platform elevator.
    Immediate repair needed for passenger safety.
    Priority: Critical
    Amount: Rs. 50,000
    `;

    console.log('Test Document: KMRL Safety Report');
    console.log('Processing...\n');

    const result = await classificationService.classifyDocument(testText);

    if (result.success) {
      console.log('✅ Classification SUCCESS!');
      console.log(`   Category: ${result.category}`);
      console.log(`   Subcategory: ${result.subcategory || 'N/A'}`);
      console.log(`   Confidence: ${(result.confidence * 100).toFixed(1)}%`);
      console.log(`   Reasoning: ${result.reasoning}\n`);
      return true;
    } else {
      console.log('❌ Classification failed\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}\n`);
    return false;
  }
}

// Test entity extraction
async function testEntityExtractionService() {
  console.log('🔍 Testing Entity Extraction Service...\n');

  try {
    const { entityExtractionService } = await import('../src/services/entityExtractionService.ts');

    const testText = `
    KMRL Maintenance Report
    Date: 24/11/2024, Deadline: 30/11/2024
    Station: Edappally Metro Station
    Engineer: Rajesh Kumar
    Amount: Rs. 2,50,000
    Reference: JOB-2024-001, Ticket#12345

    Urgent track maintenance required between Aluva and Muttom stations.
    Contact: safety@kochimetro.org
    `;

    console.log('Test Document: KMRL Maintenance Report');
    console.log('Processing...\n');

    const result = await entityExtractionService.extractEntities(testText, 'MAINTENANCE');

    if (result.success) {
      console.log('✅ Entity Extraction SUCCESS!');
      const entities = result.entities;

      if (entities.dates?.length > 0) {
        console.log(`   Dates: ${entities.dates.join(', ')}`);
      }
      if (entities.amounts?.length > 0) {
        console.log(`   Amounts: ${entities.amounts.join(', ')}`);
      }
      if (entities.locations?.length > 0) {
        console.log(`   Locations: ${entities.locations.slice(0, 3).join(', ')}`);
      }
      if (entities.persons?.length > 0) {
        console.log(`   Persons: ${entities.persons.join(', ')}`);
      }
      if (entities.references?.length > 0) {
        console.log(`   References: ${entities.references.join(', ')}`);
      }
      console.log('');
      return true;
    } else {
      console.log('❌ Entity extraction failed\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}\n`);
    return false;
  }
}

// Test priority calculation
async function testPriorityCalculationService() {
  console.log('⚡ Testing Priority Calculation Service...\n');

  try {
    const { priorityCalculationService } = await import('../src/services/priorityCalculationService.ts');

    const category = 'SAFETY';
    const extractedText = 'URGENT: Safety hazard at Edappally station. Immediate action required. Critical priority. Deadline: tomorrow.';
    const entities = {
      dates: [],
      amounts: [],
      locations: [],
      persons: [],
      referenceNumbers: [],
      departments: [],
      urgencyKeywords: ['urgent', 'immediate', 'critical']
    };

    console.log('Test: Safety Document with Urgent Keywords');
    console.log('Processing...\n');

    const result = await priorityCalculationService.calculatePriority(category, entities, extractedText);

    if (result.success) {
      console.log('✅ Priority Calculation SUCCESS!');
      console.log(`   Priority Score: ${result.priority}/10`);
      if (result.factors) {
        console.log(`   Factors:`);
        console.log(`      Urgency Keywords: ${result.factors.urgency?.keywords?.length || 0}`);
        console.log(`      Safety Related: ${result.factors.isSafety ? 'Yes' : 'No'}`);
      }
      console.log(`   Reasoning: ${result.reasoning}\n`);
      return true;
    } else {
      console.log('❌ Priority calculation failed\n');
      return false;
    }
  } catch (error) {
    console.log(`❌ Error: ${error.message}\n`);
    return false;
  }
}

// Run all tests
async function runAllTests() {
  const results = {
    classification: false,
    entityExtraction: false,
    priority: false
  };

  results.classification = await testClassificationService();
  results.entityExtraction = await testEntityExtractionService();
  results.priority = await testPriorityCalculationService();

  // Summary
  console.log('═══════════════════════════════════════════\n');
  console.log('📊 TEST SUMMARY:\n');

  const passed = Object.values(results).filter(r => r).length;
  const total = Object.keys(results).length;

  console.log(`   Classification:      ${results.classification ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Entity Extraction:   ${results.entityExtraction ? '✅ PASS' : '❌ FAIL'}`);
  console.log(`   Priority Calculation: ${results.priority ? '✅ PASS' : '❌ FAIL'}`);
  console.log('');
  console.log(`   Overall: ${passed}/${total} tests passed (${((passed / total) * 100).toFixed(0)}%)\n`);

  if (passed === total) {
    console.log('🎉 All AI services working perfectly!\n');
    process.exit(0);
  } else {
    console.log('⚠️  Some services need attention\n');
    process.exit(1);
  }
}

runAllTests().catch(error => {
  console.error('\n❌ Fatal Error:', error);
  process.exit(1);
});
