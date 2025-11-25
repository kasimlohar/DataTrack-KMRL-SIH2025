/**
 * Test AWS S3 Integration
 * Verifies S3 service functionality
 *
 * Usage: npx tsx scripts/test-s3-integration.ts
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Emulate __dirname in ESM
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from server/.env
const envPath = path.join(__dirname, '..', '.env');
console.log(`Loading environment from: ${envPath}\n`);

const result = dotenv.config({ path: envPath });

if (result.error) {
  console.error('Failed to load .env file:', result.error);
  process.exit(1);
}

// Verify critical environment variables
console.log('Environment Configuration:');
console.log('================================');
console.log(`AWS_ACCESS_KEY_ID: ${process.env.AWS_ACCESS_KEY_ID ? 'Set' : 'Missing'}`);
console.log(`AWS_SECRET_ACCESS_KEY: ${process.env.AWS_SECRET_ACCESS_KEY ? 'Set' : 'Missing'}`);
console.log(`S3_BUCKET_NAME: ${process.env.S3_BUCKET_NAME || 'Missing'}`);
console.log(`AWS_REGION: ${process.env.AWS_REGION || 'Missing'}`);
console.log(`S3_AUTO_CREATE: ${process.env.S3_AUTO_CREATE || 'true (default)'}`);
console.log('================================\n');

async function testS3Integration() {
  // Dynamically import after env is loaded
  const { s3Service } = await import('../src/services/s3Service.js');

  console.log('AWS S3 Integration Test Suite');
  console.log('================================\n');

  const testResults: { test: string; status: 'PASS' | 'FAIL'; message?: string }[] = [];

  try {
    // Test 1: Configuration
    console.log('Test 1: S3 Configuration');
    console.log('------------------------');
    try {
      console.log(`Region: ${s3Service.getRegion()}`);
      console.log(`Bucket: ${s3Service.getBucketName()}`);
      console.log(`Access Key: ${process.env.AWS_ACCESS_KEY_ID?.substring(0, 10)}...`);
      testResults.push({ test: 'Configuration', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Configuration', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 2: Health Check
    console.log('Test 2: S3 Health Check');
    console.log('------------------------');
    try {
      const isHealthy = await s3Service.healthCheck();
      if (!isHealthy) {
        throw new Error('Health check returned false');
      }
      testResults.push({ test: 'Health Check', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Health Check', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 3: Upload Document
    console.log('Test 3: Upload Test Document');
    console.log('------------------------');
    let uploadResult: any;
    try {
      const testContent = Buffer.from(
        `DataTrack S3 Integration Test\n` +
          `Timestamp: ${new Date().toISOString()}\n` +
          `Test ID: test-${Date.now()}\n` +
          `Content: This is a test document for AWS S3 integration verification.`
      );

      const testDocId = `test-${Date.now()}`;

      uploadResult = await s3Service.uploadDocument(testContent, 'test-document.txt', {
        documentId: testDocId,
        userId: 'test-user',
        departmentId: 'OPERATIONS',
        category: 'OPERATIONAL',
        mimeType: 'text/plain',
      });

      console.log(`Key: ${uploadResult.key}`);
      console.log(`Bucket: ${uploadResult.bucket}`);
      console.log(`Size: ${uploadResult.size} bytes`);
      console.log(`ETag: ${uploadResult.etag}`);
      console.log(`Uploaded: ${uploadResult.uploadedAt}`);

      testResults.push({ test: 'Upload Document', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Upload Document', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 4: Document Exists
    console.log('Test 4: Verify Document Exists');
    console.log('------------------------');
    try {
      const exists = await s3Service.documentExists(uploadResult.key);
      if (!exists) {
        throw new Error('Document not found after upload');
      }
      console.log(`Document exists: ${exists}`);
      testResults.push({ test: 'Document Exists', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Document Exists', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 5: Get Metadata
    console.log('Test 5: Get Document Metadata');
    console.log('------------------------');
    try {
      const metadata = await s3Service.getDocumentMetadata(uploadResult.key);
      console.log(`Size: ${metadata.size} bytes`);
      console.log(`Content-Type: ${metadata.contentType}`);
      console.log(`Last Modified: ${metadata.lastModified}`);
      console.log(`ETag: ${metadata.etag}`);
      console.log(`Metadata:`, JSON.stringify(metadata.metadata, null, 2));

      testResults.push({ test: 'Get Metadata', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Get Metadata', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 6: Presigned URL
    console.log('Test 6: Generate Presigned URL');
    console.log('------------------------');
    try {
      const presignedUrl = await s3Service.getPresignedUrl(uploadResult.key, 3600);
      console.log(`URL Length: ${presignedUrl.length} chars`);
      console.log(`URL Preview: ${presignedUrl.substring(0, 80)}...`);

      testResults.push({ test: 'Presigned URL', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Presigned URL', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 7: Refresh URL
    console.log('Test 7: Refresh Presigned URL');
    console.log('------------------------');
    try {
      const refreshed = await s3Service.refreshPresignedUrl(uploadResult.key, 7200);
      console.log(`New URL generated`);
      console.log(`Expires At: ${refreshed.expiresAt}`);

      testResults.push({ test: 'Refresh URL', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Refresh URL', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 8: Delete Document
    console.log('Test 8: Delete Test Document');
    console.log('------------------------');
    try {
      const deleteResult = await s3Service.deleteDocument(uploadResult.key);
      if (!deleteResult) {
        throw new Error('Delete operation returned false');
      }
      console.log('Document deleted successfully');

      testResults.push({ test: 'Delete Document', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Delete Document', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Test 9: Verify Deletion
    console.log('Test 9: Verify Deletion');
    console.log('------------------------');
    try {
      const stillExists = await s3Service.documentExists(uploadResult.key);
      if (stillExists) {
        throw new Error('Document still exists after deletion');
      }
      console.log('Document successfully removed');

      testResults.push({ test: 'Verify Deletion', status: 'PASS' });
      console.log('PASS\n');
    } catch (error: any) {
      testResults.push({ test: 'Verify Deletion', status: 'FAIL', message: error.message });
      console.log(`FAIL: ${error.message}\n`);
      throw error;
    }

    // Final Summary
    console.log('================================');
    console.log('ALL TESTS PASSED!');
    console.log('================================\n');

    console.log('Test Summary:');
    console.log('----------------');
    testResults.forEach((result, index) => {
      const status = result.status === 'PASS' ? 'PASS' : 'FAIL';
      console.log(`${index + 1}. ${result.test}: ${status}`);
    });

    console.log('\nS3 Integration Verified Successfully!\n');
    console.log('Configuration Summary:');
    console.log(`  Bucket: ${uploadResult.bucket}`);
    console.log(`  Region: ${s3Service.getRegion()}`);
    console.log(`  Path Format: documents/{year}/{month}/{documentId}-{filename}`);
    console.log(`  URL Expiry: 24 hours (default)`);
    console.log(`  Encryption: AES256 server-side`);
    console.log('\nReady for production use!\n');
  } catch (error: any) {
    console.log('\n================================');
    console.log('TEST SUITE FAILED');
    console.log('================================\n');

    console.log('Failed Tests:');
    testResults.forEach((result, index) => {
      if (result.status === 'FAIL') {
        console.log(`${index + 1}. ${result.test}: ${result.message}`);
      }
    });

    console.log('\nTroubleshooting Checklist:');
    console.log('  1. Check AWS credentials in .env file');
    console.log('  2. Verify S3 bucket exists or S3_AUTO_CREATE=true');
    console.log('  3. IAM permissions required:');
    console.log('     - s3:PutObject');
    console.log('     - s3:GetObject');
    console.log('     - s3:DeleteObject');
    console.log('     - s3:HeadObject');
    console.log('     - s3:CreateBucket (if auto-creating)');
    console.log('  4. Verify correct AWS region');
    console.log('  5. Check network connectivity to AWS\n');

    process.exit(1);
  }
}

// Run tests
console.log('Starting S3 Integration Tests...\n');
testS3Integration().catch((error) => {
  console.error('\nUnhandled error:', error);
  process.exit(1);
});
