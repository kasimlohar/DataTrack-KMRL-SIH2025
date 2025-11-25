/**
 * End-to-End Upload Test Script
 * Comprehensive testing for document upload flow
 *
 * Run with: npm run test:upload
 * or: npx tsx scripts/test-upload-e2e.ts
 *
 * @author DataTrack Team
 * @date November 25, 2025
 */

import fs from 'fs';
import path from 'path';

console.log('╔════════════════════════════════════════════════════════════╗');
console.log('║   DataTrack Upload System - End-to-End Test Suite         ║');
console.log('║   Smart India Hackathon 2025                               ║');
console.log('╚════════════════════════════════════════════════════════════╝\n');

// Test configuration
const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:8000';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';
const TEST_EMAIL = process.env.TEST_EMAIL || 'test@kmrl.com';
const TEST_PASSWORD = process.env.TEST_PASSWORD || 'test123';

interface TestResult {
  name: string;
  status: 'PASS' | 'FAIL' | 'SKIP';
  message: string;
  duration?: number;
}

const results: TestResult[] = [];

// Helper function to add test result
function addResult(name: string, status: 'PASS' | 'FAIL' | 'SKIP', message: string, duration?: number) {
  results.push({ name, status, message, duration });

  const icon = status === 'PASS' ? '✅' : status === 'FAIL' ? '❌' : '⏭️';
  const durationStr = duration ? ` (${duration}ms)` : '';
  console.log(`${icon} ${name}${durationStr}`);
  console.log(`   ${message}\n`);
}

// ============================================================================
// Test 1: Backend Health Check
// ============================================================================

async function testBackendHealth() {
  console.log('━'.repeat(60));
  console.log('TEST 1: Backend Health Check');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const response = await fetch(`${BACKEND_URL}/health`);
    const data = await response.json();

    if (response.ok && data.status === 'OK') {
      addResult(
        'Backend Health',
        'PASS',
        `Backend is running on ${BACKEND_URL}`,
        Date.now() - start
      );
      return true;
    } else {
      addResult(
        'Backend Health',
        'FAIL',
        `Backend returned unexpected response: ${JSON.stringify(data)}`,
        Date.now() - start
      );
      return false;
    }
  } catch (error) {
    addResult(
      'Backend Health',
      'FAIL',
      `Cannot connect to backend at ${BACKEND_URL}. Error: ${error}`,
      Date.now() - start
    );
    return false;
  }
}

// ============================================================================
// Test 2: Authentication
// ============================================================================

async function testAuthentication(): Promise<string | null> {
  console.log('━'.repeat(60));
  console.log('TEST 2: Authentication');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: TEST_EMAIL,
        password: TEST_PASSWORD,
      }),
    });

    const data = await response.json();

    if (response.ok && data.success && data.data?.token) {
      addResult(
        'Authentication',
        'PASS',
        `Successfully authenticated as ${TEST_EMAIL}`,
        Date.now() - start
      );
      return data.data.token;
    } else {
      addResult(
        'Authentication',
        'FAIL',
        `Authentication failed: ${data.error || 'Unknown error'}`,
        Date.now() - start
      );
      return null;
    }
  } catch (error) {
    addResult(
      'Authentication',
      'FAIL',
      `Authentication request failed: ${error}`,
      Date.now() - start
    );
    return null;
  }
}

// ============================================================================
// Test 3: File Upload
// ============================================================================

