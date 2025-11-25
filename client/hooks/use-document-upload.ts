/**
 * Document Upload Hook - DataTrack
 *
 * Custom React hook for document upload with comprehensive features:
 * - Single and batch uploads
 * - Real-time progress tracking
 * - Toast notifications (sonner)
 * - Type-safe callbacks
 * - Error handling following DataTrack patterns
 * - Integration with apiClient from lib/api.ts
 *
 * @example
 * ```typescript
 * const { uploadDocument, uploadMultiple, uploading, progress } = useDocumentUpload();
 *
 * // Single upload
 * await uploadDocument(file, {
 *   title: 'Safety Report',
 *   category: DocumentCategory.SAFETY,
 *   onSuccess: (response) => console.log('Uploaded:', response.document.id)
 * });
 *
 * // Batch upload
 * await uploadMultiple(files, {
 *   default_category: DocumentCategory.ENGINEERING,
 *   onSuccess: (response) => console.log('Uploaded:', response.successful)
 * });
 * ```
 *
 * @author DataTrack Team
 * @date November 25, 2025
 * @version 2.0
 */

'use client';

import { apiClient, ApiError } from '@/lib/api';
import type {
  BatchUploadResponse,
  Department,
  DocumentCategory,
  UploadDocumentResponse,
} from '@/types/api';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

/**
 * Options for single document upload
 */
export interface UploadDocumentOptions {
  title?: string;
  category?: DocumentCategory;
  department?: Department;
  tags?: string[];
  metadata?: Record<string, any>;
  onSuccess?: (response: UploadDocumentResponse) => void;
  onError?: (error: ApiError) => void;
  onProgress?: (progress: number) => void;
}

/**
 * Options for batch document upload
 */
export interface UploadMultipleOptions {
  default_category?: DocumentCategory;
  default_department?: Department;
  onSuccess?: (response: BatchUploadResponse) => void;
  onError?: (error: ApiError) => void;
  onProgress?: (progress: number) => void;
}

/**
 * Internal upload state
 */
interface UploadState {
  uploading: boolean;
  progress: number;
  error: ApiError | null;
  data: UploadDocumentResponse | BatchUploadResponse | null;
}

/**
 * Return type of the useDocumentUpload hook
 */
export interface UseDocumentUploadReturn {
  // Upload functions
  uploadDocument: (file: File, options?: UploadDocumentOptions) => Promise<UploadDocumentResponse | null>;
  uploadMultiple: (files: File[], options?: UploadMultipleOptions) => Promise<BatchUploadResponse | null>;
  reset: () => void;

