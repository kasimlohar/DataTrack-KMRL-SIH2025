/**
 * Real-World AI Services Test
 * Tests OCR, Classification, Entity Extraction, and Priority Calculation
 * with actual documents and live API calls
 */

import 'dotenv/config';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Test documents to process
const TEST_DOCUMENTS = [
  {
    name: 'Malayalam Safety Report',
    path: '../../data/sample-documents/multilingual/സിഗ്നൽ ഫാൾട്ട് റിപ്പോർട്ട് – എറണാകുളം സൗത്ത് സെക്ഷൻ.pdf',
    expectedCategory: 'SAFETY',
    expectedLanguage: 'ml',
  },
  {
    name: 'HR Document',
    path: '../../data/sample-documents/hr/90.pdf',
    expectedCategory: 'HR',
    expectedLanguage: 'en',
  },
  {
    name: 'Engineering/Safety Document',
    path: '../../data/sample-documents/safety/KMRL-DBR.pdf',
    expectedCategory: 'ENGINEERING',
    expectedLanguage: 'en',
  },
  {
    name: 'Government Order',
    path: '../../data/sample-documents/safety/govtorder1702202515_57_37.pdf',
    expectedCategory: 'REGULATORY',
    expectedLanguage: 'en',
  },
  {
    name: 'Terms of Use',
    path: '../../data/sample-documents/safety/TermsOfUse.pdf',
    expectedCategory: 'LEGAL',
    expectedLanguage: 'en',
  },
];

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function loadServices() {
  log('\n📦 Loading AI Services...', colors.cyan);

  try {
    const { ocrService } = await import('../src/services/ocrService.js');
    const { classificationService } = await import('../src/services/classificationService.js');
    const { entityExtractionService } = await import('../src/services/entityExtractionService.js');
    const { priorityCalculationService } = await import('../src/services/priorityCalculationService.js');

    log('✅ All services loaded successfully!', colors.green);

    return {
      ocrService,
      classificationService,
      entityExtractionService,
      priorityCalculationService,
    };
  } catch (error) {
    log(`❌ Error loading services: ${error.message}`, colors.red);
    throw error;
  }
}