async function testFileUpload(token: string): Promise<string | null> {
  console.log('━'.repeat(60));
  console.log('TEST 3: File Upload');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    // Create a test file
    const testFilePath = path.join(process.cwd(), 'data', 'sample-documents', 'test-document.txt');

    // Check if sample document exists, if not create a simple test file
    let fileBuffer: Buffer;
    let fileName: string;

    if (fs.existsSync(testFilePath)) {
      fileBuffer = fs.readFileSync(testFilePath);
      fileName = 'test-document.txt';
    } else {
      // Create a simple test file in memory
      const testContent = `
DataTrack Test Document
========================

This is a test document for the DataTrack upload system.

Document Type: Safety Report
Department: Engineering
Priority: High
Date: ${new Date().toISOString()}

Important Safety Information:
- All personnel must wear safety equipment
- Regular inspections are required
- Emergency protocols must be followed

Generated for Smart India Hackathon 2025 testing.
      `.trim();

      fileBuffer = Buffer.from(testContent, 'utf-8');
      fileName = `test-upload-${Date.now()}.txt`;
    }

    // Create FormData
    const FormData = (await import('formdata-node')).FormData;
    const { File } = await import('buffer');

    const formData = new FormData();
    formData.append('file', new File([fileBuffer], fileName, { type: 'text/plain' }));
    formData.append('title', 'Test Upload - E2E Test');
    formData.append('category', 'SAFETY');
    formData.append('department', 'ENGINEERING');
    formData.append('tags', JSON.stringify(['test', 'e2e', 'automated']));

    const response = await fetch(`${BACKEND_URL}/api/documents/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData as any,
    });

    const data = await response.json();

    if (response.ok && data.success && data.data?.document?.id) {
      addResult(
        'File Upload',
        'PASS',
        `File uploaded successfully. Document ID: ${data.data.document.id}`,
        Date.now() - start
      );
      return data.data.document.id;
    } else {
      addResult(
        'File Upload',
        'FAIL',
        `Upload failed: ${data.error || 'Unknown error'}`,
        Date.now() - start
      );
      return null;
    }
  } catch (error) {
    addResult(
      'File Upload',
      'FAIL',
      `Upload request failed: ${error}`,
      Date.now() - start
    );
    return null;
  }
}

// ============================================================================
// Test 4: Document Retrieval
// ============================================================================

async function testDocumentRetrieval(token: string, documentId: string) {
  console.log('━'.repeat(60));
  console.log('TEST 4: Document Retrieval');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const response = await fetch(`${BACKEND_URL}/api/documents/${documentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (response.ok && data.success && data.data?.id === documentId) {
      addResult(
        'Document Retrieval',
        'PASS',
        `Document retrieved successfully. Status: ${data.data.processing_status}`,
        Date.now() - start
      );
      return true;
    } else {
      addResult(
        'Document Retrieval',
        'FAIL',
        `Failed to retrieve document: ${data.error || 'Unknown error'}`,
        Date.now() - start
      );
      return false;
    }
  } catch (error) {
    addResult(
      'Document Retrieval',
      'FAIL',
      `Retrieval request failed: ${error}`,
      Date.now() - start
    );
    return false;
  }
}

// ============================================================================
// Test 5: Processing Status Check
// ============================================================================

async function testProcessingStatus(token: string, documentId: string) {
  console.log('━'.repeat(60));
  console.log('TEST 5: Processing Status Check');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const response = await fetch(`${BACKEND_URL}/api/documents/${documentId}/status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });

    const data = await response.json();

    if (response.ok && data.success) {
      const status = data.data;
      addResult(
        'Processing Status',
        'PASS',
        `Status retrieved. Overall: ${status.overall_status}, Progress: ${status.overall_progress}%`,
        Date.now() - start
      );
      return true;
    } else {
      addResult(
        'Processing Status',
        'FAIL',
        `Failed to get status: ${data.error || 'Unknown error'}`,
        Date.now() - start
      );
      return false;
    }
  } catch (error) {
    addResult(
      'Processing Status',
      'FAIL',
      `Status request failed: ${error}`,
      Date.now() - start
    );
    return false;
  }
}

// ============================================================================
// Test 6: Error Handling - Invalid File Type
// ============================================================================

async function testInvalidFileType(token: string) {
  console.log('━'.repeat(60));
  console.log('TEST 6: Error Handling - Invalid File Type');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const FormData = (await import('formdata-node')).FormData;
    const { File } = await import('buffer');

    const formData = new FormData();
    const invalidFile = Buffer.from('invalid content', 'utf-8');
    formData.append('file', new File([invalidFile], 'test.xyz', { type: 'application/invalid' }));
    formData.append('title', 'Invalid File Test');
    formData.append('category', 'ENGINEERING');

    const response = await fetch(`${BACKEND_URL}/api/documents/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData as any,
    });

    const data = await response.json();

    // This should fail with a 400 error
    if (!response.ok && response.status === 400) {
      addResult(
        'Invalid File Type',
        'PASS',
        `Correctly rejected invalid file type: ${data.error}`,
        Date.now() - start
      );
      return true;
    } else {
      addResult(
        'Invalid File Type',
        'FAIL',
        `Should have rejected invalid file type but got: ${response.status}`,
        Date.now() - start
      );
      return false;
    }
  } catch (error) {
    addResult(
      'Invalid File Type',
      'FAIL',
      `Error handling test failed: ${error}`,
      Date.now() - start
    );
    return false;
  }
}

