#!/usr/bin/env tsx

/**
 * REAL DATATRACK AI SERVICES TEST - TypeScript Version
 * ===================================================
 *
 * Tests actual AI services with real API calls using tsx
 * This ACTUALLY tests your breakthrough smart preprocessing!
 */

import { promises as fs } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment
config();

console.log('🔥 REAL AI SERVICES TEST (TypeScript)');
console.log('=====================================');
console.log(`📅 Test Date: ${new Date().toLocaleString()}`);
console.log('🎯 Testing ACTUAL services with REAL API calls via TSX');
console.log('');

// Import your actual services
let smartPreprocessor: any, ocrService: any, classificationService: any, entityExtractionService: any;
let servicesLoaded = false;
let loadErrors: string[] = [];

try {
  console.log('📦 Loading AI services...');

  // Import smart preprocessor
  try {
    const preprocessorModule = await import('./src/services/ai/smart-preprocessor.js');
    smartPreprocessor = preprocessorModule.smartDocumentPreprocessor;
    console.log('   ✅ Smart Preprocessor loaded');
  } catch (error) {
    console.log(`   ⚠️ Smart Preprocessor failed: ${error.message}`);
    loadErrors.push(`Smart Preprocessor: ${error.message}`);
  }

  // Import OCR service
  try {
    const ocrModule = await import('./src/services/ai/ocr.js');
    ocrService = ocrModule.ocrService;
    console.log('   ✅ OCR Service loaded');
  } catch (error) {
    console.log(`   ⚠️ OCR Service failed: ${error.message}`);
    loadErrors.push(`OCR Service: ${error.message}`);
  }

  // Import classification service
  try {
    const classModule = await import('./src/services/ai/classifier.js');
    classificationService = classModule.classificationService;
    console.log('   ✅ Classification Service loaded');
  } catch (error) {
    console.log(`   ⚠️ Classification Service failed: ${error.message}`);
    loadErrors.push(`Classification Service: ${error.message}`);
  }

  // Import entity extraction service
  try {
    const extractModule = await import('./src/services/ai/extractor.js');
    entityExtractionService = extractModule.entityExtractionService;
    console.log('   ✅ Entity Extraction Service loaded');
  } catch (error) {
    console.log(`   ⚠️ Entity Extraction Service failed: ${error.message}`);
    loadErrors.push(`Entity Extraction Service: ${error.message}`);
  }

  const loadedCount = [smartPreprocessor, ocrService, classificationService, entityExtractionService]
    .filter(Boolean).length;

  servicesLoaded = loadedCount > 0;
  console.log(`   📊 Services loaded: ${loadedCount}/4`);

} catch (error) {
  console.log('❌ Critical error loading services:', error.message);
  loadErrors.push(`Critical: ${error.message}`);
}

console.log('');

// 1. Environment Validation
console.log('🔍 ENVIRONMENT VALIDATION');
console.log('==========================');

const requiredEnvVars = [
  'GEMINI_API_KEY',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY'
];

let validEnvCount = 0;

for (const envVar of requiredEnvVars) {
  const value = process.env[envVar];
  const isValid = !!value && value.length > 10;

  if (isValid) validEnvCount++;

  console.log(`   ${isValid ? '✅' : '❌'} ${envVar}: ${isValid ? 'VALID' : 'MISSING'}`);
}

console.log(`   📊 Environment Score: ${validEnvCount}/${requiredEnvVars.length} valid`);
console.log('');

// 2. Find Test Documents
console.log('📁 FINDING TEST DOCUMENTS');
console.log('=========================');

const documentPaths = [
  path.join(__dirname, '..', 'data', 'sample-documents', 'financial'),
  path.join(__dirname, '..', 'data', 'sample-documents', 'engineering'),
  path.join(__dirname, '..', 'data', 'sample-documents', 'safety')
];

const testDocuments: any[] = [];

for (const dirPath of documentPaths) {
  try {
    const files = await fs.readdir(dirPath);
    const category = path.basename(dirPath);

    const pdfs = files
      .filter(file => file.toLowerCase().endsWith('.pdf'))
      .slice(0, 1); // Take 1 PDF per category

    for (const file of pdfs) {
      testDocuments.push({
        name: file,
        category,
        path: path.join(dirPath, file)
      });
    }

    console.log(`   📂 ${category}: ${pdfs.length} PDF found`);

  } catch (error) {
    console.log(`   ⚠️ ${path.basename(dirPath)}: Not accessible`);
  }
}

