import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import path from 'path';

export class S3Service {
  private s3Client: S3Client;
  private bucketName: string;
  private region: string;

  constructor() {
    this.validateEnvironment();

    this.region = process.env.AWS_REGION!;
    this.bucketName = process.env.S3_BUCKET_NAME!;

    console.log('========================================');
    console.log('[S3Service] Initializing AWS S3 client');
    console.log('========================================');
    console.log(`Region: ${this.region}`);
    console.log(`Bucket: ${this.bucketName}`);
    console.log(`Access Key: ${process.env.AWS_ACCESS_KEY_ID?.substring(0, 10)}...`);
    console.log('========================================\n');

    this.s3Client = new S3Client({
      region: this.region,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID!,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY!,
      },
    });

    console.log('[S3Service] S3 client initialized successfully\n');
  }

  private validateEnvironment(): void {
    const required = ['AWS_REGION', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY', 'S3_BUCKET_NAME'];
    const missing = required.filter((key) => !process.env[key]);

    if (missing.length > 0) {
      throw new Error(
        `Missing required AWS environment variables: ${missing.join(', ')}\n` +
        'Please ensure your .env file contains all required variables.'
      );
    }
  }

  async uploadDocument(
    buffer: Buffer,
    filename: string,
    metadata: {
      documentId: string;
      userId?: string;
      departmentId?: string;
      category?: string;
      mimeType?: string;
    }
  ): Promise<{
    key: string;
    bucket: string;
    url: string;
    size: number;
    etag: string;
    uploadedAt: string;
  }> {
    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, '0');

      const sanitizedFilename = this.sanitizeFilename(filename);
      const key = `documents/${year}/${month}/${metadata.documentId}-${sanitizedFilename}`;

      console.log('[S3Service] Uploading document...');
      console.log(`  Key: ${key}`);
      console.log(`  Size: ${buffer.length} bytes`);

      const s3Metadata: Record<string, string> = {
        documentId: metadata.documentId,
        originalFilename: filename,
        uploadedAt: now.toISOString(),
      };

      if (metadata.userId) s3Metadata.userId = metadata.userId;
      if (metadata.departmentId) s3Metadata.departmentId = metadata.departmentId;
      if (metadata.category) s3Metadata.category = metadata.category;

      const uploadParams: PutObjectCommandInput = {
        Bucket: this.bucketName,
        Key: key,
        Body: buffer,
        ContentType: metadata.mimeType || this.getMimeType(filename),
        Metadata: s3Metadata,
        ServerSideEncryption: 'AES256',
      };

      const command = new PutObjectCommand(uploadParams);
      const response = await this.s3Client.send(command);

      console.log(`[S3Service] Upload successful`);
      console.log(`  ETag: ${response.ETag}\n`);

      const presignedUrl = await this.getPresignedUrl(key, 86400);

      return {
        key,
        bucket: this.bucketName,
        url: presignedUrl,
        size: buffer.length,
        etag: response.ETag || '',
        uploadedAt: now.toISOString(),
      };
    } catch (error: any) {
      console.error('[S3Service] Upload failed:', error?.message || error);

      // If bucket doesn't exist, provide helpful error
      if (error?.Code === 'NoSuchBucket') {
        throw new Error(
          `S3 bucket '${this.bucketName}' does not exist. Please create it manually in AWS Console:\n` +
          `1. Go to S3 Console: https://s3.console.aws.amazon.com/\n` +
          `2. Click 'Create bucket'\n` +
          `3. Name: ${this.bucketName}\n` +
          `4. Region: ${this.region}\n` +
          `5. Keep default settings and create`
        );
      }

      throw new Error(`Failed to upload document to S3: ${error?.message || 'Unknown error'}`);
    }
  }

  async getPresignedUrl(key: string, expiresIn: number = 86400): Promise<string> {
    try {
      console.log(`[S3Service] Generating presigned URL for: ${key}`);
      console.log(`  Expires in: ${expiresIn}s (${(expiresIn / 3600).toFixed(1)} hours)`);

      const command = new GetObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, { expiresIn });

      console.log('[S3Service] Presigned URL generated\n');
      return url;
    } catch (error: any) {
      console.error('[S3Service] Failed to generate presigned URL:', error?.message || error);
      throw new Error(`Failed to generate presigned URL: ${error?.message || 'Unknown error'}`);
    }
  }

  async deleteDocument(key: string): Promise<boolean> {
    try {
      console.log(`[S3Service] Deleting document: ${key}`);

      const command = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      await this.s3Client.send(command);

      console.log('[S3Service] Document deleted successfully\n');
      return true;
    } catch (error: any) {
      console.error('[S3Service] Delete failed:', error?.message || error);
      throw new Error(`Failed to delete document from S3: ${error?.message || 'Unknown error'}`);
    }
  }

  async getDocumentMetadata(key: string): Promise<{
    size: number;
    contentType: string;
    lastModified: Date;
    etag: string;
    metadata: Record<string, string>;
  }> {
    try {
      console.log(`[S3Service] Fetching metadata for: ${key}`);

      const command = new HeadObjectCommand({
        Bucket: this.bucketName,
        Key: key,
      });

      const response = await this.s3Client.send(command);

      console.log('[S3Service] Metadata retrieved\n');

      return {
        size: response.ContentLength || 0,
        contentType: response.ContentType || 'application/octet-stream',
        lastModified: response.LastModified || new Date(),
        etag: response.ETag || '',
        metadata: response.Metadata || {},
      };
    } catch (error: any) {
      console.error('[S3Service] Failed to fetch metadata:', error?.message || error);
      throw new Error(`Failed to get document metadata: ${error?.message || 'Unknown error'}`);
    }
  }

  async documentExists(key: string): Promise<boolean> {
    try {
      await this.getDocumentMetadata(key);
      return true;
    } catch (error) {
      return false;
    }
  }

  async refreshPresignedUrl(
    key: string,
    expiresIn: number = 86400
  ): Promise<{
    url: string;
    expiresAt: string;
  }> {
    const url = await this.getPresignedUrl(key, expiresIn);
    const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

    return { url, expiresAt };
  }

  private sanitizeFilename(filename: string): string {
    const ext = path.extname(filename);
    const name = path.basename(filename, ext);

    const sanitized = name
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .toLowerCase();

    return `${sanitized}${ext}`;
  }

  private getMimeType(filename: string): string {
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes: Record<string, string> = {
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
    };

    return mimeTypes[ext] || 'application/octet-stream';
  }

  getBucketName(): string {
    return this.bucketName;
  }

  getRegion(): string {
    return this.region;
  }

  async healthCheck(): Promise<boolean> {
    try {
      console.log('[S3Service] Running health check...');
      console.log('[S3Service] Testing S3 operations with actual upload...\n');

      // Test with actual upload/delete instead of bucket check
      const testContent = Buffer.from(`S3 Health Check - ${new Date().toISOString()}`);
      const testKey = `health-check/test-${Date.now()}.txt`;

      console.log('[S3Service] Uploading test file...');
      const uploadCommand = new PutObjectCommand({
        Bucket: this.bucketName,
        Key: testKey,
        Body: testContent,
        ContentType: 'text/plain',
      });

      await this.s3Client.send(uploadCommand);
      console.log('[S3Service] Test upload successful');

      // Clean up test file
      console.log('[S3Service] Cleaning up test file...');
      const deleteCommand = new DeleteObjectCommand({
        Bucket: this.bucketName,
        Key: testKey,
      });

      await this.s3Client.send(deleteCommand);
      console.log('[S3Service] Test file deleted');

      console.log('[S3Service] Health check PASSED\n');
      return true;
    } catch (error: any) {
      console.error('[S3Service] Health check FAILED');
      console.error(`  Error: ${error?.message || error}`);
      console.error(`  Code: ${error?.Code || 'N/A'}`);
      console.error(`  Status: ${error?.$metadata?.httpStatusCode || 'N/A'}`);

      if (error?.Code === 'NoSuchBucket') {
        console.error(`\n  Bucket '${this.bucketName}' does not exist!`);
        console.error(`  Please create it manually in AWS S3 Console`);
      } else if (error?.Code === 'AccessDenied') {
        console.error('\n  AccessDenied encountered during health check.');
        console.error('  This usually means one of:');
        console.error('   1) IAM user lacks one of: s3:PutObject, s3:DeleteObject, s3:GetObject');
        console.error('   2) Bucket policy explicitly denies this principal');
        console.error('   3) SCP / organization policy restricting S3 actions');
        console.error('   4) Using access keys from a different AWS account than the bucket');
        console.error('\n  Next diagnostic steps (run in a terminal with AWS CLI configured for these keys):');
        console.error('    aws sts get-caller-identity');
        console.error(`    aws s3api get-bucket-policy --bucket ${this.bucketName}`);
        console.error(`    aws s3api get-bucket-location --bucket ${this.bucketName}`);
        console.error(`    aws s3api put-object --bucket ${this.bucketName} --key health-check/perm-test.txt --body README.md`);
        console.error('\n  If put-object fails but get-bucket-location passes, attach AmazonS3FullAccess or add inline policy:');
        console.error(`  Sample IAM inline policy (replace ACCOUNT_ID & USER_NAME):`);
        console.error('  {\n    "Version": "2012-10-17",\n    "Statement": [\n      {\n        "Effect": "Allow",\n        "Action": ["s3:PutObject","s3:GetObject","s3:DeleteObject","s3:ListBucket"],\n        "Resource": [\n          "arn:aws:s3:::' + this.bucketName + '",\n          "arn:aws:s3:::' + this.bucketName + '/*"\n        ]\n      }\n    ]\n  }');
        console.error('\n  Minimal bucket policy (if bucket policy currently restricts access):');
        console.error('  {\n    "Version": "2012-10-17",\n    "Statement": [\n      {\n        "Sid": "AllowAccountAccess",\n        "Effect": "Allow",\n        "Principal": {"AWS": "arn:aws:iam::ACCOUNT_ID:root"},\n        "Action": ["s3:GetObject","s3:PutObject","s3:DeleteObject"],\n        "Resource": ["arn:aws:s3:::' + this.bucketName + '/*"]\n      }\n    ]\n  }');
        console.error('\n  NOTE: Remove any explicit Deny statements that match this principal or enforce conditions you do not satisfy (like aws:SourceIp).');
      } else if (error?.$metadata?.httpStatusCode === 403) {
        console.error(`\n  Access Denied! Your IAM user needs these permissions:`);
        console.error(`    - s3:PutObject`);
        console.error(`    - s3:GetObject`);
        console.error(`    - s3:DeleteObject`);
      }
      console.error('');
      return false;
    }
  }
}

export const s3Service = new S3Service();
