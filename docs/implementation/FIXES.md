# Backend Fixes - Priority-Ordered Solutions

**Generated**: November 24, 2025
**For**: Smart India Hackathon 2025 - Team DataTrack
**Current Health Score**: 6.5/10
**Target**: 9.0/10 (Demo-Ready)
**Estimated Time**: 12-16 hours

---

## 📋 Table of Contents

- [P0 (Critical) - Blocks Demo](#p0-critical---blocks-demo) - 12 issues
- [P1 (High) - Impacts Judging](#p1-high---impacts-judging) - 8 issues
- [P2 (Medium) - Nice to Have](#p2-medium---nice-to-have) - 6 issues
- [Quick Fixes Script](#quick-fixes-script)
- [Testing After Fixes](#testing-after-fixes)

---

## 🔴 P0 (Critical) - Blocks Demo

### Fix #1: Implement Document Upload Endpoint
**File**: `server/src/controllers/documentController.ts`
**Status**: 🔴 EMPTY FILE
**Impact**: Cannot upload documents (core feature)
**Time**: 2 hours

#### Complete Implementation

```typescript
/**
 * Document Controller
 * Handles document upload, retrieval, update, delete operations
 */

import { Request, Response, NextFunction } from 'express';
import { documentService } from '../services/documentService';
import { aiProcessingService } from '../services/aiProcessingService';
import { storageService } from '../services/storageService';
import { notificationService } from '../services/notificationService';
import { supabase } from '../config/database';
import type { AuthRequest } from '../types';

/**
 * Upload a single document
 * POST /api/documents/upload
 */
export const uploadDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded'
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    const { title, category, department, tags, metadata } = req.body;

    // Validate required fields
    if (!title || !category) {
      return res.status(400).json({
        success: false,
        error: 'Title and category are required'
      });
    }

    // 1. Upload file to storage (S3 or Supabase Storage)
    const fileUrl = await storageService.uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    );

    // 2. Create document record in database
    const document = await documentService.createDocument({
      title,
      file_name: req.file.originalname,
      file_type: req.file.mimetype,
      file_size: req.file.size,
      file_url: fileUrl,
      category,
      department,
      uploaded_by: req.user.id,
      status: 'PENDING',
      tags: tags ? JSON.parse(tags) : [],
      metadata: metadata ? JSON.parse(metadata) : {},
    });

    // 3. Start AI processing asynchronously
    aiProcessingService.processDocument(document.id, {
      performOCR: true,
      performClassification: true,
      performExtraction: true,
      language: 'auto'
    }).catch(error => {
      console.error(`AI processing failed for document ${document.id}:`, error);
    });

    // 4. Send notification to relevant users
    notificationService.createNotification({
      userId: req.user.id,
      type: 'DOCUMENT_UPLOAD',
      title: 'Document Uploaded Successfully',
      message: `Your document "${title}" has been uploaded and is being processed.`,
      relatedDocumentId: document.id,
      priority: 'MEDIUM'
    }).catch(error => {
      console.error('Failed to send notification:', error);
    });

    res.status(201).json({
      success: true,
      data: {
        document,
        message: 'Document uploaded successfully. AI processing started.'
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    next(error);
  }
};

/**
 * Upload multiple documents
 * POST /api/documents/batch-upload
 */
export const batchUploadDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files uploaded'
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    const { category, department } = req.body;
    const uploadedDocuments = [];
    const failedUploads = [];

    for (const file of req.files) {
      try {
        // Upload file
        const fileUrl = await storageService.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype
        );

        // Create document
        const document = await documentService.createDocument({
          title: file.originalname,
          file_name: file.originalname,
          file_type: file.mimetype,
          file_size: file.size,
          file_url: fileUrl,
          category: category || 'GENERAL',
          department: department || 'General',
          uploaded_by: req.user.id,
          status: 'PENDING',
        });

        uploadedDocuments.push(document);

        // Start AI processing
        aiProcessingService.processDocument(document.id).catch(error => {
          console.error(`AI processing failed for ${document.id}:`, error);
        });
      } catch (error) {
        failedUploads.push({
          filename: file.originalname,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    res.status(201).json({
      success: true,
      data: {
        documents: uploadedDocuments,
        successful: uploadedDocuments.length,
        failed: failedUploads.length,
        failures: failedUploads
      }
    });
  } catch (error) {
    console.error('Batch upload error:', error);
    next(error);
  }
};

/**
 * Get all documents with filtering
 * GET /api/documents
 */
export const getDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const {
      category,
      department,
      status,
      uploadedBy,
      search,
      startDate,
      endDate,
      tags,
      limit = '20',
      offset = '0',
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const documents = await documentService.getDocuments({
      category: category as string,
      department: department as string,
      status: status as string,
      uploadedBy: uploadedBy as string,
      search: search as string,
      startDate: startDate as string,
      endDate: endDate as string,
      tags: tags ? (tags as string).split(',') : undefined,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      sortBy: sortBy as string,
      sortOrder: sortOrder as 'asc' | 'desc'
    });

    res.json({
      success: true,
      data: documents
    });
  } catch (error) {
    console.error('Get documents error:', error);
    next(error);
  }
};

/**
 * Get single document by ID
 * GET /api/documents/:id
 */
export const getDocumentById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const document = await documentService.getDocumentById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Track user activity
    if (req.user) {
      await documentService.trackActivity(req.user.id, id, 'VIEW');
    }

    res.json({
      success: true,
      data: document
    });
  } catch (error) {
    console.error('Get document error:', error);
    next(error);
  }
};

/**
 * Update document
 * PUT /api/documents/:id
 */
export const updateDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    const document = await documentService.updateDocument(id, updates, req.user.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    res.json({
      success: true,
      data: document
    });
  } catch (error) {
    console.error('Update document error:', error);
    next(error);
  }
};

/**
 * Delete document
 * DELETE /api/documents/:id
 */
export const deleteDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    const document = await documentService.getDocumentById(id);
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Delete from storage
    await storageService.deleteFile(document.file_url);

    // Delete from database
    await documentService.deleteDocument(id);

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });
  } catch (error) {
    console.error('Delete document error:', error);
    next(error);
  }
};

/**
 * Get document processing status
 * GET /api/documents/:id/status
 */
export const getProcessingStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    const status = await aiProcessingService.getProcessingStatus(id);

    res.json({
      success: true,
      data: status
    });
  } catch (error) {
    console.error('Get status error:', error);
    next(error);
  }
};

/**
 * Trigger document reprocessing
 * POST /api/documents/:id/reprocess
 */
export const reprocessDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const options = req.body;

    const result = await aiProcessingService.processDocument(id, options);

    res.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Reprocess error:', error);
    next(error);
  }
};
```

---

### Fix #2: Implement Document Service
**File**: `server/src/services/documentService.ts`
**Status**: 🔴 EMPTY FILE
**Impact**: No database operations for documents
**Time**: 2 hours

#### Complete Implementation

```typescript
/**
 * Document Service
 * Handles all document-related database operations
 */

import { supabase } from '../config/database';
import type { Document, DocumentWithContent } from '../types/document.types';

interface CreateDocumentData {
  title: string;
  file_name: string;
  file_type: string;
  file_size: number;
  file_url: string;
  category: string;
  department: string;
  uploaded_by: string;
  status?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

interface DocumentFilters {
  category?: string;
  department?: string;
  status?: string;
  uploadedBy?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  tags?: string[];
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

class DocumentService {
  /**
   * Create a new document
   */
  async createDocument(data: CreateDocumentData): Promise<Document> {
    const { data: document, error } = await supabase
      .from('document')
      .insert({
        title: data.title,
        file_name: data.file_name,
        file_type: data.file_type,
        file_size: data.file_size,
        file_url: data.file_url,
        category: data.category,
        department: data.department,
        uploaded_by: data.uploaded_by,
        status: data.status || 'PENDING',
        tags: data.tags || [],
        metadata: data.metadata || {},
      })
      .select()
      .single();

    if (error) throw error;
    return document;
  }

  /**
   * Get documents with filters
   */
  async getDocuments(filters: DocumentFilters): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    let query = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language,
          confidence_score
        ),
        user:uploaded_by (
          id,
          full_name,
          email,
          department
        )
      `, { count: 'exact' });

    // Apply filters
    if (filters.category) {
      query = query.eq('category', filters.category);
    }

    if (filters.department) {
      query = query.eq('department', filters.department);
    }

    if (filters.status) {
      query = query.eq('status', filters.status);
    }

    if (filters.uploadedBy) {
      query = query.eq('uploaded_by', filters.uploadedBy);
    }

    if (filters.search) {
      query = query.or(`title.ilike.%${filters.search}%,file_name.ilike.%${filters.search}%`);
    }

    if (filters.startDate) {
      query = query.gte('created_at', filters.startDate);
    }

    if (filters.endDate) {
      query = query.lte('created_at', filters.endDate);
    }

    if (filters.tags && filters.tags.length > 0) {
      query = query.contains('tags', filters.tags);
    }

    // Sorting
    const sortBy = filters.sortBy || 'created_at';
    const sortOrder = filters.sortOrder || 'desc';
    query = query.order(sortBy, { ascending: sortOrder === 'asc' });

    // Pagination
    const limit = filters.limit || 20;
    const offset = filters.offset || 0;
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    return {
      documents: data || [],
      total: count || 0
    };
  }

  /**
   * Get document by ID with full content
   */
  async getDocumentById(id: string): Promise<DocumentWithContent | null> {
    const { data, error } = await supabase
      .from('document')
      .select(`
        *,
        document_content (*),
        document_version (
          version_number,
          changes,
          changed_by,
          changed_at
        ),
        document_compliance (
          compliance_type,
          status,
          checked_by,
          checked_at
        ),
        user:uploaded_by (
          id,
          full_name,
          email,
          department,
          role
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data;
  }

  /**
   * Update document
   */
  async updateDocument(
    id: string,
    updates: Partial<Document>,
    userId: string
  ): Promise<Document | null> {
    // Get current document for version tracking
    const currentDoc = await this.getDocumentById(id);
    if (!currentDoc) return null;

    // Update document
    const { data: updatedDoc, error } = await supabase
      .from('document')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Create version record if significant changes
    if (updates.title || updates.category || updates.status) {
      await this.createVersion(id, currentDoc, updates, userId);
    }

    return updatedDoc;
  }

  /**
   * Delete document
   */
  async deleteDocument(id: string): Promise<void> {
    const { error } = await supabase
      .from('document')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Save document content (OCR results)
   */
  async saveDocumentContent(
    documentId: string,
    content: {
      extracted_text: string;
      language?: string;
      page_count?: number;
      confidence_score?: number;
      entities?: any;
      metadata?: any;
    }
  ): Promise<void> {
    const { error } = await supabase
      .from('document_content')
      .upsert({
        document_id: documentId,
        ...content,
        extracted_at: new Date().toISOString()
      });

    if (error) throw error;
  }

  /**
   * Update document classification
   */
  async updateClassification(
    documentId: string,
    classification: {
      category: string;
      subcategory?: string;
      confidence?: number;
      keywords?: string[];
    }
  ): Promise<void> {
    const { error } = await supabase
      .from('document')
      .update({
        category: classification.category,
        ai_classification: {
          category: classification.category,
          subcategory: classification.subcategory,
          confidence: classification.confidence,
          keywords: classification.keywords
        }
      })
      .eq('id', documentId);

    if (error) throw error;
  }

  /**
   * Track user activity
   */
  async trackActivity(
    userId: string,
    documentId: string,
    action: string
  ): Promise<void> {
    const { error } = await supabase
      .from('user_activity')
      .insert({
        user_id: userId,
        activity_type: action,
        document_id: documentId,
        timestamp: new Date().toISOString()
      });

    if (error) console.error('Failed to track activity:', error);
  }

  /**
   * Create version record
   */
  private async createVersion(
    documentId: string,
    oldDoc: any,
    updates: any,
    userId: string
  ): Promise<void> {
    // Get current version number
    const { data: versions } = await supabase
      .from('document_version')
      .select('version_number')
      .eq('document_id', documentId)
      .order('version_number', { ascending: false })
      .limit(1);

    const versionNumber = versions && versions.length > 0
      ? versions[0].version_number + 1
      : 1;

    const changes = Object.keys(updates)
      .map(key => `${key}: "${oldDoc[key]}" → "${updates[key]}"`)
      .join(', ');

    await supabase
      .from('document_version')
      .insert({
        document_id: documentId,
        version_number: versionNumber,
        changes,
        changed_by: userId,
        changed_at: new Date().toISOString()
      });
  }

  /**
   * Get document statistics
   */
  async getStatistics(userId?: string): Promise<{
    total: number;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    byDepartment: Record<string, number>;
  }> {
    let query = supabase.from('document').select('category, status, department');

    if (userId) {
      query = query.eq('uploaded_by', userId);
    }

    const { data, error } = await query;
    if (error) throw error;

    const stats = {
      total: data?.length || 0,
      byCategory: {} as Record<string, number>,
      byStatus: {} as Record<string, number>,
      byDepartment: {} as Record<string, number>
    };

    data?.forEach(doc => {
      stats.byCategory[doc.category] = (stats.byCategory[doc.category] || 0) + 1;
      stats.byStatus[doc.status] = (stats.byStatus[doc.status] || 0) + 1;
      stats.byDepartment[doc.department] = (stats.byDepartment[doc.department] || 0) + 1;
    });

    return stats;
  }
}

export const documentService = new DocumentService();
```

---

### Fix #3: Implement Storage Service
**File**: `server/src/services/storageService.ts`
**Status**: 🔴 EMPTY FILE
**Impact**: Cannot store uploaded files
**Time**: 1.5 hours

#### Complete Implementation

```typescript
/**
 * Storage Service
 * Handles file upload/download/delete from S3 or Supabase Storage
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { supabase } from '../config/database';
import crypto from 'crypto';
import path from 'path';

const USE_SUPABASE_STORAGE = process.env.USE_SUPABASE_STORAGE === 'true';
const STORAGE_BUCKET = process.env.STORAGE_BUCKET || 'documents';

// S3 Client (for AWS)
const s3Client = new S3Client({
  region: process.env.AWS_REGION || 'ap-south-1',
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

class StorageService {
  /**
   * Upload file to storage
   */
  async uploadFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string,
    folder: string = 'documents'
  ): Promise<string> {
    // Generate unique filename
    const fileExtension = path.extname(originalName);
    const fileName = `${folder}/${Date.now()}-${crypto.randomBytes(8).toString('hex')}${fileExtension}`;

    if (USE_SUPABASE_STORAGE) {
      return this.uploadToSupabase(fileBuffer, fileName, mimeType);
    } else {
      return this.uploadToS3(fileBuffer, fileName, mimeType);
    }
  }

  /**
   * Upload to Supabase Storage
   */
  private async uploadToSupabase(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(fileName, fileBuffer, {
        contentType: mimeType,
        upsert: false,
      });

    if (error) {
      console.error('Supabase upload error:', error);
      throw new Error(`Failed to upload file: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(fileName);

    return publicUrl;
  }

  /**
   * Upload to AWS S3
   */
  private async uploadToS3(
    fileBuffer: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: STORAGE_BUCKET,
      Key: fileName,
      Body: fileBuffer,
      ContentType: mimeType,
    });

    try {
      await s3Client.send(command);

      // Return S3 URL
      return `https://${STORAGE_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${fileName}`;
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new Error('Failed to upload file to S3');
    }
  }

  /**
   * Delete file from storage
   */
  async deleteFile(fileUrl: string): Promise<void> {
    // Extract filename from URL
    const fileName = this.extractFileNameFromUrl(fileUrl);

    if (USE_SUPABASE_STORAGE) {
      await this.deleteFromSupabase(fileName);
    } else {
      await this.deleteFromS3(fileName);
    }
  }

  /**
   * Delete from Supabase Storage
   */
  private async deleteFromSupabase(fileName: string): Promise<void> {
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([fileName]);

    if (error) {
      console.error('Supabase delete error:', error);
      throw new Error(`Failed to delete file: ${error.message}`);
    }
  }

  /**
   * Delete from AWS S3
   */
  private async deleteFromS3(fileName: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: STORAGE_BUCKET,
      Key: fileName,
    });

    try {
      await s3Client.send(command);
    } catch (error) {
      console.error('S3 delete error:', error);
      throw new Error('Failed to delete file from S3');
    }
  }

  /**
   * Get signed URL for private file access
   */
  async getSignedUrl(fileUrl: string, expiresIn: number = 3600): Promise<string> {
    const fileName = this.extractFileNameFromUrl(fileUrl);

    if (USE_SUPABASE_STORAGE) {
      const { data, error } = await supabase.storage
        .from(STORAGE_BUCKET)
        .createSignedUrl(fileName, expiresIn);

      if (error) throw error;
      return data.signedUrl;
    } else {
      const command = new GetObjectCommand({
        Bucket: STORAGE_BUCKET,
        Key: fileName,
      });

      return getSignedUrl(s3Client, command, { expiresIn });
    }
  }

  /**
   * Extract filename from full URL
   */
  private extractFileNameFromUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      const pathname = urlObj.pathname;

      // For Supabase: /storage/v1/object/public/bucket/filename
      if (pathname.includes('/object/public/')) {
        return pathname.split('/object/public/')[1].split('/').slice(1).join('/');
      }

      // For S3: /filename
      return pathname.substring(1);
    } catch (error) {
      console.error('Failed to extract filename from URL:', url);
      throw new Error('Invalid file URL');
    }
  }

  /**
   * Validate file
   */
  validateFile(file: Express.Multer.File): { valid: boolean; error?: string } {
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    const ALLOWED_TYPES = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'text/plain'
    ];

    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: 'File size exceeds 10MB limit' };
    }

    if (!ALLOWED_TYPES.includes(file.mimetype)) {
      return { valid: false, error: 'File type not allowed' };
    }

    return { valid: true };
  }
}