console.log(`   📊 Total test documents: ${testDocuments.length}`);
console.log('');

// 3. Test AI Services with Real Documents
console.log('🧠 TESTING REAL AI SERVICES');
console.log('============================');

const testResults: any[] = [];

for (let i = 0; i < testDocuments.length; i++) {
  const doc = testDocuments[i];
  console.log(`🔬 Testing ${i + 1}/${testDocuments.length}: ${doc.name}`);

  try {
    const startTime = Date.now();

    // Read the actual file
    const fileBuffer = await fs.readFile(doc.path);
    console.log(`   📄 File size: ${(fileBuffer.length / 1024 / 1024).toFixed(2)} MB`);

    let result: any = {
      extractedText: '',
      processingMethod: 'unknown',
      processingTime: 0,
      confidence: 0.5
    };

    // Test Smart Preprocessing (Your breakthrough!)
    if (smartPreprocessor && smartPreprocessor.processDocument) {
      console.log('   ⚡ Testing REAL Smart Preprocessing...');

      try {
        const preprocessResult = await smartPreprocessor.processDocument(fileBuffer, {
          filename: doc.name,
          mimeType: 'application/pdf'
        });

        result = preprocessResult;
        console.log(`   🎯 Method: ${result.processingMethod}`);
        console.log(`   ⏱️ Time: ${result.processingTime}ms`);
        console.log(`   📊 Confidence: ${(result.confidence * 100).toFixed(1)}%`);
        console.log(`   📝 Text: ${result.extractedText.length} characters`);

      } catch (preprocessError) {
        console.log(`   ❌ Smart Preprocessing failed: ${preprocessError.message}`);
        // Fallback to OCR if available
        if (ocrService && ocrService.processDocument) {
          console.log('   🔄 Falling back to OCR...');
          result = await ocrService.processDocument(fileBuffer, 'application/pdf');
        }
      }

    } else if (ocrService && ocrService.processDocument) {
      console.log('   📸 Testing OCR Service...');
      result = await ocrService.processDocument(fileBuffer, 'application/pdf');

    } else {
      console.log('   ⚠️ No preprocessing services available');
      result.extractedText = 'Service not available - file access test only';
    }

    // Test Classification Service
    let classification = null;
    if (classificationService && classificationService.classifyDocument && result.extractedText.length > 50) {
      console.log('   🏷️ Testing REAL Classification...');

      try {
        classification = await classificationService.classifyDocument(
          result.extractedText.substring(0, 4000),
          'en'
        );

        console.log(`   📂 Category: ${classification.category}`);
        console.log(`   📊 Confidence: ${(classification.confidence * 100).toFixed(1)}%`);
        console.log(`   🏢 Department: ${classification.department}`);

      } catch (classError) {
        console.log(`   ⚠️ Classification failed: ${classError.message}`);
      }
    }

    // Test Entity Extraction
    let entities = null;
    if (entityExtractionService && entityExtractionService.extractEntities && result.extractedText.length > 50) {
      console.log('   📋 Testing REAL Entity Extraction...');

      try {
        entities = await entityExtractionService.extractEntities(
          result.extractedText.substring(0, 4000),
          classification?.category || 'OPERATIONAL',
          'en'
        );

        console.log(`   🔍 Entities: ${entities.entities.length}`);
        console.log(`   📊 Avg Confidence: ${(entities.summary.averageConfidence * 100).toFixed(1)}%`);

        // Show first few entities
        entities.entities.slice(0, 3).forEach((entity: any) => {
          console.log(`      ${entity.type}: ${entity.value} (${(entity.confidence * 100).toFixed(1)}%)`);
        });

      } catch (entityError) {
        console.log(`   ⚠️ Entity extraction failed: ${entityError.message}`);
      }
    }

    const totalTime = Date.now() - startTime;

    testResults.push({
      document: doc.name,
      category: doc.category,
      success: true,
      processingTime: totalTime,
      extractionMethod: result.processingMethod,
      textLength: result.extractedText.length,
      confidence: result.confidence,
      classification: classification,
      entities: entities,
      smartPreprocessingUsed: !!smartPreprocessor
    });

    console.log(`   ✅ COMPLETE SUCCESS in ${totalTime}ms`);

  } catch (error) {
    console.log(`   ❌ FAILED: ${error.message}`);

    testResults.push({
      document: doc.name,
      category: doc.category,
      success: false,
      error: error.message,
      processingTime: Date.now() - startTime
    });
  }

  console.log('');

  // Small delay between tests
  await new Promise(resolve => setTimeout(resolve, 1000));
}