  // State
  uploading: boolean;
  progress: number;
  error: ApiError | null;
  data: UploadDocumentResponse | BatchUploadResponse | null;
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Custom hook for document upload with progress tracking and error handling
 *
 * Features:
 * - Single file upload with metadata
 * - Batch file upload
 * - Real-time progress tracking (0-100)
 * - Toast notifications for success/error
 * - Type-safe callbacks
 * - Automatic error handling following DataTrack patterns
 *
 * @returns {UseDocumentUploadReturn} Upload functions and state
 */
export function useDocumentUpload(): UseDocumentUploadReturn {
  // State management
  const [state, setState] = useState<UploadState>({
    uploading: false,
    progress: 0,
    error: null,
    data: null,
  });

  /**
   * Upload a single document with metadata
   *
   * @param file - File to upload
   * @param options - Upload options including metadata and callbacks
   * @returns Promise resolving to upload response or null on error
   */
  const uploadDocument = useCallback(async (
    file: File,
    options: UploadDocumentOptions = {}
  ): Promise<UploadDocumentResponse | null> => {
    // Reset state and start upload
    setState({ uploading: true, progress: 0, error: null, data: null });

    try {
      // Validate file
      if (!file) {
        throw new ApiError('No file provided', 'VALIDATION_ERROR', 400);
      }

      // Prepare metadata from options
      const metadata: Omit<UploadDocumentOptions, 'onSuccess' | 'onError' | 'onProgress'> = {
        title: options.title,
        category: options.category,
        department: options.department,
        tags: options.tags,
        metadata: options.metadata,
      };

      // Upload with progress tracking
      const response = await apiClient.documents.upload(
        file,
        metadata,
        (progress: number) => {
          setState(prev => ({ ...prev, progress }));
          options.onProgress?.(progress);
        }
      );

      // Success state update
      setState({
        uploading: false,
        progress: 100,
        error: null,
        data: response,
      });

      // Success notification
      toast.success('Document uploaded successfully!', {
        description: `${file.name} has been uploaded and is being processed.`,
      });

      // Success callback
      options.onSuccess?.(response);

      return response;

    } catch (error) {
      // Error handling following DataTrack patterns
      const apiError = error instanceof ApiError
        ? error
        : new ApiError(
          error instanceof Error ? error.message : 'Upload failed',
          'UPLOAD_ERROR',
          500
        );

      console.error('Document upload failed:', {
        fileName: file.name,
        fileSize: file.size,
        error: apiError,
      });

      // Error state update
      setState({
        uploading: false,
        progress: 0,
        error: apiError,
        data: null,
      });

      // Error notification
      toast.error('Failed to upload document', {
        description: apiError.message || 'Please try again or contact support.',
      });

      // Error callback
      options.onError?.(apiError);

      return null;
    }
  }, []);

  /**
   * Upload multiple documents in batch
   *
   * @param files - Array of files to upload
   * @param options - Batch upload options including default metadata and callbacks
   * @returns Promise resolving to batch upload response or null on error
   */
  const uploadMultiple = useCallback(async (
    files: File[],
    options: UploadMultipleOptions = {}
  ): Promise<BatchUploadResponse | null> => {
    // Reset state and start upload
    setState({ uploading: true, progress: 0, error: null, data: null });

    try {
      // Validate files
      if (!files || files.length === 0) {
        throw new ApiError('No files provided', 'VALIDATION_ERROR', 400);
      }

      // Prepare metadata from options
      const metadata: Omit<UploadMultipleOptions, 'onSuccess' | 'onError' | 'onProgress'> = {
        default_category: options.default_category,
        default_department: options.default_department,
      };

      // Upload batch with progress tracking
      const response = await apiClient.documents.batchUpload(
        files,
        metadata,
        (progress: number) => {
          setState(prev => ({ ...prev, progress }));
          options.onProgress?.(progress);
        }
      );

      // Success state update
      setState({
        uploading: false,
        progress: 100,
        error: null,
        data: response,
      });

      // Success notification with details
      const hasFailures = response.failed > 0;
      const message = hasFailures
        ? `${response.successful} of ${files.length} documents uploaded`
        : `All ${response.successful} documents uploaded successfully!`;

      const description = hasFailures
        ? `${response.failed} upload(s) failed. Check the errors for details.`
        : 'Documents are being processed and will be available shortly.';

      if (hasFailures) {
        toast.warning(message, { description });
      } else {
        toast.success(message, { description });
      }

      // Success callback
      options.onSuccess?.(response);

      return response;

    } catch (error) {
      // Error handling following DataTrack patterns
      const apiError = error instanceof ApiError
        ? error
        : new ApiError(
          error instanceof Error ? error.message : 'Batch upload failed',
          'UPLOAD_ERROR',
          500
        );

      console.error('Batch upload failed:', {
        fileCount: files.length,
        error: apiError,
      });

      // Error state update
      setState({
        uploading: false,
        progress: 0,
        error: apiError,
        data: null,
      });

      // Error notification
      toast.error('Failed to upload documents', {
        description: apiError.message || 'Please try again or contact support.',
      });

      // Error callback
      options.onError?.(apiError);

      return null;
    }
  }, []);

  /**
   * Reset upload state to initial values
   */
  const reset = useCallback(() => {
    setState({
      uploading: false,
      progress: 0,
      error: null,
      data: null,
    });
  }, []);

  // Return hook interface
  return {
    // Functions
    uploadDocument,
    uploadMultiple,
    reset,

    // State
    uploading: state.uploading,
    progress: state.progress,
    error: state.error,
    data: state.data,
  };
}

// ============================================================================
// EXPORT
// ============================================================================

export default useDocumentUpload;