export const storageService = new StorageService();
```

---

### Fix #4: Create Document Routes
**File**: `server/src/routes/documents.ts`
**Status**: 🔴 MISSING (commented out in index.ts)
**Impact**: No document endpoints available
**Time**: 30 minutes

#### Complete Implementation

```typescript
/**
 * Document Routes
 * All document-related API endpoints
 */

import express from 'express';
import multer from 'multer';
import { authenticateToken } from '../middleware/auth';
import * as documentController from '../controllers/documentController';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
      'image/jpg',
      'text/plain'
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOC, DOCX, JPG, PNG, and TXT files are allowed.'));
    }
  },
});

// Document CRUD routes
router.post('/upload', authenticateToken, upload.single('file'), documentController.uploadDocument);
router.post('/batch-upload', authenticateToken, upload.array('files', 10), documentController.batchUploadDocuments);
router.get('/', authenticateToken, documentController.getDocuments);
router.get('/:id', authenticateToken, documentController.getDocumentById);
router.put('/:id', authenticateToken, documentController.updateDocument);
router.delete('/:id', authenticateToken, documentController.deleteDocument);

// Processing routes
router.get('/:id/status', authenticateToken, documentController.getProcessingStatus);
router.post('/:id/reprocess', authenticateToken, documentController.reprocessDocument);