async function testDocument(services, testDoc, index, total) {
  const { ocrService, classificationService, entityExtractionService, priorityCalculationService } = services;

  log(`\n${'='.repeat(80)}`, colors.bright);
  log(`📄 Test ${index + 1}/${total}: ${testDoc.name}`, colors.bright);
  log('='.repeat(80), colors.bright);

  const results = {
    name: testDoc.name,
    success: false,
    ocr: null,
    classification: null,
    entities: null,
    priority: null,
    timings: {},
    errors: [],
  };

  try {
    // Load document
    const filePath = join(__dirname, testDoc.path);
    log(`\n📂 Loading: ${testDoc.path}`, colors.blue);

    let fileBuffer;
    try {
      fileBuffer = readFileSync(filePath);
      log(`   Size: ${formatBytes(fileBuffer.length)}`, colors.blue);
    } catch (error) {
      log(`❌ Failed to read file: ${error.message}`, colors.red);
      results.errors.push({ step: 'file_load', error: error.message });
      return results;
    }

    // Step 1: OCR
    log('\n1️⃣ OCR Processing...', colors.yellow);
    const ocrStart = Date.now();

    try {
      const ocrResult = await ocrService.extractTextFromDocument(fileBuffer);
      results.timings.ocr = Date.now() - ocrStart;
      results.ocr = ocrResult;

      if (ocrResult.success) {
        log(`   ✅ Success! Extracted ${ocrResult.fullText.length} characters`, colors.green);
        log(`   📝 Language: ${ocrResult.language}`, colors.cyan);
        log(`   🎯 Confidence: ${(ocrResult.confidence * 100).toFixed(1)}%`, colors.cyan);
        log(`   ⚡ Method: ${ocrResult.metadata.apiProvider}`, colors.cyan);
        log(`   ⏱️  Time: ${results.timings.ocr}ms`, colors.cyan);

        // Show preview
        const preview = ocrResult.fullText.substring(0, 200).replace(/\n/g, ' ');
        log(`   Preview: "${preview}..."`, colors.blue);
      } else {
        log(`   ❌ OCR failed`, colors.red);
        results.errors.push({ step: 'ocr', error: 'OCR returned success: false' });
        return results;
      }
    } catch (error) {
      log(`   ❌ OCR Error: ${error.message}`, colors.red);
      results.errors.push({ step: 'ocr', error: error.message });
      results.timings.ocr = Date.now() - ocrStart;
      return results;
    }

    const extractedText = results.ocr.fullText;

    // Step 2: Classification
    log('\n2️⃣ Document Classification...', colors.yellow);
    const classStart = Date.now();

    try {
      const classResult = await classificationService.classifyDocument(extractedText);
      results.timings.classification = Date.now() - classStart;
      results.classification = classResult;

      if (classResult.success) {
        log(`   ✅ Category: ${classResult.category}`, colors.green);
        log(`   📊 Subcategory: ${classResult.subcategory || 'N/A'}`, colors.cyan);
        log(`   🎯 Confidence: ${(classResult.confidence * 100).toFixed(1)}%`, colors.cyan);
        log(`   💭 Reasoning: ${classResult.reasoning}`, colors.blue);
        log(`   ⏱️  Time: ${results.timings.classification}ms`, colors.cyan);

        // Check if matches expected
        if (testDoc.expectedCategory && classResult.category === testDoc.expectedCategory) {
          log(`   ✨ Matches expected category!`, colors.green);
        } else if (testDoc.expectedCategory) {
          log(`   ⚠️  Expected: ${testDoc.expectedCategory}, Got: ${classResult.category}`, colors.yellow);
        }
      } else {
        log(`   ❌ Classification failed`, colors.red);
        results.errors.push({ step: 'classification', error: 'Classification returned success: false' });
      }
    } catch (error) {
      log(`   ❌ Classification Error: ${error.message}`, colors.red);
      results.errors.push({ step: 'classification', error: error.message });
      results.timings.classification = Date.now() - classStart;
    }

    // Step 3: Entity Extraction
    log('\n3️⃣ Entity Extraction...', colors.yellow);
    const entityStart = Date.now();

    try {
      const category = results.classification?.category || 'GENERAL';
      const entityResult = await entityExtractionService.extractEntities(extractedText, category);
      results.timings.entities = Date.now() - entityStart;
      results.entities = entityResult;

      if (entityResult.success) {
        log(`   ✅ Entities extracted successfully`, colors.green);

        if (entityResult.entities.dates?.length > 0) {
          log(`   📅 Dates: ${entityResult.entities.dates.join(', ')}`, colors.cyan);
        }
        if (entityResult.entities.amounts?.length > 0) {
          log(`   💰 Amounts: ${entityResult.entities.amounts.join(', ')}`, colors.cyan);
        }
        if (entityResult.entities.locations?.length > 0) {
          log(`   📍 Locations: ${entityResult.entities.locations.slice(0, 3).join(', ')}${entityResult.entities.locations.length > 3 ? '...' : ''}`, colors.cyan);
        }
        if (entityResult.entities.persons?.length > 0) {
          log(`   👤 Persons: ${entityResult.entities.persons.slice(0, 3).join(', ')}${entityResult.entities.persons.length > 3 ? '...' : ''}`, colors.cyan);
        }
        if (entityResult.entities.references?.length > 0) {
          log(`   🔗 References: ${entityResult.entities.references.slice(0, 3).join(', ')}${entityResult.entities.references.length > 3 ? '...' : ''}`, colors.cyan);
        }

        log(`   ⏱️  Time: ${results.timings.entities}ms`, colors.cyan);
      } else {
        log(`   ❌ Entity extraction failed`, colors.red);
        results.errors.push({ step: 'entities', error: 'Entity extraction returned success: false' });
      }
    } catch (error) {
      log(`   ❌ Entity Extraction Error: ${error.message}`, colors.red);
      results.errors.push({ step: 'entities', error: error.message });
      results.timings.entities = Date.now() - entityStart;
    }

    // Step 4: Priority Calculation
    log('\n4️⃣ Priority Calculation...', colors.yellow);
    const priorityStart = Date.now();

    try {
      const priorityInput = {
        category: results.classification?.category || 'GENERAL',
        extractedText,
        entities: results.entities?.entities || {},
        metadata: {
          fileSize: fileBuffer.length,
          language: results.ocr?.language || 'en',
        },
      };

      const priorityResult = await priorityCalculationService.calculatePriority(priorityInput);
      results.timings.priority = Date.now() - priorityStart;
      results.priority = priorityResult;

      if (priorityResult.success) {
        const priorityColor = priorityResult.priority >= 8 ? colors.red :
          priorityResult.priority >= 6 ? colors.yellow :
            colors.green;

        log(`   ✅ Priority Score: ${priorityResult.priority}/10`, priorityColor);
        log(`   📊 Breakdown:`, colors.cyan);
        log(`      Base Score: ${priorityResult.breakdown.baseScore}`, colors.blue);
        log(`      Category Weight: ${priorityResult.breakdown.categoryWeight}`, colors.blue);
        log(`      Urgency: ${priorityResult.breakdown.urgencyBoost}`, colors.blue);
        log(`      Deadline: ${priorityResult.breakdown.deadlineProximity}`, colors.blue);
        log(`      Financial: ${priorityResult.breakdown.financialImpact}`, colors.blue);
        log(`   💭 Reasoning: ${priorityResult.reasoning}`, colors.blue);
        log(`   ⏱️  Time: ${results.timings.priority}ms`, colors.cyan);
      } else {
        log(`   ❌ Priority calculation failed`, colors.red);
        results.errors.push({ step: 'priority', error: 'Priority calculation returned success: false' });
      }
    } catch (error) {
      log(`   ❌ Priority Calculation Error: ${error.message}`, colors.red);
      results.errors.push({ step: 'priority', error: error.message });
      results.timings.priority = Date.now() - priorityStart;
    }

    // Success if at least OCR worked
    results.success = results.ocr?.success || false;

    // Summary
    const totalTime = Object.values(results.timings).reduce((a, b) => a + b, 0);
    log(`\n📊 Test Summary:`, colors.bright);
    log(`   Total Processing Time: ${totalTime}ms`, colors.cyan);
    log(`   Success Rate: ${results.errors.length === 0 ? '100%' : `${((4 - results.errors.length) / 4 * 100).toFixed(0)}%`}`,
      results.errors.length === 0 ? colors.green : colors.yellow);

    if (results.errors.length > 0) {
      log(`   ⚠️  Errors: ${results.errors.length}`, colors.yellow);
    }

  } catch (error) {
    log(`\n❌ Unexpected Error: ${error.message}`, colors.red);
    console.error(error);
    results.errors.push({ step: 'unknown', error: error.message });
  }

  return results;
}