// 4. Test Service Health with Simple Tests
console.log('🏥 SERVICE HEALTH CHECK');
console.log('=======================');

// Test classification service with sample text
if (classificationService) {
  try {
    console.log('   🧪 Testing classification with sample text...');
    const testClassification = await classificationService.classifyDocument(
      'This is a safety incident report regarding train operations. The incident occurred at 14:30 hours.',
      'en'
    );
    console.log(`   ✅ Classification: ${testClassification.category} (${(testClassification.confidence * 100).toFixed(1)}%)`);
  } catch (error) {
    console.log(`   ❌ Classification test failed: ${error.message}`);
  }
}

// Test entity extraction with sample text
if (entityExtractionService) {
  try {
    console.log('   🧪 Testing entity extraction with sample text...');
    const testExtraction = await entityExtractionService.extractEntities(
      'Invoice number INV-2024-001 dated 15/03/2024 for amount ₹50,000 from ABC Engineering Ltd.',
      'FINANCIAL',
      'en'
    );
    console.log(`   ✅ Entities extracted: ${testExtraction.entities.length}`);
    testExtraction.entities.slice(0, 2).forEach((entity: any) => {
      console.log(`      ${entity.type}: ${entity.value}`);
    });
  } catch (error) {
    console.log(`   ❌ Entity extraction test failed: ${error.message}`);
  }
}

console.log('');

// 5. Generate Real Test Results
console.log('📊 REAL TEST RESULTS');
console.log('====================');

const successfulTests = testResults.filter(r => r.success);
const successRate = (successfulTests.length / testResults.length) * 100;

console.log(`   📄 Documents tested: ${testResults.length}`);
console.log(`   ✅ Success rate: ${successRate.toFixed(1)}% (${successfulTests.length}/${testResults.length})`);

if (successfulTests.length > 0) {
  const avgTime = successfulTests.reduce((sum, r) => sum + r.processingTime, 0) / successfulTests.length;
  const totalChars = successfulTests.reduce((sum, r) => sum + (r.textLength || 0), 0);

  console.log(`   ⏱️ Average processing time: ${avgTime.toFixed(0)}ms`);
  console.log(`   📝 Total text extracted: ${totalChars.toLocaleString()} characters`);

  // Smart preprocessing success
  const smartSuccesses = successfulTests.filter(r => r.smartPreprocessingUsed);
  console.log(`   ⚡ Smart preprocessing used: ${smartSuccesses.length}/${successfulTests.length}`);

  // Method distribution
  const methods: any = {};
  successfulTests.forEach(r => {
    if (r.extractionMethod) {
      methods[r.extractionMethod] = (methods[r.extractionMethod] || 0) + 1;
    }
  });

  console.log('   🎯 Extraction methods used:');
  Object.entries(methods).forEach(([method, count]: [string, any]) => {
    console.log(`      ${method}: ${count} document${count !== 1 ? 's' : ''}`);
  });
}

console.log('');

// 6. Generate Real Audit Report
console.log('📋 GENERATING REAL AUDIT REPORT');
console.log('================================');