export default router;
```

---

### Fix #5: Uncomment Document Routes in Main Router
**File**: `server/src/routes/index.ts`
**Status**: 🔴 Routes commented out
**Impact**: Document endpoints not mounted
**Time**: 5 minutes

#### Fix

```typescript
import express from 'express';
import authRoutes from './auth';
import analyticsRoutes from './analytics';
import notificationRoutes from './notifications';
import documentRoutes from './documents'; // ✅ Uncomment this

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/notifications', notificationRoutes);
router.use('/documents', documentRoutes); // ✅ Uncomment this

export default router;
```

---

### Fix #6: Implement Search Service
**File**: `server/src/services/searchService.ts`
**Status**: 🔴 EMPTY FILE
**Impact**: Cannot search documents
**Time**: 2 hours

#### Complete Implementation

```typescript
/**
 * Search Service
 * Handles document search with full-text and semantic capabilities
 */

import { supabase } from '../config/database';
import { GoogleGenerativeAI } from '@google/generative-ai';
import type { DocumentWithContent } from '../types/document.types';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface SearchOptions {
  query: string;
  category?: string;
  department?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
  offset?: number;
  useSemanticSearch?: boolean;
}

class SearchService {
  /**
   * Full-text search in documents
   */
  async searchDocuments(options: SearchOptions): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    const {
      query,
      category,
      department,
      startDate,
      endDate,
      limit = 20,
      offset = 0,
      useSemanticSearch = false
    } = options;