async function runTests() {
  console.clear();
  log('╔════════════════════════════════════════════════════════════════════════════╗', colors.bright);
  log('║          DataTrack AI Services - Real-World Testing Suite                 ║', colors.bright);
  log('║                    Smart India Hackathon 2025                              ║', colors.bright);
  log('╚════════════════════════════════════════════════════════════════════════════╝', colors.bright);

  // Check environment
  log('\n🔍 Environment Check:', colors.cyan);
  const hasGemini = !!process.env.GEMINI_API_KEY;
  const hasGoogleCreds = !!process.env.GOOGLE_APPLICATION_CREDENTIALS;
  const hasSupabase = !!process.env.SUPABASE_URL;

  log(`   ${hasGemini ? '✅' : '❌'} GEMINI_API_KEY: ${hasGemini ? 'Set' : 'Missing'}`,
    hasGemini ? colors.green : colors.red);
  log(`   ${hasGoogleCreds ? '✅' : '❌'} GOOGLE_APPLICATION_CREDENTIALS: ${hasGoogleCreds ? 'Set' : 'Missing'}`,
    hasGoogleCreds ? colors.green : colors.red);
  log(`   ${hasSupabase ? '✅' : '❌'} SUPABASE_URL: ${hasSupabase ? 'Set' : 'Missing'}`,
    hasSupabase ? colors.green : colors.red);

  if (!hasGemini || !hasGoogleCreds) {
    log('\n⚠️  Warning: Some API keys are missing. Tests may fail.', colors.yellow);
    log('   Make sure .env file has GEMINI_API_KEY and GOOGLE_APPLICATION_CREDENTIALS', colors.yellow);
  }

  // Load services
  const services = await loadServices();

  // Run tests
  log(`\n🧪 Running ${TEST_DOCUMENTS.length} document tests...`, colors.cyan);

  const allResults = [];

  for (let i = 0; i < TEST_DOCUMENTS.length; i++) {
    const result = await testDocument(services, TEST_DOCUMENTS[i], i, TEST_DOCUMENTS.length);
    allResults.push(result);
  }

  // Final Report
  log('\n\n╔════════════════════════════════════════════════════════════════════════════╗', colors.bright);
  log('║                         FINAL TEST REPORT                                  ║', colors.bright);
  log('╚════════════════════════════════════════════════════════════════════════════╝', colors.bright);

  const successful = allResults.filter(r => r.success).length;
  const failed = allResults.length - successful;

  log(`\n📊 Overall Statistics:`, colors.bright);
  log(`   Total Tests: ${allResults.length}`, colors.cyan);
  log(`   Successful: ${successful}`, colors.green);
  log(`   Failed: ${failed}`, failed > 0 ? colors.red : colors.green);
  log(`   Success Rate: ${((successful / allResults.length) * 100).toFixed(1)}%`,
    successful === allResults.length ? colors.green : colors.yellow);

  // Timing statistics
  const avgTimings = {
    ocr: 0,
    classification: 0,
    entities: 0,
    priority: 0,
  };

  let validResults = 0;
  allResults.forEach(r => {
    if (r.timings.ocr) {
      avgTimings.ocr += r.timings.ocr;
      validResults++;
    }
    if (r.timings.classification) avgTimings.classification += r.timings.classification;
    if (r.timings.entities) avgTimings.entities += r.timings.entities;
    if (r.timings.priority) avgTimings.priority += r.timings.priority;
  });

  if (validResults > 0) {
    log(`\n⏱️  Average Processing Times:`, colors.bright);
    log(`   OCR: ${(avgTimings.ocr / validResults).toFixed(0)}ms`, colors.cyan);
    log(`   Classification: ${(avgTimings.classification / validResults).toFixed(0)}ms`, colors.cyan);
    log(`   Entity Extraction: ${(avgTimings.entities / validResults).toFixed(0)}ms`, colors.cyan);
    log(`   Priority Calculation: ${(avgTimings.priority / validResults).toFixed(0)}ms`, colors.cyan);

    const totalAvg = Object.values(avgTimings).reduce((a, b) => a + b, 0) / validResults;
    log(`   Total Pipeline: ${totalAvg.toFixed(0)}ms`, colors.green);
  }

  // Language detection stats
  const languages = allResults
    .filter(r => r.ocr?.language)
    .reduce((acc, r) => {
      acc[r.ocr.language] = (acc[r.ocr.language] || 0) + 1;
      return acc;
    }, {});

  if (Object.keys(languages).length > 0) {
    log(`\n🌐 Language Distribution:`, colors.bright);
    Object.entries(languages).forEach(([lang, count]) => {
      log(`   ${lang}: ${count} document(s)`, colors.cyan);
    });
  }

  // Category distribution
  const categories = allResults
    .filter(r => r.classification?.category)
    .reduce((acc, r) => {
      acc[r.classification.category] = (acc[r.classification.category] || 0) + 1;
      return acc;
    }, {});

  if (Object.keys(categories).length > 0) {
    log(`\n📂 Category Distribution:`, colors.bright);
    Object.entries(categories).forEach(([cat, count]) => {
      log(`   ${cat}: ${count} document(s)`, colors.cyan);
    });
  }

  // Errors summary
  const errorsByStep = {};
  allResults.forEach(r => {
    r.errors.forEach(e => {
      errorsByStep[e.step] = (errorsByStep[e.step] || 0) + 1;
    });
  });

  if (Object.keys(errorsByStep).length > 0) {
    log(`\n⚠️  Errors by Step:`, colors.yellow);
    Object.entries(errorsByStep).forEach(([step, count]) => {
      log(`   ${step}: ${count} error(s)`, colors.red);
    });
  }

  log(`\n✨ Test suite completed!`, colors.green);
  log(`📄 Test results have been logged above.`, colors.cyan);

  // Return summary for programmatic use
  return {
    total: allResults.length,
    successful,
    failed,
    successRate: (successful / allResults.length) * 100,
    avgTimings: Object.fromEntries(
      Object.entries(avgTimings).map(([k, v]) => [k, validResults > 0 ? v / validResults : 0])
    ),
    languages,
    categories,
    errors: errorsByStep,
    details: allResults,
  };
}

// Run tests
runTests()
  .then((summary) => {
    process.exit(summary.failed > 0 ? 1 : 0);
  })
  .catch((error) => {
    console.error('\n❌ Fatal Error:', error);
    process.exit(1);
  });
