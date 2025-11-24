/**
 * Document Upload Hook - DataTrack
 *
 * Provides document upload functionality with:
 * - Progress tracking
 * - Error handling
 * - Success callbacks
 * - Batch upload support
 *
 * @author DataTrack Team
 * @date November 24, 2025
 */

'use client';

import apiClient, { ApiError } from '@/lib/api';
import type { UploadDocumentResponse } from '@/types/api';
import { useState } from 'react';
import { toast } from 'sonner';

// ============================================================================
// TYPES
// ============================================================================

interface UploadOptions {
  title?: string;
  category?: string;
  department?: string;
  priority?: number;
  onSuccess?: (response: UploadDocumentResponse) => void;
  onError?: (error: ApiError) => void;
  onProgress?: (progress: number) => void;
}

interface UploadState {
  uploading: boolean;
  progress: number;
  error: ApiError | null;
  data: UploadDocumentResponse | null;
}

// ============================================================================
// HOOK
// ============================================================================

export function useDocumentUpload() {
  const [state, setState] = useState<UploadState>({
    uploading: false,
    progress: 0,
    error: null,
    data: null,
  });

  /**
   * Upload a single document
   */
  const uploadDocument = async (
    file: File,
    options: UploadOptions = {}
  ): Promise<UploadDocumentResponse | null> => {
    setState({ uploading: true, progress: 0, error: null, data: null });

    try {
      // Prepare metadata
      const metadata: any = {};
      if (options.title) metadata.title = options.title;
      if (options.category) metadata.category = options.category;
      if (options.department) metadata.department = options.department;
      if (options.priority) metadata.priority = options.priority;

      // Upload with progress tracking
      const response = await apiClient.documents.upload(
        file,
        metadata,
        (progress: number) => {
          setState(prev => ({ ...prev, progress }));
          options.onProgress?.(progress);
        }
      );

      // Success
      setState({
        uploading: false,
        progress: 100,
        error: null,
        data: response,
      });

      toast.success('Document uploaded successfully!');
      options.onSuccess?.(response);

      return response;

    } catch (error) {
      const apiError = error as ApiError;

      setState({
        uploading: false,
        progress: 0,
        error: apiError,
        data: null,
      });

      toast.error(apiError.message || 'Failed to upload document');
      options.onError?.(apiError);

      return null;
    }
  };

  /**
   * Upload multiple documents
   */
  const uploadBatch = async (
    files: File[],
    options: UploadOptions = {}
  ): Promise<any | null> => {
    setState({ uploading: true, progress: 0, error: null, data: null });

    try {
      // Prepare metadata
      const metadata: any = {};
      if (options.category) metadata.category = options.category;
      if (options.department) metadata.department = options.department;
      if (options.priority) metadata.priority = options.priority;

      // Upload with progress tracking
      const response = await apiClient.documents.batchUpload(
        files,
        metadata,
        (progress: number) => {
          setState(prev => ({ ...prev, progress }));
          options.onProgress?.(progress);
        }
      );

      // Success
      setState({
        uploading: false,
        progress: 100,
        error: null,
        data: null,
      });

      toast.success(`${response.successful} of ${files.length} documents uploaded successfully!`);

      return response;

    } catch (error) {
      const apiError = error as ApiError;

      setState({
        uploading: false,
        progress: 0,
        error: apiError,
        data: null,
      });

      toast.error(apiError.message || 'Failed to upload documents');
      options.onError?.(apiError);

      return null;
    }
  };

  /**
   * Reset upload state
   */
  const reset = () => {
    setState({
      uploading: false,
      progress: 0,
      error: null,
      data: null,
    });
  };

  return {
    ...state,
    uploadDocument,
    uploadBatch,
    reset,
  };
}

export default useDocumentUpload;