    if (useSemanticSearch && process.env.GEMINI_API_KEY) {
      return this.semanticSearch(query, limit, offset);
    }

    // Build query
    let dbQuery = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language,
          confidence_score
        ),
        user:uploaded_by (
          id,
          full_name,
          email
        )
      `, { count: 'exact' });

    // Full-text search on title, filename, and content
    if (query) {
      dbQuery = dbQuery.or(
        `title.ilike.%${query}%,file_name.ilike.%${query}%,document_content.extracted_text.ilike.%${query}%`
      );
    }

    // Apply filters
    if (category) {
      dbQuery = dbQuery.eq('category', category);
    }

    if (department) {
      dbQuery = dbQuery.eq('department', department);
    }

    if (startDate) {
      dbQuery = dbQuery.gte('created_at', startDate);
    }

    if (endDate) {
      dbQuery = dbQuery.lte('created_at', endDate);
    }

    // Pagination
    dbQuery = dbQuery
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    const { data, error, count } = await dbQuery;

    if (error) throw error;

    return {
      documents: data || [],
      total: count || 0
    };
  }

  /**
   * Semantic search using AI embeddings
   */
  async semanticSearch(
    query: string,
    limit: number = 20,
    offset: number = 0
  ): Promise<{
    documents: DocumentWithContent[];
    total: number;
  }> {
    try {
      // Get all documents with content
      const { data: allDocs, error } = await supabase
        .from('document')
        .select(`
          *,
          document_content (
            extracted_text,
            language
          ),
          user:uploaded_by (
            id,
            full_name
          )
        `);

      if (error) throw error;

      // Use Gemini to rank documents by relevance
      const model = genAI.getGenerativeModel({ model: 'gemini-2.0-flash-exp' });

      const prompt = `
