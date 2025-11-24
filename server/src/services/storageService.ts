/**
 * Storage Service
 * Handles file upload/download/delete from S3 or Supabase Storage
 *
 * Features:
 * - Dual storage support (Supabase Storage / AWS S3)
 * - Unique filename generation
 * - File validation (type, size)
 * - Signed URLs for secure access
 * - Error handling and retries
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import crypto from 'crypto';
import path from 'path';
import { supabase } from '../config/database';

// Configuration
const USE_SUPABASE_STORAGE = process.env.USE_SUPABASE_STORAGE === 'true';
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || 'documents';

// S3 Client (lazy loaded if needed)
let s3Client: any = null;

// Initialize S3 client only if not using Supabase
async function getS3Client() {
  if (USE_SUPABASE_STORAGE) {
    throw new Error('S3 client not available when using Supabase Storage');
  }

  if (s3Client) return s3Client;

  try {
    const { S3Client } = await import('@aws-sdk/client-s3');
    s3Client = new S3Client({
      region: process.env.AWS_REGION || 'ap-south-1',
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
      },
    });
    return s3Client;
  } catch (error) {
    throw new Error('AWS SDK not installed. Please install @aws-sdk/client-s3 and @aws-sdk/s3-request-presigner');
  }
}

class StorageService {
  /**
   * Upload file to storage (Supabase or S3)
   *
   * @param fileBuffer - File content as buffer
   * @param originalName - Original filename
   * @param mimeType - MIME type of file
   * @param folder - Optional folder path
   * @returns Public URL of uploaded file
   */
  async uploadFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string = 'documents'
  ): Promise<string> {
    // Generate unique filename to prevent collisions
    const fileExtension = path.extname(originalName);
    const baseName = path.basename(originalName, fileExtension);
    const uniqueId = crypto.randomBytes(8).toString('hex');
    const timestamp = Date.now();
    const fileName = `${folder}/${timestamp}-${uniqueId}-${baseName}${fileExtension}`;

    console.log(`☁️ Uploading file: ${fileName} (${(fileBuffer.length / 1024 / 1024).toFixed(2)} MB)`);

    if (USE_SUPABASE_STORAGE) {
      return this.uploadToSupabase(fileBuffer, fileName, mimeType);
    } else {
      return this.uploadToS3(fileBuffer, fileName, mimeType);
    }
  }

  /**
   * Upload to Supabase Storage
   *
   * @param fileBuffer - File content
   * @param fileName - Generated filename with path
   * @param mimeType - MIME type
   * @returns Public URL
   */
  private async uploadToSupabase(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    console.log(`📤 Uploading to Supabase Storage: ${fileName}`);

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(fileName, fileBuffer, {
        contentType: mimeType,
        upsert: false, // Don't overwrite existing files
      });

    if (error) {
      console.error('❌ Supabase upload error:', error);
      throw new Error(`Failed to upload file to Supabase Storage: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(fileName);

    console.log(`✅ File uploaded to Supabase: ${publicUrl}`);
    return publicUrl;
  }

  /**
   * Upload to AWS S3
   *
   * @param fileBuffer - File content
   * @param fileName - Generated filename with path
   * @param mimeType - MIME type
   * @returns S3 URL
   */
  private async uploadToS3(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    console.log(`📤 Uploading to AWS S3: ${fileName}`);

    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await getS3Client();

    const command = new PutObjectCommand({
      Bucket: STORAGE_BUCKET,
      Key: fileName,
      Body: fileBuffer,
      ContentType: mimeType,
      // Make file publicly accessible (or use signed URLs)
      // ACL: 'public-read',
    });

    try {
      await client.send(command);

      // Construct S3 URL
      const s3Url = `https://${STORAGE_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
      console.log(`✅ File uploaded to S3: ${s3Url}`);
      return s3Url;
    } catch (error) {
      console.error('❌ S3 upload error:', error);
      throw new Error(`Failed to upload file to S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete file from storage
   *
   * @param fileUrl - Full URL of the file
   */
  async deleteFile(fileUrl: string): Promise<void> {
    // Extract filename from URL
    const fileName = this.extractFileNameFromUrl(fileUrl);

    console.log(`🗑️ Deleting file: ${fileName}`);

    if (USE_SUPABASE_STORAGE) {
      await this.deleteFromSupabase(fileName);
    } else {
      await this.deleteFromS3(fileName);
    }
  }

  /**
   * Delete from Supabase Storage
   *
   * @param fileName - File path in storage
   */
  private async deleteFromSupabase(fileName: string): Promise<void> {
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([fileName]);

    if (error) {
      console.error('❌ Supabase delete error:', error);
      throw new Error(`Failed to delete file from Supabase Storage: ${error.message}`);
    }

    console.log(`✅ File deleted from Supabase: ${fileName}`);
  }

  /**
   * Delete from AWS S3
   *
   * @param fileName - File key in S3
   */
  private async deleteFromS3(fileName: string): Promise<void> {
    const { DeleteObjectCommand } = await import('@aws-sdk/client-s3');
    const client = await getS3Client();

    const command = new DeleteObjectCommand({
      Bucket: STORAGE_BUCKET,
      Key: fileName,
    });

    try {
      await client.send(command);
      console.log(`✅ File deleted from S3: ${fileName}`);
    } catch (error) {
      console.error('❌ S3 delete error:', error);
      throw new Error(`Failed to delete file from S3: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get signed URL for private file access
   * Useful for temporary access to files
   *
   * @param fileUrl - Full URL of the file
   * @param expiresIn - Expiration time in seconds (default 1 hour)
   * @returns Signed URL
   */
  async getSignedUrl(fileUrl: string, expiresIn: number = 3600): Promise<string> {
    const fileName = this.extractFileNameFromUrl(fileUrl);

    console.log(`🔐 Generating signed URL for: ${fileName}`);

    if (USE_SUPABASE_STORAGE) {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(fileName, expiresIn);

      if (error) {
        console.error('❌ Failed to create signed URL:', error);
        throw new Error(`Supabase signed URL error: ${error.message}`);
      }

      return data.signedUrl;
    } else {
      const { GetObjectCommand } = await import('@aws-sdk/client-s3');
      const { getSignedUrl } = await import('@aws-sdk/s3-request-presigner');
      const client = await getS3Client();

      const command = new GetObjectCommand({
        Bucket: STORAGE_BUCKET,
        Key: fileName,
      });

      const signedUrl = await getSignedUrl(client, command, { expiresIn });
      return signedUrl;
    }
  }

  /**
   * Extract filename from full storage URL
   *
   * @param url - Full URL
   * @returns Filename/path
   */
  private extractFileNameFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;

      // For Supabase: /storage/v1/object/public/bucket/filename
      if (pathname.includes('/object/public/')) {
        const parts = pathname.split('/object/public/');
        if (parts.length > 1) {
          const filePathParts = parts[1].split('/');
          // Remove bucket name, keep the rest
          return filePathParts.slice(1).join('/');
        }
      }

      // For S3: /filename or just filename
      return pathname.startsWith('/') ? pathname.substring(1) : pathname;
    } catch (error) {
      console.error('⚠️ Failed to parse URL:', url);
      throw new Error(`Invalid file URL: ${url}`);
    }
  }

  /**
   * Validate file before upload
   *
   * @param file - Multer file object
   * @returns Validation result
   */
  validateFile(file: Express.Multer.File): { valid: boolean; error?: string } {
    // Max file size: 10MB
    const MAX_FILE_SIZE = 10 * 1024 * 1024;

    // Allowed MIME types
    const ALLOWED_TYPES = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'text/plain'
    ];

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return {
        valid: false,
        error: `File size exceeds 10MB limit. Your file is ${(file.size / 1024 / 1024).toFixed(2)} MB.`
      };
    }

    // Check file type
    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return {
        valid: false,
        error: `File type '${file.mimetype}' is not allowed. Allowed types: PDF, DOC, DOCX, JPG, PNG, TXT.`
      };
    }

    // Additional validation for filename
    if (!file.originalname || file.originalname.length > 255) {
      return {
        valid: false,
        error: 'Invalid filename. Filename must be between 1 and 255 characters.'
      };
    }

    return { valid: true };
  }

  /**
   * Get storage statistics
   *
   * @returns Storage usage info
   */
  async getStorageStats(): Promise<{
    totalFiles: number;
    totalSize: number;
    storageType: string;
  }> {
    if (USE_SUPABASE_STORAGE) {
      // Supabase doesn't provide easy stats, would need to query database
      return {
        totalFiles: 0,
        totalSize: 0,
        storageType: 'Supabase Storage'
      };
    } else {
      return {
        totalFiles: 0,
        totalSize: 0,
        storageType: 'AWS S3'
      };
    }
  }
}

// Export singleton instance
export const storageService = new StorageService();
