/**
 * Tests for useDocumentUpload Hook
 *
 * Test coverage:
 * - Single document upload
 * - Batch document upload
 * - Progress tracking
 * - Error handling
 * - Callbacks (onSuccess, onError, onProgress)
 * - State management
 * - Reset functionality
 *
 * @author DataTrack Team
 * @date November 25, 2025
 */

import { apiClient } from '@/lib/api';
import type { BatchUploadResponse, Department, DocumentCategory, UploadDocumentResponse } from '@/types/api';
import { act, renderHook, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';
import { useDocumentUpload } from '../use-document-upload';

// ============================================================================
// MOCKS
// ============================================================================

// Mock apiClient
vi.mock('@/lib/api', () => ({
  apiClient: {
    documents: {
      upload: vi.fn(),
      batchUpload: vi.fn(),
    },
  },
  ApiError: class ApiError extends Error {
    constructor(
      message: string,
      public code: string,
      public status: number,
      public details?: any
    ) {
      super(message);
      this.name = 'ApiError';
    }
  },
}));

// Mock sonner toast
vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

// ============================================================================
// TEST DATA
// ============================================================================

const createMockFile = (name: string, size: number = 1024, type: string = 'application/pdf'): File => {
  const blob = new Blob(['test content'], { type });
  return new File([blob], name, { type });
};

const mockUploadResponse: UploadDocumentResponse = {
  document: {
    id: 'doc-123',
    title: 'Test Document',
    original_filename: 'test.pdf',
    file_path: '/uploads/test.pdf',
    file_size: 1024,
    mime_type: 'application/pdf',
    category: 'ENGINEERING' as DocumentCategory,
    subcategory: 'technical',
    priority_score: 5,
    urgency_level: 'normal',
    department: 'ENGINEERING' as Department,
    processing_status: 'PENDING',
    compliance_required: false,
    compliance_status: 'PENDING',
    visibility: 'department',
    is_confidential: false,
    tags: [],
    source_type: 'upload',
    created_by: 'user-123',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  processing_started: true,
};

const mockBatchUploadResponse: BatchUploadResponse = {
  documents: [mockUploadResponse.document],
  successful: 1,
  failed: 0,
};

// ============================================================================
// TESTS
// ============================================================================

describe('useDocumentUpload', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ==========================================================================
  // INITIALIZATION TESTS
  // ==========================================================================

  describe('initialization', () => {
    it('should initialize with default state', () => {
      const { result } = renderHook(() => useDocumentUpload());

      expect(result.current.uploading).toBe(false);
      expect(result.current.progress).toBe(0);
      expect(result.current.error).toBeNull();
      expect(result.current.data).toBeNull();
      expect(typeof result.current.uploadDocument).toBe('function');
      expect(typeof result.current.uploadMultiple).toBe('function');
      expect(typeof result.current.reset).toBe('function');
    });

    it('should export all required functions and state', () => {
      const { result } = renderHook(() => useDocumentUpload());

      expect(result.current).toHaveProperty('uploadDocument');
      expect(result.current).toHaveProperty('uploadMultiple');
      expect(result.current).toHaveProperty('reset');
      expect(result.current).toHaveProperty('uploading');
      expect(result.current).toHaveProperty('progress');
      expect(result.current).toHaveProperty('error');
      expect(result.current).toHaveProperty('data');
    });
  });

  // ==========================================================================
  // SINGLE UPLOAD TESTS
  // ==========================================================================

  describe('uploadDocument', () => {
    it('should upload a single document successfully', async () => {
      const mockUpload = vi.fn().mockResolvedValue(mockUploadResponse);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      let uploadResult: UploadDocumentResponse | null = null;

      await act(async () => {
        uploadResult = await result.current.uploadDocument(file);
      });

      expect(mockUpload).toHaveBeenCalledWith(
        file,
        expect.objectContaining({}),
        expect.any(Function)
      );
      expect(uploadResult).toEqual(mockUploadResponse);
      expect(result.current.uploading).toBe(false);
      expect(result.current.progress).toBe(100);
      expect(result.current.error).toBeNull();
      expect(result.current.data).toEqual(mockUploadResponse);
      expect(toast.success).toHaveBeenCalled();
    });

    it('should upload with metadata options', async () => {
      const mockUpload = vi.fn().mockResolvedValue(mockUploadResponse);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      await act(async () => {
        await result.current.uploadDocument(file, {
          title: 'Custom Title',
          category: 'SAFETY' as DocumentCategory,
          department: 'SAFETY' as Department,
          tags: ['test', 'demo'],
          metadata: { custom: 'value' },
        });
      });

      expect(mockUpload).toHaveBeenCalledWith(
        file,
        expect.objectContaining({
          title: 'Custom Title',
          category: 'SAFETY',
          department: 'SAFETY',
          tags: ['test', 'demo'],
          metadata: { custom: 'value' },
        }),
        expect.any(Function)
      );
    });

    it('should track upload progress', async () => {
      let progressCallback: ((progress: number) => void) | undefined;

      const mockUpload = vi.fn().mockImplementation((file, metadata, onProgress) => {
        progressCallback = onProgress;
        return Promise.resolve(mockUploadResponse);
      });
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');
      const progressSpy = vi.fn();

      const uploadPromise = act(async () => {
        await result.current.uploadDocument(file, {
          onProgress: progressSpy,
        });
      });

      // Simulate progress updates
      if (progressCallback) {
        act(() => {
          progressCallback!(25);
        });
        expect(result.current.progress).toBe(25);
        expect(progressSpy).toHaveBeenCalledWith(25);

        act(() => {
          progressCallback!(50);
        });
        expect(result.current.progress).toBe(50);

        act(() => {
          progressCallback!(75);
        });
        expect(result.current.progress).toBe(75);
      }

      await uploadPromise;
      expect(result.current.progress).toBe(100);
    });

    it('should call onSuccess callback', async () => {
      const mockUpload = vi.fn().mockResolvedValue(mockUploadResponse);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');
      const onSuccessSpy = vi.fn();

      await act(async () => {
        await result.current.uploadDocument(file, {
          onSuccess: onSuccessSpy,
        });
      });

      expect(onSuccessSpy).toHaveBeenCalledWith(mockUploadResponse);
    });

    it('should handle upload errors', async () => {
      const mockError = new Error('Upload failed');
      const mockUpload = vi.fn().mockRejectedValue(mockError);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      let uploadResult: UploadDocumentResponse | null = null;

      await act(async () => {
        uploadResult = await result.current.uploadDocument(file);
      });

      expect(uploadResult).toBeNull();
      expect(result.current.uploading).toBe(false);
      expect(result.current.progress).toBe(0);
      expect(result.current.error).toBeTruthy();
      expect(toast.error).toHaveBeenCalled();
    });

    it('should call onError callback on failure', async () => {
      const mockError = new Error('Upload failed');
      const mockUpload = vi.fn().mockRejectedValue(mockError);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');
      const onErrorSpy = vi.fn();

      await act(async () => {
        await result.current.uploadDocument(file, {
          onError: onErrorSpy,
        });
      });

      expect(onErrorSpy).toHaveBeenCalled();
      expect(onErrorSpy.mock.calls[0][0]).toBeInstanceOf(Error);
    });

    it('should validate file before upload', async () => {
      const { result } = renderHook(() => useDocumentUpload());
      const onErrorSpy = vi.fn();

      await act(async () => {
        // @ts-ignore - Testing invalid input
        await result.current.uploadDocument(null, {
          onError: onErrorSpy,
        });
      });

      expect(result.current.error).toBeTruthy();
      expect(onErrorSpy).toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // BATCH UPLOAD TESTS
  // ==========================================================================

  describe('uploadMultiple', () => {
    it('should upload multiple documents successfully', async () => {
      const mockBatchUpload = vi.fn().mockResolvedValue(mockBatchUploadResponse);
      (apiClient.documents.batchUpload as Mock) = mockBatchUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const files = [
        createMockFile('test1.pdf'),
        createMockFile('test2.pdf'),
      ];

      let uploadResult: BatchUploadResponse | null = null;

      await act(async () => {
        uploadResult = await result.current.uploadMultiple(files);
      });

      expect(mockBatchUpload).toHaveBeenCalledWith(
        files,
        expect.objectContaining({}),
        expect.any(Function)
      );
      expect(uploadResult).toEqual(mockBatchUploadResponse);
      expect(result.current.uploading).toBe(false);
      expect(result.current.progress).toBe(100);
      expect(toast.success).toHaveBeenCalled();
    });

    it('should upload with default metadata', async () => {
      const mockBatchUpload = vi.fn().mockResolvedValue(mockBatchUploadResponse);
      (apiClient.documents.batchUpload as Mock) = mockBatchUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const files = [createMockFile('test.pdf')];

      await act(async () => {
        await result.current.uploadMultiple(files, {
          default_category: 'ENGINEERING' as DocumentCategory,
          default_department: 'ENGINEERING' as Department,
        });
      });

      expect(mockBatchUpload).toHaveBeenCalledWith(
        files,
        expect.objectContaining({
          default_category: 'ENGINEERING',
          default_department: 'ENGINEERING',
        }),
        expect.any(Function)
      );
    });

    it('should show warning toast for partial failures', async () => {
      const partialFailureResponse: BatchUploadResponse = {
        documents: [mockUploadResponse.document],
        successful: 1,
        failed: 1,
        errors: [{ filename: 'test2.pdf', error: 'Upload failed' }],
      };

      const mockBatchUpload = vi.fn().mockResolvedValue(partialFailureResponse);
      (apiClient.documents.batchUpload as Mock) = mockBatchUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const files = [
        createMockFile('test1.pdf'),
        createMockFile('test2.pdf'),
      ];

      await act(async () => {
        await result.current.uploadMultiple(files);
      });

      expect(toast.warning).toHaveBeenCalled();
    });

    it('should call onSuccess callback with batch response', async () => {
      const mockBatchUpload = vi.fn().mockResolvedValue(mockBatchUploadResponse);
      (apiClient.documents.batchUpload as Mock) = mockBatchUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const files = [createMockFile('test.pdf')];
      const onSuccessSpy = vi.fn();

      await act(async () => {
        await result.current.uploadMultiple(files, {
          onSuccess: onSuccessSpy,
        });
      });

      expect(onSuccessSpy).toHaveBeenCalledWith(mockBatchUploadResponse);
    });

    it('should handle batch upload errors', async () => {
      const mockError = new Error('Batch upload failed');
      const mockBatchUpload = vi.fn().mockRejectedValue(mockError);
      (apiClient.documents.batchUpload as Mock) = mockBatchUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const files = [createMockFile('test.pdf')];

      let uploadResult: BatchUploadResponse | null = null;

      await act(async () => {
        uploadResult = await result.current.uploadMultiple(files);
      });

      expect(uploadResult).toBeNull();
      expect(result.current.error).toBeTruthy();
      expect(toast.error).toHaveBeenCalled();
    });

    it('should validate files array before upload', async () => {
      const { result } = renderHook(() => useDocumentUpload());
      const onErrorSpy = vi.fn();

      await act(async () => {
        await result.current.uploadMultiple([], {
          onError: onErrorSpy,
        });
      });

      expect(result.current.error).toBeTruthy();
      expect(onErrorSpy).toHaveBeenCalled();
    });
  });

  // ==========================================================================
  // RESET FUNCTIONALITY TESTS
  // ==========================================================================

  describe('reset', () => {
    it('should reset state to initial values', async () => {
      const mockUpload = vi.fn().mockResolvedValue(mockUploadResponse);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      // Upload a file
      await act(async () => {
        await result.current.uploadDocument(file);
      });

      expect(result.current.data).not.toBeNull();
      expect(result.current.progress).toBe(100);

      // Reset
      act(() => {
        result.current.reset();
      });

      expect(result.current.uploading).toBe(false);
      expect(result.current.progress).toBe(0);
      expect(result.current.error).toBeNull();
      expect(result.current.data).toBeNull();
    });

    it('should reset error state', async () => {
      const mockError = new Error('Upload failed');
      const mockUpload = vi.fn().mockRejectedValue(mockError);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      // Trigger error
      await act(async () => {
        await result.current.uploadDocument(file);
      });

      expect(result.current.error).not.toBeNull();

      // Reset
      act(() => {
        result.current.reset();
      });

      expect(result.current.error).toBeNull();
    });
  });

  // ==========================================================================
  // STATE MANAGEMENT TESTS
  // ==========================================================================

  describe('state management', () => {
    it('should set uploading to true during upload', async () => {
      let resolveUpload: (value: UploadDocumentResponse) => void;
      const uploadPromise = new Promise<UploadDocumentResponse>((resolve) => {
        resolveUpload = resolve;
      });

      const mockUpload = vi.fn().mockReturnValue(uploadPromise);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      // Start upload (don't await)
      const uploadCall = act(async () => {
        await result.current.uploadDocument(file);
      });

      // Check uploading state
      await waitFor(() => {
        expect(result.current.uploading).toBe(true);
      });

      // Resolve upload
      act(() => {
        resolveUpload!(mockUploadResponse);
      });

      await uploadCall;
      expect(result.current.uploading).toBe(false);
    });

    it('should update progress during upload', async () => {
      let progressCallback: ((progress: number) => void) | undefined;

      const mockUpload = vi.fn().mockImplementation((file, metadata, onProgress) => {
        progressCallback = onProgress;
        return Promise.resolve(mockUploadResponse);
      });
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());
      const file = createMockFile('test.pdf');

      const uploadPromise = act(async () => {
        await result.current.uploadDocument(file);
      });

      // Simulate progress
      if (progressCallback) {
        act(() => progressCallback!(0));
        expect(result.current.progress).toBe(0);

        act(() => progressCallback!(50));
        expect(result.current.progress).toBe(50);
      }

      await uploadPromise;
      expect(result.current.progress).toBe(100);
    });
  });

  // ==========================================================================
  // INTEGRATION TESTS
  // ==========================================================================

  describe('integration', () => {
    it('should handle multiple sequential uploads', async () => {
      const mockUpload = vi.fn().mockResolvedValue(mockUploadResponse);
      (apiClient.documents.upload as Mock) = mockUpload;

      const { result } = renderHook(() => useDocumentUpload());

      // First upload
      await act(async () => {
        await result.current.uploadDocument(createMockFile('test1.pdf'));
      });

      expect(result.current.data).toEqual(mockUploadResponse);

      // Second upload
      await act(async () => {
        await result.current.uploadDocument(createMockFile('test2.pdf'));
      });

      expect(mockUpload).toHaveBeenCalledTimes(2);
      expect(result.current.uploading).toBe(false);
    });

    it('should maintain stable function references', () => {
      const { result, rerender } = renderHook(() => useDocumentUpload());

      const initialUploadDocument = result.current.uploadDocument;
      const initialUploadMultiple = result.current.uploadMultiple;
      const initialReset = result.current.reset;

      rerender();

      expect(result.current.uploadDocument).toBe(initialUploadDocument);
      expect(result.current.uploadMultiple).toBe(initialUploadMultiple);
      expect(result.current.reset).toBe(initialReset);
    });
  });
});