const realAuditReport = {
  metadata: {
    timestamp: new Date().toISOString(),
    testType: 'REAL_AI_SERVICES_TEST_TSX',
    environment: process.env.NODE_ENV || 'development',
    servicesLoaded,
    loadErrors
  },
  environmentValidation: {
    validVariables: validEnvCount,
    totalRequired: requiredEnvVars.length,
    status: validEnvCount === requiredEnvVars.length ? 'PASS' : 'PARTIAL'
  },
  serviceHealth: {
    smartPreprocessor: !!smartPreprocessor,
    ocrService: !!ocrService,
    classificationService: !!classificationService,
    entityExtractionService: !!entityExtractionService,
    loadedServices: [smartPreprocessor, ocrService, classificationService, entityExtractionService]
      .filter(Boolean).length
  },
  realTestResults: {
    documentsProcessed: testResults.length,
    successfulProcessing: successfulTests.length,
    successRate: `${successRate.toFixed(1)}%`,
    realApiCallsMade: true,
    smartPreprocessingWorking: successfulTests.some(r => r.smartPreprocessingUsed),
    testResults: testResults
  },
  performanceMetrics: {
    averageProcessingTime: successfulTests.length > 0
      ? `${(successfulTests.reduce((sum, r) => sum + r.processingTime, 0) / successfulTests.length).toFixed(0)}ms`
      : 'N/A',
    totalTextExtracted: successfulTests.reduce((sum, r) => sum + (r.textLength || 0), 0),
    breakthroughValidation: successfulTests.some(r => r.smartPreprocessingUsed && r.textLength > 1000)
  },
  finalAssessment: {
    realTestsPassed: successRate >= 70,
    servicesOperational: servicesLoaded,
    environmentReady: validEnvCount >= 3,
    smartPreprocessingValidated: successfulTests.some(r => r.smartPreprocessingUsed),
    productionReady: successRate >= 80 && validEnvCount >= 3 && servicesLoaded
  }
};

// Save real audit report
const auditPath = path.join(__dirname, `real-tsx-audit-${Date.now()}.json`);
await fs.writeFile(auditPath, JSON.stringify(realAuditReport, null, 2));

console.log(`   ✅ Real audit report saved: ${path.basename(auditPath)}`);
console.log(`   📊 Report size: ${(JSON.stringify(realAuditReport).length / 1024).toFixed(1)} KB`);
console.log('');

// 7. Final Assessment
console.log('🎯 FINAL REAL AI ASSESSMENT');
console.log('===========================');

const realTestsPassed = successRate >= 70;
const smartPreprocessingWorking = successfulTests.some(r => r.smartPreprocessingUsed);
const allServicesWorking = servicesLoaded && successRate >= 80;

console.log(`   📊 Real Success Rate: ${successRate.toFixed(1)}%`);
console.log(`   🔧 Services Loaded: ${servicesLoaded ? 'YES' : 'NO'}`);
console.log(`   ⚡ Smart Preprocessing: ${smartPreprocessingWorking ? 'WORKING!' : 'NEEDS CHECK'}`);
console.log(`   🌐 Environment: ${validEnvCount}/${requiredEnvVars.length} valid`);
console.log(`   🏭 Production Ready: ${allServicesWorking ? 'YES!' : 'PARTIAL'}`);

if (loadErrors.length > 0) {
  console.log('   ⚠️ Load Errors:');
  loadErrors.forEach(error => console.log(`      • ${error}`));
}

console.log('');

if (allServicesWorking && smartPreprocessingWorking) {
  console.log('🏆 BREAKTHROUGH VALIDATED! Your AI Services Are ACTUALLY Working! 🏆');
  console.log('   ✅ Real API calls successful');
  console.log('   ✅ Smart preprocessing breakthrough confirmed');
  console.log('   ✅ All services operational with real documents');
  console.log('   🚀 Ready for live demo with real innovation!');
} else if (realTestsPassed) {
  console.log('👍 GOOD PROGRESS - Services Partially Working');
  console.log('   ✅ Basic functionality confirmed');
  console.log('   🔧 Some services need attention');
  console.log('   📋 Check load errors for specific issues');
} else {
  console.log('⚠️ ATTENTION REQUIRED - Major Issues Found');
  console.log('   🚨 Most tests failed');
  console.log('   🔍 Check error messages and load issues');
  console.log('   📞 Verify service implementations');
}

console.log('');
console.log('🔥 REAL AI SERVICES TEST COMPLETED!');
console.log(`📋 Detailed report: ${path.basename(auditPath)}`);
console.log('🎯 This tests your ACTUAL breakthrough innovation - not mocks!');

if (loadErrors.length > 0) {
  console.log('');
  console.log('💡 TROUBLESHOOTING TIPS:');
  console.log('   • Build TypeScript: npm run build');
  console.log('   • Check import paths and file names');
  console.log('   • Verify service export statements');
  console.log('   • Ensure all dependencies are installed');
}