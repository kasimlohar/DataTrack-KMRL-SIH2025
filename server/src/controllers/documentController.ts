/**
 * Document Controller
 * Handles all document-related HTTP requests
 *
 * Features:
 * - Single and batch file upload
 * - Document CRUD operations
 * - AI processing orchestration
 * - Real-time notifications
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import { NextFunction, Response } from 'express';
import { aiProcessingService } from '../services/aiProcessingService';
import { documentService } from '../services/documentService';
import { notificationService } from '../services/notificationService';
import { storageService } from '../services/storageService';
import type { AuthRequest } from '../types';

/**
 * Upload a single document
 * POST /api/documents/upload
 *
 * @param req - Express request with file and user
 * @param res - Express response
 * @param next - Express next function
 */
export const uploadDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Validate file exists
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'No file uploaded. Please select a file.'
      });
    }

    // 2. Validate user authentication
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Please login.'
      });
    }

    // 3. Extract metadata from request body
    const { title, category, department, tags, metadata } = req.body;

    // 4. Validate required fields
    if (!title || !category) {
      return res.status(400).json({
        success: false,
        error: 'Title and category are required fields.'
      });
    }

    console.log(`📤 Upload started: ${title} by user ${req.user.id}`);

    // 5. Validate file type and size
    const fileValidation = storageService.validateFile(req.file);
    if (!fileValidation.valid) {
      return res.status(400).json({
        success: false,
        error: fileValidation.error
      });
    }

    // 6. Upload file to storage (S3 or Supabase)
    console.log(`☁️ Uploading file to storage: ${req.file.originalname}`);
    const fileUrl = await storageService.uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      'documents'
    );
    console.log(`✅ File uploaded successfully: ${fileUrl}`);

    // 7. Create document record in database
    const document = await documentService.createDocument({
      title,
      file_name: req.file.originalname,
      file_type: req.file.mimetype,
      file_size: req.file.size,
      file_url: fileUrl,
      category,
      department: department || req.user.department || 'General',
      uploaded_by: req.user.id,
      status: 'PENDING',
      tags: tags ? JSON.parse(tags) : [],
      metadata: metadata ? JSON.parse(metadata) : {},
    });

    console.log(`📄 Document record created: ${document.id}`);

    // 8. Start AI processing asynchronously (non-blocking)
    aiProcessingService.processDocument(document.id, {
      performOCR: true,
      performClassification: true,
      performExtraction: true,
      language: 'auto'
    }).catch(error => {
      console.error(`❌ AI processing failed for document ${document.id}:`, error);
      // Don't throw - processing failure shouldn't block upload response
    });

    console.log(`🤖 AI processing started for document: ${document.id}`);

    // 9. Send notification to user (asynchronously)
    notificationService.sendNotification({
      userId: req.user.id,
      type: 'success',
      title: 'Document Uploaded Successfully',
      message: `Your document "${title}" has been uploaded and is being processed by AI.`,
      category: 'document_processing',
      priority: 'normal',
      documentId: document.id,
      actionUrl: `/documents/${document.id}`,
      actionLabel: 'View Document'
    }).catch(error => {
      console.error('Failed to send notification:', error);
      // Don't throw - notification failure shouldn't block response
    });

    // 10. Return success response
    res.status(201).json({
      success: true,
      data: {
        document,
        message: 'Document uploaded successfully. AI processing started.'
      }
    });

  } catch (error) {
    console.error('❌ Upload error:', error);
    next(error);
  }
};

/**
 * Upload multiple documents in batch
 * POST /api/documents/batch-upload
 *
 * @param req - Express request with files array
 * @param res - Express response
 * @param next - Express next function
 */
export const batchUploadDocuments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    // 1. Validate files array
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No files uploaded. Please select at least one file.'
      });
    }

    // 2. Validate authentication
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized. Please login.'
      });
    }

    console.log(`📤 Batch upload started: ${req.files.length} files by user ${req.user.id}`);

    const { category, department } = req.body;
    const uploadedDocuments = [];
    const failedUploads = [];

    // 3. Process each file
    for (const file of req.files) {
      try {
        console.log(`📄 Processing file: ${file.originalname}`);

        // Validate file
        const fileValidation = storageService.validateFile(file);
        if (!fileValidation.valid) {
          failedUploads.push({
            filename: file.originalname,
            error: fileValidation.error || 'Invalid file'
          });
          continue;
        }

        // Upload to storage
        const fileUrl = await storageService.uploadFile(
          file.buffer,
          file.originalname,
          file.mimetype,
          'documents'
        );

        // Create document record
        const document = await documentService.createDocument({
          title: file.originalname.replace(/\.[^/.]+$/, ''), // Remove extension
          file_name: file.originalname,
          file_type: file.mimetype,
          file_size: file.size,
          file_url: fileUrl,
          category: category || 'GENERAL',
          department: department || req.user.department || 'General',
          uploaded_by: req.user.id,
          status: 'PENDING',
          tags: [],
          metadata: {},
        });

        uploadedDocuments.push(document);

        // Start AI processing (async)
        aiProcessingService.processDocument(document.id).catch(error => {
          console.error(`❌ AI processing failed for ${document.id}:`, error);
        });

      } catch (error) {
        console.error(`❌ Failed to upload ${file.originalname}:`, error);
        failedUploads.push({
          filename: file.originalname,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
      }
    }

    console.log(`✅ Batch upload completed: ${uploadedDocuments.length} succeeded, ${failedUploads.length} failed`);

    // 4. Send batch notification
    if (uploadedDocuments.length > 0) {
      notificationService.sendNotification({
        userId: req.user.id,
        type: uploadedDocuments.length === req.files.length ? 'success' : 'warning',
        title: 'Batch Upload Completed',
        message: `${uploadedDocuments.length} documents uploaded successfully. ${failedUploads.length} failed.`,
        category: 'upload',
        priority: failedUploads.length > 0 ? 'high' : 'normal'
      }).catch((error: Error) => {
        console.error('Failed to send notification:', error);
      });
    }

    // 5. Return results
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
    console.error('❌ Batch upload error:', error);
    next(error);
  }
};