You are a document search assistant for KMRL (Kochi Metro Rail Limited).

User query: "${query}"

Available documents:
${allDocs?.slice(0, 50).map((doc: any, i: number) => `
${i + 1}. ${doc.title}
   Content: ${doc.document_content?.[0]?.extracted_text?.substring(0, 500) || 'No content'}
`).join('\n')}

Return a JSON array of document indices (1-based) ranked by relevance to the query.
Only include documents that are relevant (relevance > 50%).
Format: [1, 5, 12, 3]
`;

      const result = await model.generateContent(prompt);
      const response = result.response.text();

      // Parse AI response
      const cleanedResponse = response.replace(/```json|```/g, '').trim();
      const rankedIndices: number[] = JSON.parse(cleanedResponse);

      // Get ranked documents
      const rankedDocs = rankedIndices
        .map(idx => allDocs?.[idx - 1])
        .filter(Boolean)
        .slice(offset, offset + limit);

      return {
        documents: rankedDocs as DocumentWithContent[],
        total: rankedIndices.length
      };
    } catch (error) {
      console.error('Semantic search error:', error);
      // Fallback to regular search
      return this.searchDocuments({ query, limit, offset, useSemanticSearch: false });
    }
  }

  /**
   * Search by tags
   */
  async searchByTags(tags: string[]): Promise<DocumentWithContent[]> {
    const { data, error } = await supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language
        )
      `)
      .contains('tags', tags);

    if (error) throw error;
    return data || [];
  }

  /**
   * Get search suggestions
   */
  async getSearchSuggestions(query: string, limit: number = 5): Promise<string[]> {
    if (query.length < 2) return [];

    const { data, error } = await supabase
      .from('document')
      .select('title')
      .ilike('title', `%${query}%`)
      .limit(limit);

    if (error) throw error;

    return data?.map(d => d.title) || [];
  }

  /**
   * Advanced search with multiple criteria
   */
  async advancedSearch(criteria: {
    title?: string;
    content?: string;
    category?: string[];
    department?: string[];
    uploadedBy?: string[];
    status?: string[];
    tags?: string[];
    dateRange?: { start: string; end: string };
    fileType?: string[];
    minConfidence?: number;
  }): Promise<DocumentWithContent[]> {
    let query = supabase
      .from('document')
      .select(`
        *,
        document_content (
          extracted_text,
          language,
          confidence_score
        ),
        user:uploaded_by (
          id,
          full_name
        )
      `);

    if (criteria.title) {
      query = query.ilike('title', `%${criteria.title}%`);
    }

    if (criteria.category && criteria.category.length > 0) {
      query = query.in('category', criteria.category);
    }

    if (criteria.department && criteria.department.length > 0) {
      query = query.in('department', criteria.department);
    }

    if (criteria.uploadedBy && criteria.uploadedBy.length > 0) {
      query = query.in('uploaded_by', criteria.uploadedBy);
    }

    if (criteria.status && criteria.status.length > 0) {
      query = query.in('status', criteria.status);
    }

    if (criteria.tags && criteria.tags.length > 0) {
      query = query.contains('tags', criteria.tags);
    }

    if (criteria.dateRange) {
      query = query
        .gte('created_at', criteria.dateRange.start)
        .lte('created_at', criteria.dateRange.end);
    }

    if (criteria.fileType && criteria.fileType.length > 0) {
      query = query.in('file_type', criteria.fileType);
    }

    const { data, error } = await query;

    if (error) throw error;

    // Filter by content if specified
    let results = data || [];
    if (criteria.content) {
      results = results.filter((doc: any) =>
        doc.document_content?.[0]?.extracted_text?.toLowerCase().includes(criteria.content!.toLowerCase())
      );
    }

    // Filter by confidence score
    if (criteria.minConfidence) {
      results = results.filter((doc: any) =>
        (doc.document_content?.[0]?.confidence_score || 0) >= criteria.minConfidence!
      );
    }

    return results;
  }
}