// ============================================================================
// Test 7: CORS Configuration
// ============================================================================

async function testCORS() {
  console.log('━'.repeat(60));
  console.log('TEST 7: CORS Configuration');
  console.log('━'.repeat(60));

  const start = Date.now();

  try {
    const response = await fetch(`${BACKEND_URL}/health`, {
      method: 'OPTIONS',
      headers: {
        'Origin': FRONTEND_URL,
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type',
      },
    });

    const allowOrigin = response.headers.get('access-control-allow-origin');
    const allowMethods = response.headers.get('access-control-allow-methods');

    if (allowOrigin && allowMethods) {
      addResult(
        'CORS Configuration',
        'PASS',
        `CORS properly configured. Origin: ${allowOrigin}, Methods: ${allowMethods}`,
        Date.now() - start
      );
      return true;
    } else {
      addResult(
        'CORS Configuration',
        'FAIL',
        `CORS headers missing or incorrect`,
        Date.now() - start
      );
      return false;
    }
  } catch (error) {
    addResult(
      'CORS Configuration',
      'FAIL',
      `CORS test failed: ${error}`,
      Date.now() - start
    );
    return false;
  }
}

// ============================================================================
// Main Test Runner
// ============================================================================

async function runTests() {
  const totalStart = Date.now();

  console.log(`📍 Backend URL: ${BACKEND_URL}`);
  console.log(`📍 Frontend URL: ${FRONTEND_URL}`);
  console.log(`👤 Test User: ${TEST_EMAIL}`);
  console.log('');

  // Run tests sequentially
  const backendHealthy = await testBackendHealth();
  if (!backendHealthy) {
    console.log('\n❌ Backend is not healthy. Skipping remaining tests.\n');
    printSummary(Date.now() - totalStart);
    process.exit(1);
  }

  const token = await testAuthentication();
  if (!token) {
    console.log('\n❌ Authentication failed. Skipping upload tests.\n');
    printSummary(Date.now() - totalStart);
    process.exit(1);
  }

  const documentId = await testFileUpload(token);
  if (documentId) {
    await testDocumentRetrieval(token, documentId);
    await testProcessingStatus(token, documentId);
  }

  await testInvalidFileType(token);
  await testCORS();

  // Print summary
  printSummary(Date.now() - totalStart);

  // Exit with appropriate code
  const failed = results.filter(r => r.status === 'FAIL').length;
  process.exit(failed > 0 ? 1 : 0);
}

function printSummary(totalDuration: number) {
  console.log('\n' + '═'.repeat(60));
  console.log('TEST SUMMARY');
  console.log('═'.repeat(60));

  const passed = results.filter(r => r.status === 'PASS').length;
  const failed = results.filter(r => r.status === 'FAIL').length;
  const skipped = results.filter(r => r.status === 'SKIP').length;
  const total = results.length;

  console.log(`✅ Passed:  ${passed}/${total}`);
  console.log(`❌ Failed:  ${failed}/${total}`);
  console.log(`⏭️  Skipped: ${skipped}/${total}`);
  console.log(`⏱️  Total Duration: ${totalDuration}ms`);
  console.log('═'.repeat(60));

  if (failed > 0) {
    console.log('\n❌ FAILED TESTS:');
    results
      .filter(r => r.status === 'FAIL')
      .forEach(r => {
        console.log(`   - ${r.name}: ${r.message}`);
      });
  }

  if (passed === total) {
    console.log('\n🎉 ALL TESTS PASSED! System is ready for demo.');
  } else {
    console.log('\n⚠️  Some tests failed. Please review and fix before demo.');
  }

  console.log('');
}

// Run tests
runTests().catch(error => {
  console.error('\n💥 Test runner crashed:', error);
  process.exit(1);
});
