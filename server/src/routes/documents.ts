/**
 * Document Routes
 * All document-related API endpoints
 *
 * Endpoints:
 * - POST /upload - Upload single document
 * - POST /batch-upload - Upload multiple documents
 * - GET / - List documents with filters
 * - GET /:id - Get single document
 * - PUT /:id - Update document
 * - DELETE /:id - Delete document
 * - GET /:id/status - Get processing status
 * - POST /:id/reprocess - Trigger reprocessing
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

import express from 'express';
import multer from 'multer';
import * as documentController from '../controllers/documentController';
import { authenticateToken } from '../middleware/auth';

const router = express.Router();

// ============================================================================
// MULTER CONFIGURATION
// ============================================================================

// Configure multer for file uploads
const upload = multer({
  // Use memory storage for direct upload to S3/Supabase
  storage: multer.memoryStorage(),

  // File size limit: 10MB
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB in bytes
    files: 10, // Max 10 files in batch upload
  },

  // File filter for allowed types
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
      cb(new Error(`Invalid file type: ${file.mimetype}. Allowed types: PDF, DOC, DOCX, JPG, PNG, TXT.`));
    }
  },
});

// ============================================================================
// DOCUMENT ROUTES
// ============================================================================

/**
 * Upload single document
 * POST /api/documents/upload
 *
 * Body (multipart/form-data):
 * - file: File (required)
 * - title: string (required)
 * - category: string (required) - ENGINEERING, SAFETY, etc.
 * - department: string (optional)
 * - tags: JSON string array (optional)
 * - metadata: JSON object (optional)
 */
router.post(
  '/upload',
  authenticateToken,
  upload.single('file'),
  documentController.uploadDocument
);

/**
 * Upload multiple documents
 * POST /api/documents/batch-upload
 *
 * Body (multipart/form-data):
 * - files: File[] (required, max 10 files)
 * - category: string (optional, applied to all)
 * - department: string (optional, applied to all)
 */
router.post(
  '/batch-upload',
  authenticateToken,
  upload.array('files', 10),
  documentController.batchUploadDocuments
);

/**
 * List documents with filters
 * GET /api/documents
 *
 * Query params:
 * - category: string (optional)
 * - department: string (optional)
 * - status: string (optional)
 * - uploadedBy: string (optional)
 * - search: string (optional) - searches title and filename
 * - startDate: ISO date string (optional)
 * - endDate: ISO date string (optional)
 * - tags: comma-separated string (optional)
 * - limit: number (default: 20)
 * - offset: number (default: 0)
 * - sortBy: string (default: created_at)
 * - sortOrder: 'asc' | 'desc' (default: desc)
 */
router.get(
  '/',
  authenticateToken,
  documentController.getDocuments
);

/**
 * Get single document by ID
 * GET /api/documents/:id
 *
 * Returns document with:
 * - Full metadata
 * - Extracted content (OCR results)
 * - Version history
 * - Compliance data
 * - Uploader info
 */
router.get(
  '/:id',
  authenticateToken,
  documentController.getDocumentById
);

/**
 * Update document metadata
 * PUT /api/documents/:id
 *
 * Body (JSON):
 * - title: string (optional)
 * - category: string (optional)
 * - department: string (optional)
 * - status: string (optional)
 * - tags: string[] (optional)
 * - metadata: object (optional)
 */
router.put(
  '/:id',
  authenticateToken,
  documentController.updateDocument
);

/**
 * Delete document
 * DELETE /api/documents/:id
 *
 * Deletes:
 * - File from storage (S3/Supabase)
 * - Database record
 * - Related records (cascading)
 */
router.delete(
  '/:id',
  authenticateToken,
  documentController.deleteDocument
);

/**
 * Get document processing status
 * GET /api/documents/:id/status
 *
 * Returns:
 * - OCR status and results
 * - Classification status
 * - Entity extraction status
 * - Overall processing progress
 */
router.get(
  '/:id/status',
  authenticateToken,
  documentController.getProcessingStatus
);

/**
 * Trigger document reprocessing
 * POST /api/documents/:id/reprocess
 *
 * Body (JSON):
 * - performOCR: boolean (optional, default: true)
 * - performClassification: boolean (optional, default: true)
 * - performExtraction: boolean (optional, default: true)
 * - language: string (optional, default: 'auto')
 */
router.post(
  '/:id/reprocess',
  authenticateToken,
  documentController.reprocessDocument
);

// ============================================================================
// ERROR HANDLING
// ============================================================================

// Multer error handler (must be after routes)
router.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: 'File too large. Maximum size is 10MB.'
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files. Maximum is 10 files per batch.'
      });
    }
    return res.status(400).json({
      success: false,
      error: `Upload error: ${err.message}`
    });
  }
  next(err);
});

export default router;