export const searchService = new SearchService();
```

---

### Fix #7: Create Search Routes
**File**: `server/src/routes/search.ts`
**Status**: 🔴 MISSING
**Impact**: No search endpoints
**Time**: 20 minutes

#### Complete Implementation

```typescript
/**
 * Search Routes
 * Document search endpoints
 */

import express from 'express';
import { authenticateToken } from '../middleware/auth';
import { searchService } from '../services/searchService';
import type { AuthRequest } from '../types';

const router = express.Router();

/**
 * Basic search
 * GET /api/search?q=query&category=ENGINEERING&limit=20
 */
router.get('/', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const {
      q,
      query,
      category,
      department,
      startDate,
      endDate,
      limit,
      offset,
      semantic
    } = req.query;

    const searchQuery = (q || query) as string;

    if (!searchQuery) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const results = await searchService.searchDocuments({
      query: searchQuery,
      category: category as string,
      department: department as string,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : 20,
      offset: offset ? parseInt(offset as string) : 0,
      useSemanticSearch: semantic === 'true'
    });

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Semantic search
 * GET /api/search/semantic?q=find all safety documents
 */
router.get('/semantic', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { q, query, limit, offset } = req.query;
    const searchQuery = (q || query) as string;

    if (!searchQuery) {
      return res.status(400).json({
        success: false,
        error: 'Search query is required'
      });
    }

    const results = await searchService.semanticSearch(
      searchQuery,
      limit ? parseInt(limit as string) : 20,
      offset ? parseInt(offset as string) : 0
    );

    res.json({
      success: true,
      data: results
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Search suggestions
 * GET /api/search/suggestions?q=saf
 */
router.get('/suggestions', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { q, query } = req.query;
    const searchQuery = (q || query) as string;

    const suggestions = await searchService.getSearchSuggestions(searchQuery);

    res.json({
      success: true,
      data: { suggestions }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Advanced search
 * POST /api/search/advanced
 */
router.post('/advanced', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const results = await searchService.advancedSearch(req.body);

    res.json({
      success: true,
      data: { documents: results, total: results.length }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * Search by tags
 * POST /api/search/tags
 */
router.post('/tags', authenticateToken, async (req: AuthRequest, res, next) => {
  try {
    const { tags } = req.body;

    if (!tags || !Array.isArray(tags) || tags.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Tags array is required'
      });
    }

    const results = await searchService.searchByTags(tags);

    res.json({
      success: true,
      data: { documents: results, total: results.length }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
```

**Also add to `server/src/routes/index.ts`**:
```typescript
import searchRoutes from './search';
router.use('/search', searchRoutes);
```

---

### Fix #8: Fix Environment Variable Mismatch
**File**: `server/src/config/database.ts`
**Status**: 🔴 Using wrong env variable name
**Impact**: Database connection may fail
**Time**: 5 minutes

#### Fix

```typescript
// BEFORE (wrong)
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

// AFTER (correct)
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
```

---

### Fix #9: Add Error Handling Middleware
**File**: `server/src/middleware/errorHandler.ts`
**Status**: 🔴 MISSING
**Impact**: Unhandled errors crash server
**Time**: 30 minutes

#### Complete Implementation

```typescript
/**
 * Error Handling Middleware
 * Centralized error handling for all routes
 */

import { Request, Response, NextFunction } from 'express';

export class ApiError extends Error {
  statusCode: number;
  isOperational: boolean;

  constructor(statusCode: number, message: string, isOperational = true) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;
    Error.captureStackTrace(this, this.constructor);
  }
}

export const errorHandler = (
  err: Error | ApiError,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let isOperational = false;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    isOperational = err.isOperational;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = err.message;
  } else if (err.name === 'UnauthorizedError') {
    statusCode = 401;
    message = 'Unauthorized';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = `File upload error: ${err.message}`;
  }

  // Log error (but not operational errors)
  if (!isOperational || statusCode >= 500) {
    console.error('Error:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      ip: req.ip,
    });
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
};

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: `Route ${req.method} ${req.url} not found`
  });
};
```

**Add to `server/src/index.ts`**:
```typescript
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

// ... after all routes
app.use(notFoundHandler);
app.use(errorHandler);
```

---

### Fix #10: Fix CORS Configuration
**File**: `server/src/index.ts`
**Status**: 🟡 Incomplete CORS setup
**Impact**: Frontend API calls may fail
**Time**: 10 minutes

#### Fix

```typescript
// BEFORE
app.use(cors());

// AFTER
app.use(cors({
  origin: [
    'http://localhost:3000',
    'http://localhost:3001',
    process.env.FRONTEND_URL || 'https://your-vercel-domain.vercel.app'
  ].filter(Boolean),
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400 // 24 hours
}));

// Handle preflight requests
app.options('*', cors());
```

---

### Fix #11: Connect AI Services to Upload Flow
**File**: `server/src/services/aiProcessingService.ts`
**Status**: 🟡 Not integrated with upload
**Impact**: AI features don't work automatically
**Time**: Already implemented in Fix #1

✅ This is handled by the document controller implementation (Fix #1)

---

### Fix #12: Add JWT Secret Validation
**File**: `server/src/middleware/auth.ts`
**Status**: 🟡 No fallback for missing JWT_SECRET
**Impact**: Auth fails silently
**Time**: 5 minutes

#### Fix

```typescript
// At the top of auth.ts
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  console.error('❌ CRITICAL: JWT_SECRET environment variable is not set!');
  process.exit(1);
}

// Later in authenticateToken
const secret = new TextEncoder().encode(JWT_SECRET);
```

---

## 🟡 P1 (High) - Impacts Judging

### Fix #13: Uncomment Auth Middleware in Notification Routes
**File**: `server/src/routes/notifications.ts`
**Status**: 🟡 Security vulnerability
**Impact**: Anyone can access notifications
**Time**: 2 minutes

#### Fix
Find all commented `authenticateToken` and uncomment them:
```typescript
// BEFORE
router.get('/', /* authenticateToken, */ getNotifications);

// AFTER
router.get('/', authenticateToken, getNotifications);
```

---

### Fix #14: Add Request Validation
**File**: `server/src/middleware/validation.ts`
**Status**: 🟡 MISSING
**Impact**: Invalid data can reach database
**Time**: 1 hour

#### Implementation

```typescript
import { Request, Response, NextFunction } from 'express';
import { z, ZodSchema } from 'zod';

export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Validation failed',
          details: error.errors
        });
      }
      next(error);
    }
  };
};

// Document upload validation
export const uploadDocumentSchema = z.object({
  body: z.object({
    title: z.string().min(3).max(255),
    category: z.enum(['ENGINEERING', 'MAINTENANCE', 'SAFETY', 'FINANCIAL', 'REGULATORY', 'HR', 'LEGAL', 'OPERATIONAL']),
    department: z.string().min(2),
    tags: z.string().optional(),
    metadata: z.string().optional()
  })
});
```

**Usage in routes**:
```typescript
router.post('/upload',
  authenticateToken,
  upload.single('file'),
  validate(uploadDocumentSchema),
  documentController.uploadDocument
);
```

---

### Fix #15-20: See BACKEND_AUDIT_REPORT.md for remaining P1/P2 fixes

---

## 🚀 Quick Fixes Script

Create `server/scripts/apply-fixes.sh`:

```bash
#!/bin/bash

echo "🔧 Applying critical fixes to DataTrack backend..."

# Fix #5: Uncomment document routes
echo "✅ Uncommenting document routes..."
sed -i "s|// import documentRoutes|import documentRoutes|g" server/src/routes/index.ts
sed -i "s|// router.use('/documents'|router.use('/documents'|g" server/src/routes/index.ts

# Fix #8: Fix environment variable
echo "✅ Fixing environment variable..."
sed -i "s|SUPABASE_SERVICE_KEY|SUPABASE_SERVICE_ROLE_KEY|g" server/src/config/database.ts

# Fix #13: Uncomment auth middleware
echo "✅ Uncommenting auth middleware in notifications..."
sed -i "s|/\\* authenticateToken, \\*/|authenticateToken,|g" server/src/routes/notifications.ts

echo "✅ Quick fixes applied! Now implement the remaining services."
echo "⚠️  Still need to create:"
echo "   - documentController.ts"
echo "   - documentService.ts"
echo "   - storageService.ts"
echo "   - searchService.ts"
echo "   - documents.ts routes"
echo "   - search.ts routes"
```

---

## ✅ Testing After Fixes

### 1. Test Document Upload
```bash
# Create test file
echo "Test document content" > test.txt

# Upload document
curl -X POST http://localhost:8000/api/documents/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test.txt" \
  -F "title=Test Document" \
  -F "category=ENGINEERING" \
  -F "department=Engineering"
```

### 2. Test Search
```bash
# Basic search
curl "http://localhost:8000/api/search?q=engineering" \
  -H "Authorization: Bearer YOUR_TOKEN"

# Semantic search
curl "http://localhost:8000/api/search/semantic?q=find safety documents" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 3. Test AI Processing
```bash
# Check processing status
curl "http://localhost:8000/api/documents/{document_id}/status" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### 4. Integration Test Script
Create `server/scripts/test-fixes.ts`:

```typescript
import { apiClient } from '../../client/services/api-client';

async function testAllFixes() {
  console.log('🧪 Testing all fixes...\n');

  // Test 1: Login
  console.log('1. Testing authentication...');
  const { token } = await apiClient.auth.login({
    email: 'admin@kmrl.gov.in',
    password: 'Admin@123'
  });
  console.log('✅ Authentication works\n');

  // Test 2: Upload
  console.log('2. Testing document upload...');
  const testFile = new File(['Test content'], 'test.txt', { type: 'text/plain' });
  const { document } = await apiClient.documents.upload(testFile, {
    title: 'Test Document',
    category: 'ENGINEERING',
    department: 'Engineering'
  });
  console.log('✅ Upload works. Document ID:', document.id, '\n');

  // Test 3: Search
  console.log('3. Testing search...');
  const searchResults = await apiClient.search.search({ query: 'test' });
  console.log('✅ Search works. Found:', searchResults.total, 'documents\n');

  // Test 4: AI Processing
  console.log('4. Testing AI processing status...');
  const status = await apiClient.documents.status(document.id);
  console.log('✅ AI processing:', status.status, '\n');

  console.log('🎉 All tests passed!');
}

testAllFixes().catch(console.error);
```

---

## 📊 Fix Priority Summary

| Priority | Issues | Est. Time | Impact |
|----------|--------|-----------|--------|
| **P0** | 12 | 12 hours | Blocks demo completely |
| **P1** | 8 | 4 hours | Reduces demo quality |
| **P2** | 6 | 2 hours | Nice to have |
| **Total** | 26 | 18 hours | Full fix |

---

## 🎯 Minimum Viable Demo (6 hours)

Focus on these fixes only:

1. ✅ Fix #1: Document Upload Controller (2h)
2. ✅ Fix #2: Document Service (2h)
3. ✅ Fix #3: Storage Service (1.5h)
4. ✅ Fix #4: Document Routes (30min)
5. ✅ Fix #5: Uncomment routes (5min)
6. ✅ Fix #10: CORS (10min)

**Result**: Working document upload + AI processing for demo

---

## 🚨 Before Demo Checklist

- [ ] All P0 fixes applied and tested
- [ ] Backend starts without errors
- [ ] Can upload document successfully
- [ ] AI processing extracts text
- [ ] Search returns results
- [ ] Notifications appear
- [ ] Analytics dashboard loads
- [ ] CORS allows frontend calls
- [ ] JWT authentication works
- [ ] Error handling doesn't crash server

---

**Last Updated**: November 24, 2025
**Status**: Ready for implementation
**Next Step**: Start with Fix #1 (Document Controller)

**For Questions**: See INTEGRATION_GUIDE.md or BACKEND_AUDIT_REPORT.md