/**
 * Get all documents with filtering and pagination
 * GET /api/documents
 *
 * @param req - Express request with query params
 * @param res - Express response
 * @param next - Express next function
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

    console.log(`📋 Fetching documents with filters:`, { category, department, status });

    const result = await documentService.getDocuments({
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
      data: result
    });

  } catch (error) {
    console.error('❌ Get documents error:', error);
    next(error);
  }
};

/**
 * Get single document by ID with full details
 * GET /api/documents/:id
 *
 * @param req - Express request with document ID
 * @param res - Express response
 * @param next - Express next function
 */
export const getDocumentById = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    console.log(`📄 Fetching document: ${id}`);

    const document = await documentService.getDocumentById(id);

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Track user activity (view)
    if (req.user) {
      await documentService.trackActivity(req.user.id, id, 'VIEW');
    }

    res.json({
      success: true,
      data: document
    });

  } catch (error) {
    console.error('❌ Get document error:', error);
    next(error);
  }
};

/**
 * Update document metadata
 * PUT /api/documents/:id
 *
 * @param req - Express request with document ID and updates
 * @param res - Express response
 * @param next - Express next function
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

    console.log(`✏️ Updating document ${id}:`, updates);

    const document = await documentService.updateDocument(id, updates, req.user.id);

    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Track update activity
    await documentService.trackActivity(req.user.id, id, 'UPDATE');

    res.json({
      success: true,
      data: document
    });

  } catch (error) {
    console.error('❌ Update document error:', error);
    next(error);
  }
};

/**
 * Delete document and its file
 * DELETE /api/documents/:id
 *
 * @param req - Express request with document ID
 * @param res - Express response
 * @param next - Express next function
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

    console.log(`🗑️ Deleting document: ${id}`);

    // Get document to access file URL
    const document = await documentService.getDocumentById(id);
    if (!document) {
      return res.status(404).json({
        success: false,
        error: 'Document not found'
      });
    }

    // Delete file from storage
    try {
      await storageService.deleteFile(document.file_url);
      console.log(`✅ File deleted from storage: ${document.file_url}`);
    } catch (error) {
      console.error('⚠️ Failed to delete file from storage:', error);
      // Continue with database deletion even if storage delete fails
    }

    // Delete from database
    await documentService.deleteDocument(id);

    // Track deletion activity
    await documentService.trackActivity(req.user.id, id, 'DELETE');

    res.json({
      success: true,
      message: 'Document deleted successfully'
    });

  } catch (error) {
    console.error('❌ Delete document error:', error);
    next(error);
  }
};

/**
 * Get document processing status
 * GET /api/documents/:id/status
 *
 * @param req - Express request with document ID
 * @param res - Express response
 * @param next - Express next function
 */
export const getProcessingStatus = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;

    console.log(`🔍 Checking processing status for document: ${id}`);

    const status = await aiProcessingService.getProcessingStatus(id);

    res.json({
      success: true,
      data: status
    });

  } catch (error) {
    console.error('❌ Get status error:', error);
    next(error);
  }
};

/**
 * Trigger document reprocessing
 * POST /api/documents/:id/reprocess
 *
 * @param req - Express request with document ID and options
 * @param res - Express response
 * @param next - Express next function
 */
export const reprocessDocument = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const { id } = req.params;
    const options = req.body;

    console.log(`🔄 Reprocessing document: ${id}`);

    const result = await aiProcessingService.processDocument(id, options);

    // Track reprocess activity
    if (req.user) {
      await documentService.trackActivity(req.user.id, id, 'REPROCESS');
    }

    res.json({
      success: true,
      data: result,
      message: 'Document reprocessing started'
    });

  } catch (error) {
    console.error('❌ Reprocess error:', error);
    next(error);
  }
};
