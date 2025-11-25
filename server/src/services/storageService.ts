/**
 * Storage Service
 * Handles file upload/download/delete from S3 or Supabase Storage
 *
 * Features:
 * - AWS S3 primary storage (via s3Service)
 * - Supabase Storage fallback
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
import { s3Service } from './s3Service';

// Configuration
const USE_SUPABASE_STORAGE = process.env.USE_SUPABASE_STORAGE === 'true';
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || 'documents';

class StorageService {
  /**
   * Upload file to storage (S3 or Supabase fallback)
   *
   * @param fileBuffer - File content as buffer
   * @param originalName - Original filename
   * @param mimeType - MIME type of file
   * @param folder - Optional folder path
   * @param documentId - Document ID for S3 path structure
   * @returns Upload result with S3 key, URL, and metadata
   */
  async uploadFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string = 'documents',
    documentId?: string
  ): Promise<{
    url: string;
    key?: string;
    bucket?: string;
    size: number;
    expiresAt?: string;
  }> {
    console.log(`☁️ Uploading file: ${originalName} (${(fileBuffer.length / 1024 / 1024).toFixed(2)} MB)`);

    if (USE_SUPABASE_STORAGE) {
      // Fallback to Supabase
      const fileExtension = path.extname(originalName);
      const baseName = path.basename(originalName, fileExtension);
      const uniqueId = crypto.randomBytes(8).toString('hex');
      const timestamp = Date.now();
      const fileName = `${folder}/${timestamp}-${uniqueId}-${baseName}${fileExtension}`;

      const url = await this.uploadToSupabase(fileBuffer, fileName, mimeType);
      return { url, size: fileBuffer.length };
    } else {
      // Use new S3 service
      if (!documentId) {
        documentId = crypto.randomBytes(16).toString('hex');
      }

      const result = await s3Service.uploadDocument(fileBuffer, originalName, {
        documentId,
        mimeType
      });

      return {
        url: result.url,
        key: result.key,
        bucket: result.bucket,
        size: result.size,
        expiresAt: new Date(Date.now() + 86400000).toISOString() // 24 hours
      };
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
   * Upload to AWS S3 (legacy - use s3Service directly)
   * @deprecated Use s3Service.uploadDocument() instead
   */
  private async uploadToS3(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    console.log(`📤 Uploading to AWS S3 via s3Service`);

    const documentId = crypto.randomBytes(16).toString('hex');
    const result = await s3Service.uploadDocument(fileBuffer, fileName, {
      documentId,
      mimeType
    });

    return result.url;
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
    console.log(`🗑️ Deleting from S3 via s3Service: ${fileName}`);
    await s3Service.deleteDocument(fileName);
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
      // Use new s3Service for presigned URLs
      return await s3Service.getPresignedUrl(fileName, expiresIn);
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
